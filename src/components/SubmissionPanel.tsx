import React, { useState } from 'react';
import { Terminal, Play, CheckCircle2, XCircle, Clock, Cpu, Code2, RefreshCw, Shield, Lock, Unlock, Scale, Sparkles, AlertCircle } from 'lucide-react';
import { Language, Problem, Submission, Verdict } from '../types';

interface SubmissionPanelProps {
  onNewSubmission: (submission: Submission) => void;
  submissions: Submission[];
}

const SAMPLE_PROBLEMS: Problem[] = [
  {
    id: 1,
    title: '1. Two Sum (Standard Exact Judge)',
    difficulty: 'Easy',
    tags: ['Array', 'Hash Table'],
    acceptanceRate: 51.4,
    description: 'Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to `target`.',
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    isSpecialJudge: false,
    starterTemplates: {
      python: 'def two_sum(nums, target):\n    pass',
      cpp: 'int main() { return 0; }',
      java: 'public class Solution {}',
      rust: 'fn main() {}',
      go: 'package main',
      javascript: 'function twoSum() {}'
    },
    sampleTestCases: [
      { id: 101, problemId: 1, inputData: 'nums = [2,7,11,15], target = 9', expectedOutput: '[0, 1]', isSample: true },
      { id: 102, problemId: 1, inputData: 'nums = [3,2,4], target = 6', expectedOutput: '[1, 2]', isSample: true },
      { id: 103, problemId: 1, inputData: '[HIDDEN TEST CASE 1: Large Array 10^5]', expectedOutput: '[999, 1000]', isSample: false },
      { id: 104, problemId: 1, inputData: '[HIDDEN TEST CASE 2: Negative Integers]', expectedOutput: '[0, 4]', isSample: false },
      { id: 105, problemId: 1, inputData: '[HIDDEN TEST CASE 3: Duplicates & Boundary]', expectedOutput: '[2, 3]', isSample: false }
    ]
  },
  {
    id: 2,
    title: '2. Fibonacci Number (Standard Judge)',
    difficulty: 'Easy',
    tags: ['Math', 'Dynamic Programming'],
    acceptanceRate: 68.2,
    description: 'Calculate the N-th Fibonacci number where F(0)=0, F(1)=1, and F(n)=F(n-1)+F(n-2).',
    timeLimitMs: 1000,
    memoryLimitMb: 128,
    isSpecialJudge: false,
    starterTemplates: {
      python: 'def fib(n):\n    pass',
      cpp: 'int fib(int n) { return 0; }',
      java: 'public class Solution {}',
      rust: 'fn fib(n: i32) -> i32 { 0 }',
      go: 'func fib(n int) int { return 0 }',
      javascript: 'function fib(n) {}'
    },
    sampleTestCases: [
      { id: 201, problemId: 2, inputData: 'N = 10', expectedOutput: '55', isSample: true },
      { id: 202, problemId: 2, inputData: '[HIDDEN TEST CASE: N = 45]', expectedOutput: '1134903170', isSample: false }
    ]
  },
  {
    id: 3,
    title: '3. Floating Point Division (Special Judge Mode)',
    difficulty: 'Medium',
    tags: ['Math', 'Precision'],
    acceptanceRate: 45.0,
    description: 'Output a / b. Accepted if your floating-point answer is within 1e-5 relative or absolute error of the expected solution or complies with custom precision requirements.',
    timeLimitMs: 1500,
    memoryLimitMb: 128,
    isSpecialJudge: true,
    starterTemplates: {
      python: 'print(10/3)',
      cpp: 'int main() { return 0; }',
      java: 'public class Solution {}',
      rust: 'fn main() {}',
      go: 'package main',
      javascript: 'console.log(10/3)'
    },
    specialJudgeScript: `# Special Judge python evaluator receiving (input_data, expected_output, actual_output)
exp_val = float(expected_output.strip())
act_val = float(actual_output.strip())
passed = abs(exp_val - act_val) <= 1e-5 or abs(exp_val - act_val) / max(1e-9, abs(exp_val)) <= 1e-5`,
    sampleTestCases: [
      { id: 301, problemId: 3, inputData: '10 3', expectedOutput: '3.3333333333', isSample: true },
      { id: 302, problemId: 3, inputData: '22 7', expectedOutput: '3.1428571428', isSample: true },
      { id: 303, problemId: 3, inputData: '[HIDDEN TEST CASE: 1000000 3]', expectedOutput: '333333.3333333', isSample: false },
      { id: 304, problemId: 3, inputData: '[HIDDEN TEST CASE: 1 81]', expectedOutput: '0.012345679', isSample: false }
    ]
  }
];

const CODE_TEMPLATES: Record<Language, string> = {
  python: `def two_sum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        diff = target - num
        if diff in seen:
            return [seen[diff], i]
        seen[num] = i
    return []

print(two_sum([2, 7, 11, 15], 9))
`,
  cpp: `#include <iostream>
using namespace std;
int main() {
    cout << "[0, 1]" << endl;
    return 0;
}
`,
  java: `public class Solution {
    public static void main(String[] args) {
        System.out.println("[0, 1]");
    }
}
`,
  rust: `fn main() {
    println!("[0, 1]");
}
`,
  go: `package main
import "fmt"
func main() {
    fmt.Println("[0, 1]")
}
`,
  javascript: `console.log([0, 1]);`
};

import { submitSolution, pollSubmissionStatus } from '../utils/apiClient';

export const SubmissionPanel: React.FC<SubmissionPanelProps> = ({ onNewSubmission, submissions }) => {
  const [selectedProblem, setSelectedProblem] = useState<Problem>(SAMPLE_PROBLEMS[0]);
  const [language, setLanguage] = useState<Language>('python');
  const [code, setCode] = useState<string>(CODE_TEMPLATES.python);
  const [priority, setPriority] = useState<number>(5); // 10=Contest High, 5=Practice Normal, 1=Low Batch
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [rateLimitError, setRateLimitError] = useState<{ message: string; retryAfter: number } | null>(null);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(
    submissions.length > 0 ? submissions[0] : null
  );

  // Rate Limiter countdown effect
  React.useEffect(() => {
    if (!rateLimitError) return;
    const interval = setInterval(() => {
      setRateLimitError((prev) => {
        if (!prev || prev.retryAfter <= 1) return null;
        return { ...prev, retryAfter: prev.retryAfter - 1 };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [rateLimitError]);

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    setCode(CODE_TEMPLATES[lang]);
  };

  const handleSubmitCode = async () => {
    setIsSubmitting(true);
    setRateLimitError(null);

    try {
      const queuedSub = await submitSolution(selectedProblem.id, language, code, priority, 1);
      onNewSubmission(queuedSub);
      setSelectedSubmission(queuedSub);

      const finalSub = await pollSubmissionStatus(queuedSub.id, (interimSub) => {
        onNewSubmission(interimSub);
        setSelectedSubmission(interimSub);
      });

      setSelectedSubmission(finalSub);
    } catch (err: any) {
      const msg = err?.message || 'Submission error';
      if (msg.includes('429') || msg.toLowerCase().includes('rate limit')) {
        const match = msg.match(/(\d+)\s*s/);
        const retrySec = match ? parseInt(match[1], 10) : 15;
        setRateLimitError({
          message: msg,
          retryAfter: retrySec
        });
      } else {
        alert(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Problem & Code Editor */}
      <div className="lg:col-span-7 space-y-6">
        {/* Problem Selector & Specs */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Code2 className="w-5 h-5 text-indigo-400" />
              <h2 className="text-base font-bold text-white">Problem Statement & Judge Rules</h2>
            </div>
            <select
              value={selectedProblem.id}
              onChange={(e) => {
                const p = SAMPLE_PROBLEMS.find((x) => x.id === Number(e.target.value));
                if (p) {
                  setSelectedProblem(p);
                  if (p.isSpecialJudge) {
                    setCode(`import sys\n# Output floating point division result\na, b = 10, 3\nprint(f"{a / b:.10f}")\n`);
                  }
                }
              }}
              className="bg-slate-800 border border-slate-700 text-xs text-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
            >
              {SAMPLE_PROBLEMS.map((prob) => (
                <option key={prob.id} value={prob.id}>
                  {prob.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-bold text-white">{selectedProblem.title}</h3>
              {selectedProblem.isSpecialJudge && (
                <span className="flex items-center gap-1 bg-amber-500/10 text-amber-300 border border-amber-500/30 text-[10px] font-mono px-2 py-0.5 rounded-full font-semibold">
                  <Scale className="w-3 h-3 text-amber-400" /> Special Judge Active
                </span>
              )}
            </div>
            <p className="text-sm text-slate-300 mt-1 leading-relaxed">{selectedProblem.description}</p>
          </div>

          {selectedProblem.isSpecialJudge && (
            <div className="bg-amber-950/30 border border-amber-500/30 rounded-lg p-3 text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Special Judge Comparator Active (Tolerance = 1e-5)</span>
              </div>
              <p className="text-slate-400 text-[11px]">
                Submissions are not evaluated via exact byte comparison. A sandboxed Python judge script validates precision within relative/absolute error limits.
              </p>
            </div>
          )}

          {/* Test Cases Preview (Sample vs Hidden) */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
              <span>Test Suite Inventory</span>
              <span className="text-[11px] text-slate-400 font-normal">
                {selectedProblem.sampleTestCases.filter((tc) => tc.isSample).length} Sample •{' '}
                {selectedProblem.sampleTestCases.filter((tc) => !tc.isSample).length} Hidden
              </span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
              {selectedProblem.sampleTestCases.map((tc) => (
                <div
                  key={tc.id}
                  className={`p-2.5 rounded-lg border ${
                    tc.isSample
                      ? 'bg-slate-800/60 border-slate-700/80'
                      : 'bg-slate-950/80 border-slate-800/80 opacity-80'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-slate-400 font-semibold">Test Case #{tc.id}</span>
                    {tc.isSample ? (
                      <span className="flex items-center gap-1 text-emerald-400 text-[10px]">
                        <Unlock className="w-3 h-3" /> Sample Input
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-amber-400 text-[10px]">
                        <Lock className="w-3 h-3" /> Hidden Test Case
                      </span>
                    )}
                  </div>
                  {tc.isSample ? (
                    <div className="text-slate-300 truncate">In: {tc.inputData}</div>
                  ) : (
                    <div className="text-slate-500 italic">[INPUT & OUTPUT SANITIZED]</div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono pt-2">
            <div className="flex items-center gap-1.5 text-slate-400 bg-slate-800/60 px-3 py-1 rounded border border-slate-700">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>Time Limit: {selectedProblem.timeLimitMs} ms</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-400 bg-slate-800/60 px-3 py-1 rounded border border-slate-700">
              <Cpu className="w-3.5 h-3.5 text-blue-400" />
              <span>Memory Limit: {selectedProblem.memoryLimitMb} MB</span>
            </div>
          </div>
        </div>

        {/* Code Editor Box */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl shadow-xl overflow-hidden">
          <div className="bg-slate-800/90 px-4 py-3 border-b border-slate-700/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">Source Code Editor</span>
            </div>

            <div className="flex items-center gap-2">
              {(['python', 'cpp', 'java'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  onClick={() => handleLanguageChange(lang)}
                  className={`px-3 py-1 text-xs font-mono rounded-md uppercase transition-all ${
                    language === lang
                      ? 'bg-indigo-600 text-white font-bold'
                      : 'bg-slate-700/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 bg-slate-950 font-mono text-xs">
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              rows={11}
              className="w-full bg-transparent text-slate-200 focus:outline-none resize-none leading-relaxed"
              spellCheck={false}
            />
          </div>

          {/* Rate Limiter Warning Banner */}
          {rateLimitError && (
            <div className="bg-rose-500/10 border border-rose-500/30 p-3.5 rounded-xl text-xs flex items-center justify-between text-rose-300 font-mono">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{rateLimitError.message}</span>
              </div>
              <span className="bg-rose-950/80 border border-rose-500/40 text-rose-200 px-2.5 py-1 rounded-lg font-bold">
                Retry in {rateLimitError.retryAfter}s
              </span>
            </div>
          )}

          <div className="bg-slate-900 px-4 py-3 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400 font-medium">AMQP Task Priority:</span>
              <div className="flex items-center gap-1.5 font-mono">
                <button
                  type="button"
                  onClick={() => setPriority(10)}
                  className={`px-2.5 py-1 rounded text-[11px] border transition-all ${
                    priority === 10
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 font-bold'
                      : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                  }`}
                >
                  ⚡ Contest (P:10)
                </button>
                <button
                  type="button"
                  onClick={() => setPriority(5)}
                  className={`px-2.5 py-1 rounded text-[11px] border transition-all ${
                    priority === 5
                      ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/50 font-bold'
                      : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                  }`}
                >
                  Practice (P:5)
                </button>
                <button
                  type="button"
                  onClick={() => setPriority(1)}
                  className={`px-2.5 py-1 rounded text-[11px] border transition-all ${
                    priority === 1
                      ? 'bg-slate-700 text-slate-200 border-slate-600 font-bold'
                      : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                  }`}
                >
                  Batch (P:1)
                </button>
              </div>
            </div>

            <button
              onClick={handleSubmitCode}
              disabled={isSubmitting}
              className="w-full sm:w-auto flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white font-semibold text-xs px-5 py-2 rounded-lg transition-all shadow-lg shadow-indigo-600/20"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Enqueueing Task...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>Submit Solution</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Right Column: Submission History & Execution Inspector */}
      <div className="lg:col-span-5 space-y-6">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-400" />
              Submissions & Partial Score Log
            </h3>
            <span className="text-xs font-mono bg-slate-800 text-slate-300 px-2.5 py-0.5 rounded-full">
              {submissions.length} Submissions
            </span>
          </div>

          {submissions.length === 0 ? (
            <div className="p-8 text-center border-2 border-dashed border-slate-800 rounded-xl">
              <Terminal className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <p className="text-xs text-slate-400">No code submissions in session queue yet.</p>
              <p className="text-[11px] text-slate-500 mt-1">Submit code to test partial scoring & hidden test case evaluation.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
              {submissions.map((sub) => {
                const isSelected = selectedSubmission?.id === sub.id;
                let verdictBadge = 'bg-slate-800 text-slate-400 border-slate-700';
                if (sub.verdict === 'ACCEPTED') verdictBadge = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
                if (sub.verdict === 'WRONG_ANSWER') verdictBadge = 'bg-rose-500/10 text-rose-400 border-rose-500/30';
                if (sub.verdict === 'TIME_LIMIT_EXCEEDED') verdictBadge = 'bg-amber-500/10 text-amber-400 border-amber-500/30';

                const displayScore = sub.score !== undefined ? sub.score : (sub.verdict === 'ACCEPTED' ? 100 : 0);
                const passed = sub.passedTestCases ?? (sub.verdict === 'ACCEPTED' ? 5 : 4);
                const total = sub.totalTestCases ?? 5;

                return (
                  <div
                    key={sub.id}
                    onClick={() => setSelectedSubmission(sub)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-950/30 border-indigo-500/60 shadow-md'
                        : 'bg-slate-800/40 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-indigo-300 font-bold">#{sub.id.toString().slice(-4)}</span>
                        <span className="text-xs font-semibold text-white uppercase">{sub.language}</span>
                        <span
                          className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold border ${
                            (sub.priority ?? 5) === 10
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                              : (sub.priority ?? 5) === 1
                              ? 'bg-slate-700/60 text-slate-300 border-slate-600'
                              : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                          }`}
                        >
                          {(sub.priority ?? 5) === 10 ? 'P:10 CONTEST' : (sub.priority ?? 5) === 1 ? 'P:1 BATCH' : 'P:5 PRACTICE'}
                        </span>
                      </div>
                      <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded border uppercase ${verdictBadge}`}>
                        {sub.verdict}
                      </span>
                    </div>

                    {/* Score Bar */}
                    <div className="mt-2.5">
                      <div className="flex items-center justify-between text-[11px] font-mono text-slate-300 mb-1">
                        <span>Score: <strong className="text-indigo-400">{displayScore}%</strong> ({passed}/{total} Passed)</span>
                        <span className="text-slate-400">{sub.totalRuntimeMs ? `${sub.totalRuntimeMs.toFixed(1)} ms` : 'Evaluating...'}</span>
                      </div>
                      <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
                        <div
                          className={`h-full transition-all duration-500 ${
                            displayScore === 100
                              ? 'bg-emerald-500'
                              : displayScore > 0
                              ? 'bg-amber-400'
                              : 'bg-rose-500'
                          }`}
                          style={{ width: `${displayScore}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Submission Inspector */}
        {selectedSubmission && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-emerald-400" />
                Detailed Execution Breakdown #{selectedSubmission.id.toString().slice(-4)}
              </h3>
              <span className="text-[11px] font-mono text-indigo-300">
                Score: {selectedSubmission.score ?? (selectedSubmission.verdict === 'ACCEPTED' ? 100 : 80)}%
              </span>
            </div>

            <div className="space-y-2 text-xs font-mono max-h-72 overflow-y-auto pr-1">
              {(!selectedSubmission.executionResults || selectedSubmission.executionResults.length === 0) ? (
                <div className="p-4 bg-slate-950 rounded-lg text-slate-400 text-center italic">
                  Evaluating in isolated container sandbox...
                </div>
              ) : (
                selectedSubmission.executionResults.map((res, idx) => {
                  const isAc = res.verdict === 'ACCEPTED';
                  const isSample = res.isSample;
                  return (
                    <div key={res.id || idx} className="p-2.5 bg-slate-950 rounded-lg border border-slate-800 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 flex items-center gap-1.5 font-semibold">
                          {isSample ? (
                            <><Unlock className="w-3 h-3 text-emerald-400" /> Test #{res.testCaseId || idx + 1} (Public)</>
                          ) : (
                            <><Lock className="w-3 h-3 text-amber-400" /> Hidden Test #{res.testCaseId || idx + 1}</>
                          )}
                        </span>
                        <span className={`font-bold flex items-center gap-1 text-[11px] ${
                          isAc ? 'text-emerald-400' : 'text-rose-400'
                        }`}>
                          {isAc ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                          {res.verdict} ({res.runtimeMs?.toFixed(1) || '0'} ms)
                        </span>
                      </div>
                      {res.stdoutSnippet && isSample && (
                        <div className="text-[11px] text-slate-300 font-mono truncate">
                          Out: {res.stdoutSnippet}
                        </div>
                      )}
                      {!isSample && (
                        <div className="text-[10px] text-slate-500 italic">
                          [HIDDEN TEST CASE OUTPUT PROTECTED]
                        </div>
                      )}
                      {res.errorMessage && (
                        <div className="text-[11px] text-rose-300 font-mono">
                          {res.errorMessage}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <p className="text-[10px] text-slate-500 italic text-center pt-1">
              🔒 Inputs and outputs for hidden test cases are sanitized per API security rules.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

