import { Submission, ExecutionResult, Verdict, Language } from '../types';

const API_BASE = '/api';

export interface RunResultResponse {
  verdict: Verdict;
  runtime_ms: number;
  memory_kb: number;
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
  execution_results: ExecutionResult[];
}

export async function submitSolution(
  problemId: number,
  language: Language,
  sourceCode: string,
  priority: number = 5,
  userId: number = 1
): Promise<Submission> {
  const resp = await fetch(`${API_BASE}/submissions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user_id: userId,
      problem_id: problemId,
      language,
      source_code: sourceCode,
      priority
    })
  });

  if (resp.status === 429) {
    const retryAfter = resp.headers.get('Retry-After') || '15';
    const errData = await resp.json().catch(() => ({}));
    throw new Error(errData.detail || `Rate limit exceeded (HTTP 429). Retry in ${retryAfter} seconds.`);
  }

  if (!resp.ok) {
    const errData = await resp.json().catch(() => ({}));
    throw new Error(errData.detail || `Failed to submit solution (HTTP ${resp.status})`);
  }

  const raw = await resp.json();
  return normalizeSubmission(raw);
}

export async function pollSubmissionStatus(
  submissionId: number,
  onStatusUpdate?: (sub: Submission) => void,
  maxAttempts: number = 30,
  intervalMs: number = 800
): Promise<Submission> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, intervalMs));

    const resp = await fetch(`${API_BASE}/submissions/${submissionId}`);
    if (!resp.ok) {
      continue;
    }

    const raw = await resp.json();
    const sub = normalizeSubmission(raw);

    if (onStatusUpdate) {
      onStatusUpdate(sub);
    }

    if (sub.status === 'COMPLETED' || sub.status === 'FAILED') {
      return sub;
    }
  }

  throw new Error(`Submission #${submissionId} timed out waiting for worker execution.`);
}

export async function runSampleCode(
  problemId: number,
  language: Language,
  sourceCode: string,
  customInput?: string
): Promise<RunResultResponse> {
  const resp = await fetch(`${API_BASE}/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      problem_id: problemId,
      language,
      source_code: sourceCode,
      custom_input: customInput
    })
  });

  if (!resp.ok) {
    const errData = await resp.json().catch(() => ({}));
    throw new Error(errData.detail || `Execution failed (HTTP ${resp.status})`);
  }

  const data = await resp.json();
  return {
    verdict: data.verdict as Verdict,
    runtime_ms: data.runtime_ms ?? 0,
    memory_kb: data.memory_kb ?? 14200.0,
    stdout: data.stdout,
    stderr: data.stderr,
    compile_output: data.compile_output,
    execution_results: (data.execution_results || []).map((r: any) => ({
      id: r.id ?? Date.now(),
      testCaseId: r.test_case_id ?? r.testCaseId,
      verdict: r.verdict as Verdict,
      runtimeMs: r.runtime_ms ?? r.runtimeMs ?? 0,
      memoryKb: r.memory_kb ?? r.memoryKb ?? 14200.0,
      stdoutSnippet: r.stdout_snippet ?? r.stdoutSnippet,
      stderrSnippet: r.stderr_snippet ?? r.stderrSnippet,
      errorMessage: r.error_message ?? r.errorMessage,
      isSample: r.is_sample ?? r.isSample ?? true
    }))
  };
}

export async function fetchAllSubmissions(): Promise<Submission[]> {
  try {
    const resp = await fetch(`${API_BASE}/submissions`);
    if (!resp.ok) return [];
    const list = await resp.json();
    return list.map(normalizeSubmission);
  } catch {
    return [];
  }
}

export async function fetchPrometheusMetrics(): Promise<{
  queueDepth: number;
  activeWorkers: number;
  dlqSize: number;
  avgJudgeTimeMs: number;
  rawText: string;
  verdicts: Record<string, number>;
}> {
  try {
    const resp = await fetch(`${API_BASE}/metrics`);
    if (!resp.ok) throw new Error('Metrics endpoint unavailable');
    const text = await resp.text();

    const getGauge = (name: string, fallback: number): number => {
      const match = text.match(new RegExp(`^${name}\\s+(\\d+(\\.\\d+)?)`, 'm'));
      return match ? parseFloat(match[1]) : fallback;
    };

    const getVerdictCount = (v: string): number => {
      const match = text.match(new RegExp(`submissions_total\\{verdict="${v}"\\}\\s+(\\d+)`));
      return match ? parseInt(match[1], 10) : 0;
    };

    return {
      queueDepth: getGauge('queue_depth', 0),
      activeWorkers: getGauge('active_workers_count', 3),
      dlqSize: getGauge('dead_letter_queue_size', 0),
      avgJudgeTimeMs: getGauge('avg_judge_time_ms', 0),
      rawText: text,
      verdicts: {
        ACCEPTED: getVerdictCount('ACCEPTED'),
        WRONG_ANSWER: getVerdictCount('WRONG_ANSWER'),
        TIME_LIMIT_EXCEEDED: getVerdictCount('TIME_LIMIT_EXCEEDED'),
        MEMORY_LIMIT_EXCEEDED: getGauge('submissions_total{verdict="MEMORY_LIMIT_EXCEEDED"}', 0),
        RUNTIME_ERROR: getGauge('submissions_total{verdict="RUNTIME_ERROR"}', 0),
        COMPILATION_ERROR: getGauge('submissions_total{verdict="COMPILATION_ERROR"}', 0),
        SYSTEM_ERROR: getVerdictCount('SYSTEM_ERROR'),
      }
    };
  } catch (err) {
    return {
      queueDepth: 0,
      activeWorkers: 1,
      dlqSize: 0,
      avgJudgeTimeMs: 0,
      rawText: `# Metrics offline or backend warming up`,
      verdicts: { ACCEPTED: 0, WRONG_ANSWER: 0, TIME_LIMIT_EXCEEDED: 0, SYSTEM_ERROR: 0 }
    };
  }
}

function normalizeSubmission(raw: any): Submission {
  return {
    id: raw.id,
    userId: raw.user_id ?? raw.userId,
    problemId: raw.problem_id ?? raw.problemId,
    language: raw.language,
    sourceCode: raw.source_code ?? raw.sourceCode,
    priority: raw.priority ?? 5,
    status: raw.status,
    verdict: raw.verdict,
    score: raw.score ?? 0,
    passedTestCases: raw.passed_test_cases ?? raw.passedTestCases ?? 0,
    totalTestCases: raw.total_test_cases ?? raw.totalTestCases ?? 0,
    totalRuntimeMs: raw.total_runtime_ms ?? raw.totalRuntimeMs,
    maxMemoryKb: raw.max_memory_kb ?? raw.maxMemoryKb,
    compileOutput: raw.compile_output ?? raw.compileOutput,
    createdAt: raw.created_at
      ? new Date(raw.created_at).toLocaleTimeString()
      : new Date().toLocaleTimeString(),
    executionResults: (raw.execution_results || []).map((r: any) => ({
      id: r.id ?? Date.now(),
      testCaseId: r.test_case_id ?? r.testCaseId,
      verdict: r.verdict as Verdict,
      runtimeMs: r.runtime_ms ?? r.runtimeMs ?? 0,
      memoryKb: r.memory_kb ?? r.memoryKb ?? 14200.0,
      stdoutSnippet: r.stdout_snippet ?? r.stdoutSnippet,
      stderrSnippet: r.stderr_snippet ?? r.stderrSnippet,
      errorMessage: r.error_message ?? r.errorMessage,
      isSample: r.is_sample ?? r.isSample ?? true
    }))
  };
}
