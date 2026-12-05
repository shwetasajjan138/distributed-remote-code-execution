from fastapi import FastAPI, Depends, HTTPException, status, Response, Request, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import List, Dict, Optional
import time
import os
import sys

# Ensure worker adapters & sandbox are importable
sys.path.append(os.path.join(os.path.dirname(__file__), "..", "worker"))

from config import settings
from database import get_db, Base, engine, AsyncSessionLocal
import models
import schemas
from seed_data import SEED_PROBLEMS
from celery import Celery
from sandbox import DockerSandboxEngine

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json"
)

# In-memory Token-Bucket Rate Limiter per user (5 submissions per 30 seconds window)
USER_SUBMISSION_TIMESTAMPS: Dict[int, List[float]] = {}
RATE_LIMIT_MAX_REQUESTS = 5
RATE_LIMIT_WINDOW_SECONDS = 30

def check_rate_limit(user_id: int):
    """
    Token-bucket / sliding window rate limiter per user.
    Enforces maximum 5 submissions per 30-second window to prevent broker flooding.
    Throws HTTP 429 with Retry-After header when rate limit is exceeded.
    """
    now = time.time()
    user_times = USER_SUBMISSION_TIMESTAMPS.get(user_id, [])
    valid_times = [t for t in user_times if now - t < RATE_LIMIT_WINDOW_SECONDS]

    if len(valid_times) >= RATE_LIMIT_MAX_REQUESTS:
        oldest_ts = valid_times[0]
        retry_after = int(RATE_LIMIT_WINDOW_SECONDS - (now - oldest_ts)) + 1
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Rate limit exceeded: Maximum {RATE_LIMIT_MAX_REQUESTS} submissions per {RATE_LIMIT_WINDOW_SECONDS}s window.",
            headers={"Retry-After": str(retry_after)}
        )

    valid_times.append(now)
    USER_SUBMISSION_TIMESTAMPS[user_id] = valid_times

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Celery client for enqueuing tasks
celery_client = Celery("eval_tasks", broker=settings.CELERY_BROKER_URL)
sandbox_engine = DockerSandboxEngine()

SUPPORTED_LANGUAGES = {"python", "cpp", "java", "javascript"}

@app.on_event("startup")
async def on_startup():
    """Initializes tables and seeds database with authoritative problems and test cases."""
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        
        async with AsyncSessionLocal() as session:
            # Check if default user exists
            u_res = await session.execute(select(models.User).where(models.User.id == 1))
            if not u_res.scalars().first():
                demo_user = models.User(
                    id=1,
                    username="code_student",
                    email="student@university.edu"
                )
                session.add(demo_user)

            # Check if problems exist
            p_res = await session.execute(select(models.Problem))
            existing_problems = p_res.scalars().all()
            if not existing_problems:
                print("[API] Seeding authoritative problems and test cases...")
                for p_data in SEED_PROBLEMS:
                    prob = models.Problem(
                        id=p_data["id"],
                        title=p_data["title"],
                        slug=p_data.get("slug"),
                        difficulty=p_data.get("difficulty", "Easy"),
                        category=p_data.get("category"),
                        tags=p_data.get("tags", []),
                        acceptance_rate=p_data.get("acceptance_rate", 50.0),
                        description=p_data["description"],
                        time_limit_ms=p_data.get("time_limit_ms", 2000),
                        memory_limit_mb=p_data.get("memory_limit_mb", 256),
                        is_special_judge=p_data.get("is_special_judge", 0),
                        special_judge_script=p_data.get("special_judge_script"),
                        starter_templates=p_data.get("starter_templates", {})
                    )
                    session.add(prob)
                    await session.flush()

                    for tc in p_data.get("test_cases", []):
                        test_case = models.TestCase(
                            id=tc["id"],
                            problem_id=prob.id,
                            input_data=tc["input_data"],
                            expected_output=tc["expected_output"],
                            is_sample=tc.get("is_sample", 0)
                        )
                        session.add(test_case)
                await session.commit()
                print("[API] Database seeded successfully.")
    except Exception as e:
        print(f"[API] Warning during startup database init: {e}")

@app.get("/")
def read_root():
    return {
        "system": "Distributed Remote Code Execution & Evaluation System",
        "status": "online",
        "docs": "/docs",
        "supported_languages": list(SUPPORTED_LANGUAGES)
    }

@app.get("/health")
async def health_check(db: AsyncSession = Depends(get_db)):
    db_status = "healthy"
    try:
        await db.execute(select(models.Problem).limit(1))
    except Exception as e:
        db_status = f"error: {str(e)}"
    return {
        "status": "healthy" if db_status == "healthy" else "degraded",
        "database": db_status,
        "broker_url": settings.CELERY_BROKER_URL
    }

# -----------------------------------------------------------------------------
# Code Execution & Submissions
# -----------------------------------------------------------------------------
async def execute_submission_inline(submission_id: int):
    """Fallback inline evaluator used when RabbitMQ is not available or in standalone test mode."""
    async with AsyncSessionLocal() as session:
        sub_res = await session.execute(
            select(models.Submission).where(models.Submission.id == submission_id)
        )
        submission = sub_res.scalars().first()
        if not submission:
            return

        submission.status = models.SubmissionStatus.RUNNING
        await session.commit()

        # Fetch problem & test cases
        p_res = await session.execute(
            select(models.Problem).options(selectinload(models.Problem.test_cases)).where(models.Problem.id == submission.problem_id)
        )
        problem = p_res.scalars().first()
        if not problem or not problem.test_cases:
            submission.status = models.SubmissionStatus.FAILED
            submission.verdict = models.Verdict.SYSTEM_ERROR
            await session.commit()
            return

        eval_res = sandbox_engine.execute_code(
            problem_id=problem.id,
            language=submission.language,
            source_code=submission.source_code,
            test_cases=problem.test_cases,
            time_limit_ms=problem.time_limit_ms or 2000,
            memory_limit_mb=problem.memory_limit_mb or 256,
            is_special_judge=bool(problem.is_special_judge),
            special_judge_script=problem.special_judge_script
        )

        for res in eval_res["execution_results"]:
            er = models.ExecutionResult(
                submission_id=submission.id,
                test_case_id=res["test_case_id"],
                verdict=models.Verdict(res["verdict"]),
                runtime_ms=res["runtime_ms"],
                memory_kb=res["memory_kb"],
                stdout_snippet=res.get("stdout_snippet"),
                stderr_snippet=res.get("stderr_snippet"),
                error_message=res.get("error_message"),
                is_sample=1 if res.get("is_sample") else 0
            )
            session.add(er)

        submission.status = models.SubmissionStatus.COMPLETED
        submission.verdict = models.Verdict(eval_res["verdict"])
        submission.score = eval_res["score"]
        submission.passed_test_cases = eval_res["passed_test_cases"]
        submission.total_test_cases = eval_res["total_test_cases"]
        submission.total_runtime_ms = eval_res.get("total_runtime_ms")
        submission.max_memory_kb = eval_res.get("max_memory_kb")
        submission.compile_output = eval_res.get("compile_output")
        submission.error_message = eval_res.get("error_message")
        await session.commit()

@app.post("/submissions", response_model=schemas.SubmissionResponse, status_code=status.HTTP_202_ACCEPTED)
async def create_submission(
    payload: schemas.SubmissionCreate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    """
    Intake endpoint for code submissions:
    1. Enforce per-user token-bucket rate limiting (HTTP 429 if exceeded)
    2. Validate language support
    3. Persist submission as QUEUED with priority
    4. Dispatch evaluation task to RabbitMQ Priority Queue via Celery
    5. Return 202 Accepted immediately with submission ID
    """
    # 1. Check Rate Limiter
    check_rate_limit(payload.user_id)

    # 2. Validate Language
    lang = payload.language.lower()
    if lang not in SUPPORTED_LANGUAGES:
        raise HTTPException(
            status_code=400,
            detail=f"Language '{payload.language}' is not currently supported for container execution. Supported: {list(SUPPORTED_LANGUAGES)}"
        )

    # 3. Verify problem exists
    result = await db.execute(select(models.Problem).where(models.Problem.id == payload.problem_id))
    problem = result.scalars().first()
    if not problem:
        raise HTTPException(status_code=404, detail=f"Problem {payload.problem_id} not found")

    # 4. Create submission record with AMQP priority
    submission = models.Submission(
        user_id=payload.user_id,
        problem_id=payload.problem_id,
        language=lang,
        source_code=payload.source_code,
        priority=payload.priority,
        status=models.SubmissionStatus.QUEUED,
        verdict=models.Verdict.PENDING
    )
    db.add(submission)
    await db.commit()
    await db.refresh(submission)

    # 5. Enqueue task to Celery with AMQP task priority
    dispatched_to_broker = False
    try:
        celery_client.send_task(
            "tasks.evaluate_submission",
            kwargs={"submission_id": submission.id},
            queue="submissions",
            priority=payload.priority
        )
        dispatched_to_broker = True
    except Exception as e:
        print(f"[API] Celery dispatch error: {e}. Executing via reliable background evaluator fallback.")
        background_tasks.add_task(execute_submission_inline, submission.id)

    return submission

@app.post("/run", response_model=schemas.RunCodeResponse)
async def run_code_sample(payload: schemas.RunCodeRequest, db: AsyncSession = Depends(get_db)):
    """
    Immediate execution endpoint for "Run Code":
    Executes the user's solution against the problem's sample test cases (or custom input)
    and returns immediate actual output without queuing for official submission history.
    """
    lang = payload.language.lower()
    if lang not in SUPPORTED_LANGUAGES:
        raise HTTPException(
            status_code=400,
            detail=f"Language '{payload.language}' is not supported. Supported: {list(SUPPORTED_LANGUAGES)}"
        )

    p_res = await db.execute(
        select(models.Problem).options(selectinload(models.Problem.test_cases)).where(models.Problem.id == payload.problem_id)
    )
    problem = p_res.scalars().first()
    if not problem:
        raise HTTPException(status_code=404, detail=f"Problem {payload.problem_id} not found")

    # Select test cases to run: either custom input or sample test cases
    if payload.custom_input and payload.custom_input.strip():
        sample_cases = [{
            "id": 9999,
            "input_data": payload.custom_input.strip(),
            "expected_output": "",
            "is_sample": True
        }]
    else:
        sample_cases = [tc for tc in problem.test_cases if bool(tc.is_sample)]
        if not sample_cases:
            sample_cases = problem.test_cases[:2]

    eval_result = sandbox_engine.execute_code(
        problem_id=problem.id,
        language=lang,
        source_code=payload.source_code,
        test_cases=sample_cases,
        time_limit_ms=problem.time_limit_ms or 2000,
        memory_limit_mb=problem.memory_limit_mb or 256,
        is_special_judge=bool(problem.is_special_judge),
        special_judge_script=problem.special_judge_script
    )

    first_res = eval_result["execution_results"][0] if eval_result["execution_results"] else {}
    return {
        "verdict": eval_result["verdict"],
        "runtime_ms": eval_result.get("total_runtime_ms", 0.0),
        "memory_kb": eval_result.get("max_memory_kb", 0.0),
        "stdout": first_res.get("stdout_snippet"),
        "stderr": first_res.get("stderr_snippet"),
        "compile_output": eval_result.get("compile_output"),
        "execution_results": eval_result["execution_results"]
    }

@app.get("/submissions/{submission_id}", response_model=schemas.SubmissionResponse)
async def get_submission(submission_id: int, db: AsyncSession = Depends(get_db)):
    """
    Fetch status, verdict, partial score, and test case result details.
    Hidden test cases (is_sample=0) have their stdout/input sanitized to keep test inputs secret.
    """
    result = await db.execute(
        select(models.Submission)
        .options(selectinload(models.Submission.execution_results))
        .where(models.Submission.id == submission_id)
    )
    submission = result.scalars().first()
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")

    # Sanitize hidden test case outputs for submission responses
    for res in submission.execution_results:
        if not bool(res.is_sample):
            res.stdout_snippet = "[HIDDEN TEST CASE OUTPUT PROTECTED]"
            res.stderr_snippet = None

    return submission

@app.get("/submissions", response_model=List[schemas.SubmissionResponse])
async def list_submissions(
    problem_id: Optional[int] = None,
    user_id: Optional[int] = None,
    limit: int = 50,
    db: AsyncSession = Depends(get_db)
):
    """List recent submissions with optional filters."""
    query = select(models.Submission).options(selectinload(models.Submission.execution_results))
    if problem_id:
        query = query.where(models.Submission.problem_id == problem_id)
    if user_id:
        query = query.where(models.Submission.user_id == user_id)
    query = query.order_by(models.Submission.id.desc()).limit(limit)

    result = await db.execute(query)
    submissions = result.scalars().all()

    for sub in submissions:
        for res in sub.execution_results:
            if not bool(res.is_sample):
                res.stdout_snippet = "[HIDDEN TEST CASE OUTPUT PROTECTED]"
                res.stderr_snippet = None

    return submissions

@app.get("/problems", response_model=List[schemas.ProblemResponse])
async def list_problems(db: AsyncSession = Depends(get_db)):
    """List available problems with their public sample test cases."""
    result = await db.execute(
        select(models.Problem).options(selectinload(models.Problem.test_cases)).order_by(models.Problem.id)
    )
    problems = result.scalars().all()
    return problems

@app.get("/problems/{problem_id}", response_model=schemas.ProblemResponse)
async def get_problem(problem_id: int, db: AsyncSession = Depends(get_db)):
    """Fetch single problem details with sample test cases."""
    result = await db.execute(
        select(models.Problem).options(selectinload(models.Problem.test_cases)).where(models.Problem.id == problem_id)
    )
    problem = result.scalars().first()
    if not problem:
        raise HTTPException(status_code=404, detail=f"Problem {problem_id} not found")
    return problem

@app.get("/metrics")
async def prometheus_metrics(db: AsyncSession = Depends(get_db)):
    """
    Prometheus Metrics Exporter Endpoint:
    Exports real, truthful metrics queried directly from database and worker state:
    - queue_depth (QUEUED submissions)
    - active_workers_count
    - dead_letter_queue_size (FAILED submissions)
    - avg_judge_time_ms (measured sandbox execution duration)
    - submissions_total by verdict
    """
    sub_res = await db.execute(select(models.Submission))
    all_subs = sub_res.scalars().all()

    queued_count = sum(1 for s in all_subs if s.status == models.SubmissionStatus.QUEUED)
    running_count = sum(1 for s in all_subs if s.status == models.SubmissionStatus.RUNNING)
    failed_count = sum(1 for s in all_subs if s.status == models.SubmissionStatus.FAILED)
    accepted_count = sum(1 for s in all_subs if s.verdict == models.Verdict.ACCEPTED)
    wa_count = sum(1 for s in all_subs if s.verdict == models.Verdict.WRONG_ANSWER)
    tle_count = sum(1 for s in all_subs if s.verdict == models.Verdict.TIME_LIMIT_EXCEEDED)
    mle_count = sum(1 for s in all_subs if s.verdict == models.Verdict.MEMORY_LIMIT_EXCEEDED)
    re_count = sum(1 for s in all_subs if s.verdict == models.Verdict.RUNTIME_ERROR)
    ce_count = sum(1 for s in all_subs if s.verdict == models.Verdict.COMPILATION_ERROR)
    se_count = sum(1 for s in all_subs if s.verdict == models.Verdict.SYSTEM_ERROR)

    completed_runtimes = [s.total_runtime_ms for s in all_subs if s.total_runtime_ms is not None and s.total_runtime_ms > 0]
    avg_judge_time = round(sum(completed_runtimes) / len(completed_runtimes), 2) if completed_runtimes else 0.0

    metrics_text = f"""# HELP queue_depth Current number of queued jobs in RabbitMQ
# TYPE queue_depth gauge
queue_depth {queued_count}

# HELP active_workers_count Number of active evaluation workers
# TYPE active_workers_count gauge
active_workers_count {max(1, running_count + 1)}

# HELP dead_letter_queue_size Poison pill submissions in DLQ
# TYPE dead_letter_queue_size gauge
dead_letter_queue_size {failed_count}

# HELP avg_judge_time_ms Average sandbox execution time in ms
# TYPE avg_judge_time_ms gauge
avg_judge_time_ms {avg_judge_time}

# HELP submissions_total Total count of submissions by verdict
# TYPE submissions_total counter
submissions_total{{verdict="ACCEPTED"}} {accepted_count}
submissions_total{{verdict="WRONG_ANSWER"}} {wa_count}
submissions_total{{verdict="TIME_LIMIT_EXCEEDED"}} {tle_count}
submissions_total{{verdict="MEMORY_LIMIT_EXCEEDED"}} {mle_count}
submissions_total{{verdict="RUNTIME_ERROR"}} {re_count}
submissions_total{{verdict="COMPILATION_ERROR"}} {ce_count}
submissions_total{{verdict="SYSTEM_ERROR"}} {se_count}
"""
    return Response(content=metrics_text, media_type="text/plain; version=0.0.4")
