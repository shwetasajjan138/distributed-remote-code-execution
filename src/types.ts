export type Language = 'python' | 'cpp' | 'java' | 'rust' | 'go' | 'javascript';

export type SubmissionStatus = 'QUEUED' | 'COMPILING' | 'RUNNING' | 'COMPLETED' | 'FAILED';

export type ProblemDifficulty = 'Easy' | 'Medium' | 'Hard';

export type UserProblemStatus = 'SOLVED' | 'ATTEMPTED' | 'NOT_STARTED';

export type Verdict = 
  | 'PENDING'
  | 'ACCEPTED'
  | 'WRONG_ANSWER'
  | 'TIME_LIMIT_EXCEEDED'
  | 'MEMORY_LIMIT_EXCEEDED'
  | 'RUNTIME_ERROR'
  | 'COMPILATION_ERROR'
  | 'SYSTEM_ERROR';

export interface TestCase {
  id: number;
  problemId: number;
  inputData: string;
  expectedOutput: string;
  isSample: boolean;
}

export interface Problem {
  id: number;
  title: string;
  slug?: string;
  difficulty: ProblemDifficulty;
  category?: string;
  tags: string[];
  acceptanceRate: number;
  description: string;
  timeLimitMs: number;
  memoryLimitMb: number;
  isSpecialJudge?: boolean;
  specialJudgeScript?: string;
  starterTemplates: Record<Language, string>;
  sampleTestCases: TestCase[];
  status?: UserProblemStatus;
}

export interface ExecutionResult {
  id: number;
  testCaseId: number;
  verdict: Verdict;
  runtimeMs: number;
  memoryKb: number;
  stdoutSnippet?: string;
  stderrSnippet?: string;
  errorMessage?: string;
  isSample?: boolean;
}

export interface Submission {
  id: number;
  userId: number;
  problemId: number;
  language: Language;
  sourceCode: string;
  priority?: number;            // AMQP Task Priority: 1=Low, 5=Normal, 10=Contest High
  status: SubmissionStatus;
  verdict: Verdict;
  score?: number;               // Partial score percentage (0 to 100)
  passedTestCases?: number;
  totalTestCases?: number;
  totalRuntimeMs?: number;
  maxMemoryKb?: number;
  compileOutput?: string;
  createdAt: string;
  executionResults: ExecutionResult[];
}

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  institution?: string;
  role: 'student' | 'admin' | 'judge_admin';
  token?: string;
}

export interface WorkerNode {
  id: string;
  name: string;
  status: 'idle' | 'executing' | 'recovering' | 'offline';
  currentSubmissionId?: number;
  processedCount: number;
  cpuUsage: number;
  memoryUsageMb: number;
}
