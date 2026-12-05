from datetime import datetime
import enum
from sqlalchemy import Column, String, Integer, Text, Float, DateTime, ForeignKey, Enum as SQLEnum, JSON, Boolean
from sqlalchemy.orm import relationship
from database import Base

class SubmissionStatus(str, enum.Enum):
    QUEUED = "QUEUED"
    COMPILING = "COMPILING"
    RUNNING = "RUNNING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"

class Verdict(str, enum.Enum):
    PENDING = "PENDING"
    ACCEPTED = "ACCEPTED"
    WRONG_ANSWER = "WRONG_ANSWER"
    TIME_LIMIT_EXCEEDED = "TIME_LIMIT_EXCEEDED"
    MEMORY_LIMIT_EXCEEDED = "MEMORY_LIMIT_EXCEEDED"
    RUNTIME_ERROR = "RUNTIME_ERROR"
    COMPILATION_ERROR = "COMPILATION_ERROR"
    SYSTEM_ERROR = "SYSTEM_ERROR"

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(100), unique=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    submissions = relationship("Submission", back_populates="user")

class Problem(Base):
    __tablename__ = "problems"
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    slug = Column(String(200), nullable=True)
    difficulty = Column(String(20), default="Easy")
    category = Column(String(100), nullable=True)
    tags = Column(JSON, default=list)
    acceptance_rate = Column(Float, default=50.0)
    description = Column(Text, nullable=False)
    time_limit_ms = Column(Integer, default=2000)      # Default 2.0 seconds
    memory_limit_mb = Column(Integer, default=256)     # Default 256 MB
    is_special_judge = Column(Integer, default=0)     # 1 if problem uses a custom special judge script
    special_judge_script = Column(Text, nullable=True) # Custom python judge code receiving (input, expected, actual)
    starter_templates = Column(JSON, default=dict)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    test_cases = relationship("TestCase", back_populates="problem", cascade="all, delete-orphan", order_by="TestCase.id")
    submissions = relationship("Submission", back_populates="problem")

    @property
    def sample_test_cases(self):
        return [tc for tc in self.test_cases if bool(tc.is_sample)]

class TestCase(Base):
    __tablename__ = "test_cases"
    
    id = Column(Integer, primary_key=True, index=True)
    problem_id = Column(Integer, ForeignKey("problems.id"), nullable=False)
    input_data = Column(Text, nullable=False)
    expected_output = Column(Text, nullable=False)
    is_sample = Column(Integer, default=0) # 1 if public sample, 0 if hidden test case
    
    problem = relationship("Problem", back_populates="test_cases")
    execution_results = relationship("ExecutionResult", back_populates="test_case")

class Submission(Base):
    __tablename__ = "submissions"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    problem_id = Column(Integer, ForeignKey("problems.id"), nullable=False)
    language = Column(String(20), nullable=False) # python, cpp, java, javascript
    source_code = Column(Text, nullable=False)
    priority = Column(Integer, default=5)          # AMQP Task Priority: 1=Low, 5=Normal (Practice), 10=High (Contest)
    status = Column(SQLEnum(SubmissionStatus), default=SubmissionStatus.QUEUED)
    verdict = Column(SQLEnum(Verdict), default=Verdict.PENDING)
    score = Column(Float, default=0.0)             # Partial score percentage (0.0 to 100.0)
    passed_test_cases = Column(Integer, default=0)
    total_test_cases = Column(Integer, default=0)
    total_runtime_ms = Column(Float, nullable=True)
    max_memory_kb = Column(Float, nullable=True)
    compile_output = Column(Text, nullable=True)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    user = relationship("User", back_populates="submissions")
    problem = relationship("Problem", back_populates="submissions")
    execution_results = relationship("ExecutionResult", back_populates="submission", cascade="all, delete-orphan", order_by="ExecutionResult.id")

class ExecutionResult(Base):
    __tablename__ = "execution_results"
    
    id = Column(Integer, primary_key=True, index=True)
    submission_id = Column(Integer, ForeignKey("submissions.id"), nullable=False)
    test_case_id = Column(Integer, ForeignKey("test_cases.id"), nullable=False)
    verdict = Column(SQLEnum(Verdict), nullable=False)
    runtime_ms = Column(Float, default=0.0)
    memory_kb = Column(Float, default=0.0)
    stdout_snippet = Column(Text, nullable=True)
    stderr_snippet = Column(Text, nullable=True)
    error_message = Column(Text, nullable=True)
    is_sample = Column(Integer, default=1)
    
    submission = relationship("Submission", back_populates="execution_results")
    test_case = relationship("TestCase", back_populates="execution_results")
