from pydantic import BaseModel, Field
from typing import List, Optional, Any, Dict
from datetime import datetime
from models import SubmissionStatus, Verdict

class TestCaseBase(BaseModel):
    input_data: str
    expected_output: str
    is_sample: bool = True

class TestCaseCreate(TestCaseBase):
    pass

class TestCaseResponse(TestCaseBase):
    id: int
    problem_id: int

    class Config:
        from_attributes = True

class ProblemBase(BaseModel):
    title: str
    description: str
    time_limit_ms: int = 2000
    memory_limit_mb: int = 256
    is_special_judge: bool = False
    special_judge_script: Optional[str] = None
    difficulty: str = "Easy"
    category: Optional[str] = None
    tags: List[str] = []
    acceptance_rate: float = 50.0
    starter_templates: Dict[str, str] = {}

class ProblemCreate(ProblemBase):
    test_cases: List[TestCaseCreate] = []

class ProblemResponse(ProblemBase):
    id: int
    created_at: datetime
    sample_test_cases: List[TestCaseResponse] = []

    class Config:
        from_attributes = True

class SubmissionCreate(BaseModel):
    user_id: int = 1
    problem_id: int
    language: str = Field(..., description="Language: 'python', 'cpp', 'java', 'javascript'")
    source_code: str = Field(..., min_length=1, max_length=65536)
    priority: int = Field(5, ge=1, le=10, description="Submission priority: 1=Low, 5=Practice, 10=Contest High Priority")

class ExecutionResultResponse(BaseModel):
    id: int
    test_case_id: int
    verdict: Verdict
    runtime_ms: float
    memory_kb: float
    stdout_snippet: Optional[str] = None
    stderr_snippet: Optional[str] = None
    error_message: Optional[str] = None
    is_sample: bool = True

    class Config:
        from_attributes = True

class SubmissionResponse(BaseModel):
    id: int
    user_id: int
    problem_id: int
    language: str
    source_code: str
    priority: int = 5
    status: SubmissionStatus
    verdict: Verdict
    score: float = 0.0
    passed_test_cases: int = 0
    total_test_cases: int = 0
    total_runtime_ms: Optional[float] = None
    max_memory_kb: Optional[float] = None
    compile_output: Optional[str] = None
    error_message: Optional[str] = None
    created_at: datetime
    execution_results: List[ExecutionResultResponse] = []

    class Config:
        from_attributes = True

class RunCodeRequest(BaseModel):
    problem_id: int
    language: str
    source_code: str
    custom_input: Optional[str] = None

class RunCodeResponse(BaseModel):
    verdict: Verdict
    runtime_ms: float
    memory_kb: float
    stdout: Optional[str] = None
    stderr: Optional[str] = None
    compile_output: Optional[str] = None
    execution_results: List[ExecutionResultResponse] = []
