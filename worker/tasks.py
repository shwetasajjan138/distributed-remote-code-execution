import time
import os
import sys

# Ensure api models can be imported
sys.path.append(os.path.join(os.path.dirname(__file__), "..", "api"))
import models
from celery_app import app
from sandbox import DockerSandboxEngine
from db import get_sync_session

@app.task(
    name="tasks.evaluate_submission",
    bind=True,
    max_retries=3,
    default_retry_delay=5
)
def evaluate_submission(self, submission_id: int):
    """
    Celery Task: Evaluates a code submission inside an isolated Docker sandbox.
    1. Fetches submission and authoritative test cases from PostgreSQL DB.
    2. Runs code against each test case with true sandbox constraints (AC, WA, CE, RE, TLE, MLE).
    3. Saves execution results idempotently and updates submission status and verdict.
    """
    print(f"[Worker] Starting genuine evaluation for Submission #{submission_id}")
    sandbox = DockerSandboxEngine()
    db = get_sync_session()

    try:
        submission = db.query(models.Submission).filter(models.Submission.id == submission_id).first()
        if not submission:
            print(f"[Worker] Submission #{submission_id} not found in database.")
            return {"status": "NOT_FOUND", "submission_id": submission_id}

        # 1. Update status to RUNNING
        submission.status = models.SubmissionStatus.RUNNING
        db.commit()

        # 2. Fetch Problem and authoritative test cases
        problem = db.query(models.Problem).filter(models.Problem.id == submission.problem_id).first()
        if not problem:
            submission.status = models.SubmissionStatus.FAILED
            submission.verdict = models.Verdict.SYSTEM_ERROR
            submission.error_message = f"Problem #{submission.problem_id} does not exist in database."
            db.commit()
            return {"status": "FAILED", "verdict": "SYSTEM_ERROR"}

        test_cases = db.query(models.TestCase).filter(models.TestCase.problem_id == problem.id).order_by(models.TestCase.id).all()
        if not test_cases:
            submission.status = models.SubmissionStatus.FAILED
            submission.verdict = models.Verdict.SYSTEM_ERROR
            submission.error_message = f"Problem #{problem.id} has no test cases configured."
            db.commit()
            return {"status": "FAILED", "verdict": "SYSTEM_ERROR"}

        # 3. Execute real sandboxed evaluation
        eval_result = sandbox.execute_code(
            problem_id=problem.id,
            language=submission.language,
            source_code=submission.source_code,
            test_cases=test_cases,
            time_limit_ms=problem.time_limit_ms or 2000,
            memory_limit_mb=problem.memory_limit_mb or 256,
            is_special_judge=bool(problem.is_special_judge),
            special_judge_script=problem.special_judge_script
        )

        # 4. Idempotently clear prior execution results for this submission
        db.query(models.ExecutionResult).filter(models.ExecutionResult.submission_id == submission.id).delete()

        # 5. Persist each test-case execution result
        for res in eval_result["execution_results"]:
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
            db.add(er)

        # 6. Update submission status, verdict, and metrics
        submission.status = models.SubmissionStatus.COMPLETED
        submission.verdict = models.Verdict(eval_result["verdict"])
        submission.score = eval_result["score"]
        submission.passed_test_cases = eval_result["passed_test_cases"]
        submission.total_test_cases = eval_result["total_test_cases"]
        submission.total_runtime_ms = eval_result.get("total_runtime_ms")
        submission.max_memory_kb = eval_result.get("max_memory_kb")
        submission.compile_output = eval_result.get("compile_output")
        submission.error_message = eval_result.get("error_message")

        db.commit()
        print(f"[Worker] Completed Submission #{submission_id} with Verdict: {submission.verdict} ({submission.passed_test_cases}/{submission.total_test_cases})")
        return {
            "submission_id": submission.id,
            "status": submission.status.value,
            "verdict": submission.verdict.value,
            "score": submission.score,
            "passed_test_cases": submission.passed_test_cases,
            "total_test_cases": submission.total_test_cases
        }

    except Exception as exc:
        print(f"[Worker] Error evaluating submission #{submission_id}: {exc}")
        db.rollback()
        try:
            # Mark as SYSTEM_ERROR if retries exhausted
            if self.request.retries >= self.max_retries:
                sub = db.query(models.Submission).filter(models.Submission.id == submission_id).first()
                if sub:
                    sub.status = models.SubmissionStatus.FAILED
                    sub.verdict = models.Verdict.SYSTEM_ERROR
                    sub.error_message = f"Infrastructure Failure after {self.max_retries} attempts: {str(exc)}"
                    db.commit()
        except Exception:
            pass
        raise self.retry(exc=exc)
    finally:
        db.close()
