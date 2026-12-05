import React, { useState, useEffect } from 'react';
import Editor from '@monaco-editor/react';
import {
  Play,
  Send,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  FileCode,
  Terminal,
  ChevronUp,
  ChevronDown,
  RotateCcw,
  Copy,
  Check,
  Cpu,
  ShieldAlert,
  Sparkles,
  Layers,
  HelpCircle,
  History
} from 'lucide-react';
import { Problem, Language, Submission, Verdict, ExecutionResult, ProblemDifficulty } from '../types';

interface ProblemEditorViewProps {
  problem: Problem;
  submissions: Submission[];
  onRunCode: (problemId: number, language: Language, code: string) => void;
  onSubmitCode: (problemId: number, language: Language, code: string) => void;
  isExecuting: boolean;
  currentVerdict: Verdict | null;
  lastExecutionResults: ExecutionResult[];
}

export const ProblemEditorView: React.FC<ProblemEditorViewProps> = ({
  problem,
  submissions,
  onRunCode,
  onSubmitCode,
  isExecuting,
  currentVerdict,
  lastExecutionResults,
}) => {
  const [selectedLanguage, setSelectedLanguage] = useState<Language>('python');
  const [codeMap, setCodeMap] = useState<Record<Language, string>>(() => {
    return { ...problem.starterTemplates };
  });
  const [activeLeftTab, setActiveLeftTab] = useState<'description' | 'submissions' | 'hints'>('description');
  const [activeConsoleTab, setActiveConsoleTab] = useState<'testcases' | 'result'>('result');
  const [isConsoleExpanded, setIsConsoleExpanded] = useState<boolean>(true);
  const [selectedTestCaseIndex, setSelectedTestCaseIndex] = useState<number>(0);
  const [customInput, setCustomInput] = useState<string>(
    problem.sampleTestCases[0]?.inputData || ''
  );
  const [copiedSampleId, setCopiedSampleId] = useState<number | null>(null);

  // When problem changes, reset code map
  useEffect(() => {
    setCodeMap({ ...problem.starterTemplates });
    if (problem.sampleTestCases.length > 0) {
      setCustomInput(problem.sampleTestCases[0].inputData);
    }
  }, [problem]);

  const handleLanguageChange = (lang: Language) => {
    setSelectedLanguage(lang);
  };

  const handleCodeChange = (val?: string) => {
    if (val !== undefined) {
      setCodeMap((prev) => ({
        ...prev,
        [selectedLanguage]: val,
      }));
    }
  };

  const handleResetCode = () => {
    setCodeMap((prev) => ({
      ...prev,
      [selectedLanguage]: problem.starterTemplates[selectedLanguage] || '',
    }));
  };

  const currentCode = codeMap[selectedLanguage] || '';

  const handleRun = () => {
    setIsConsoleExpanded(true);
    setActiveConsoleTab('result');
    onRunCode(problem.id, selectedLanguage, currentCode);
  };

  const handleSubmit = () => {
    setIsConsoleExpanded(true);
    setActiveConsoleTab('result');
    onSubmitCode(problem.id, selectedLanguage, currentCode);
  };

  const handleCopySample = (text: string, id: number) => {
    navigator.clipboard.writeText(text);
    setCopiedSampleId(id);
    setTimeout(() => setCopiedSampleId(null), 1500);
  };

  const problemSubmissions = submissions.filter((s) => s.problemId === problem.id);

  const getDifficultyBadge = (difficulty: ProblemDifficulty) => {
    switch (difficulty) {
      case 'Easy':
        return <span className="px-2 py-0.5 text-[11px] font-mono font-semibold rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Easy</span>;
      case 'Medium':
        return <span className="px-2 py-0.5 text-[11px] font-mono font-semibold rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">Medium</span>;
      case 'Hard':
        return <span className="px-2 py-0.5 text-[11px] font-mono font-semibold rounded bg-rose-500/10 text-rose-400 border border-rose-500/20">Hard</span>;
    }
  };

  const getVerdictBadge = (verdict: Verdict) => {
    switch (verdict) {
      case 'ACCEPTED':
        return (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4" /> Accepted
          </div>
        );
      case 'WRONG_ANSWER':
        return (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 font-mono text-xs font-semibold">
            <XCircle className="w-4 h-4" /> Wrong Answer
          </div>
        );
      case 'TIME_LIMIT_EXCEEDED':
        return (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 font-mono text-xs font-semibold">
            <Clock className="w-4 h-4" /> Time Limit Exceeded
          </div>
        );
      case 'RUNTIME_ERROR':
      case 'COMPILATION_ERROR':
        return (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-orange-500/10 border border-orange-500/30 text-orange-400 font-mono text-xs font-semibold">
            <AlertTriangle className="w-4 h-4" /> {verdict === 'COMPILATION_ERROR' ? 'Compilation Error' : 'Runtime Error'}
          </div>
        );
      case 'PENDING':
        return (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 font-mono text-xs font-semibold">
            <span className="w-3 h-3 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin" />
            Executing...
          </div>
        );
      default:
        return (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 font-mono text-xs font-semibold">
            {verdict}
          </div>
        );
    }
  };

  return (
    <div className="h-[calc(100vh-4.5rem)] flex flex-col md:flex-row gap-2 bg-slate-950 text-slate-100 overflow-hidden">
      {/* Left Pane: Problem Description & Statements */}
      <div className="w-full md:w-1/2 flex flex-col bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {/* Left Pane Header Tabs */}
        <div className="bg-slate-950 px-4 py-2 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-1">
            <button
              onClick={() => setActiveLeftTab('description')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                activeLeftTab === 'description'
                  ? 'bg-slate-800 text-white border border-slate-700'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileCode className="w-3.5 h-3.5 text-indigo-400" />
              <span>Description</span>
            </button>
            <button
              onClick={() => setActiveLeftTab('submissions')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                activeLeftTab === 'submissions'
                  ? 'bg-slate-800 text-white border border-slate-700'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <History className="w-3.5 h-3.5 text-indigo-400" />
              <span>Submissions ({problemSubmissions.length})</span>
            </button>
            <button
              onClick={() => setActiveLeftTab('hints')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                activeLeftTab === 'hints'
                  ? 'bg-slate-800 text-white border border-slate-700'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5 text-indigo-400" />
              <span>Editorial & Hints</span>
            </button>
          </div>
        </div>

        {/* Left Pane Tab Body Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 scrollbar-thin scrollbar-thumb-slate-800">
          {activeLeftTab === 'description' && (
            <>
              {/* Problem Metadata Header */}
              <div className="space-y-3 pb-4 border-b border-slate-800/80">
                <div className="flex items-start justify-between gap-3">
                  <h1 className="text-xl font-bold text-white tracking-tight">{problem.title}</h1>
                  {getDifficultyBadge(problem.difficulty)}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <div className="px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-slate-400 font-mono">
                    Time Limit: <span className="text-slate-200 font-semibold">{problem.timeLimitMs}ms</span>
                  </div>
                  <div className="px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-slate-400 font-mono">
                    Memory: <span className="text-slate-200 font-semibold">{problem.memoryLimitMb}MB</span>
                  </div>
                  <div className="px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-slate-400 font-mono">
                    Acceptance: <span className="text-slate-200 font-semibold">{problem.acceptanceRate}%</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {problem.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 bg-slate-950 text-indigo-300 border border-slate-800 rounded-md text-[10px] font-mono"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Problem Description Statement */}
              <div className="prose prose-invert prose-xs max-w-none space-y-4 text-slate-300 leading-relaxed text-xs">
                {problem.description.split('\n\n').map((paragraph, idx) => {
                  if (paragraph.startsWith('### Example')) {
                    const lines = paragraph.split('\n');
                    const title = lines[0];
                    const codeBlock = lines.slice(1).join('\n').replace(/```/g, '');

                    return (
                      <div key={idx} className="bg-slate-950 border border-slate-800/90 rounded-xl p-3.5 space-y-2">
                        <div className="font-semibold text-slate-200 font-mono text-xs flex items-center justify-between">
                          <span>{title.replace('### ', '')}</span>
                          <button
                            onClick={() => handleCopySample(codeBlock, idx)}
                            className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors"
                            title="Copy Example"
                          >
                            {copiedSampleId === idx ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                        <pre className="text-xs font-mono text-slate-300 bg-slate-900 p-2.5 rounded-lg border border-slate-800 whitespace-pre-wrap">
                          {codeBlock}
                        </pre>
                      </div>
                    );
                  }

                  if (paragraph.startsWith('### Constraints:')) {
                    return (
                      <div key={idx} className="bg-slate-950/60 border border-slate-800 p-3.5 rounded-xl space-y-2">
                        <div className="font-bold text-slate-200 font-mono text-xs uppercase tracking-wider text-indigo-400">
                          Constraints
                        </div>
                        <div className="font-mono text-xs text-slate-400 space-y-1">
                          {paragraph.replace('### Constraints:', '').split('\n').filter(Boolean).map((c, i) => (
                            <div key={i}>{c}</div>
                          ))}
                        </div>
                      </div>
                    );
                  }

                  return <p key={idx} className="text-slate-300 leading-normal">{paragraph}</p>;
                })}
              </div>
            </>
          )}

          {activeLeftTab === 'submissions' && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-white font-mono">My Past Submissions</h3>
              {problemSubmissions.length === 0 ? (
                <div className="p-8 text-center text-slate-500 font-mono text-xs bg-slate-950 border border-slate-800 rounded-xl">
                  No submissions yet for this problem. Write code in the editor and click Submit!
                </div>
              ) : (
                <div className="space-y-2">
                  {problemSubmissions.map((sub) => (
                    <div
                      key={sub.id}
                      className="bg-slate-950 border border-slate-800 p-3 rounded-xl flex items-center justify-between text-xs font-mono"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`font-bold ${sub.verdict === 'ACCEPTED' ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {sub.verdict}
                          </span>
                          <span className="text-slate-500">• {sub.language.toUpperCase()}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5">{sub.createdAt}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-slate-300">{sub.totalRuntimeMs || 12}ms</div>
                        <div className="text-[10px] text-slate-500">{sub.maxMemoryKb || 1420}KB</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeLeftTab === 'hints' && (
            <div className="space-y-4">
              <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-2">
                <div className="font-semibold text-amber-400 text-xs flex items-center gap-1.5 font-mono">
                  <Sparkles className="w-4 h-4" /> Hint 1: Optimal Hash Map Lookups
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Instead of using a nested loop with O(N^2) time complexity, store each element's value and index into a hash table in a single pass O(N).
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Pane: Monaco Code Editor & Bottom Verdict Console */}
      <div className="w-full md:w-1/2 flex flex-col bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {/* Monaco Editor Toolbar */}
        <div className="bg-slate-950 px-4 py-2 border-b border-slate-800 flex items-center justify-between">
          {/* Language Selector */}
          <div className="flex items-center space-x-2">
            <label className="text-xs text-slate-400 font-mono font-medium">Language:</label>
            <select
              value={selectedLanguage}
              onChange={(e) => handleLanguageChange(e.target.value as Language)}
              className="bg-slate-900 border border-slate-800 text-indigo-300 font-mono font-semibold text-xs rounded-lg px-3 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="python">Python 3.11 (Active)</option>
              <option value="cpp">C++ 20 GCC 13 (Active)</option>
              <option value="java">Java 21 OpenJDK (Active)</option>
              <option value="javascript">JavaScript Node 20 (Active)</option>
              <option value="rust" disabled>Rust 1.75 (Under Sandbox Construction)</option>
              <option value="go" disabled>Go 1.22 (Under Sandbox Construction)</option>
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleResetCode}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
              title="Reset Code Template"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Editor Body Pane */}
        <div className="flex-1 relative min-h-[250px] bg-[#1e1e1e]">
          <Editor
            height="100%"
            language={
              selectedLanguage === 'cpp'
                ? 'cpp'
                : selectedLanguage === 'python'
                ? 'python'
                : selectedLanguage === 'java'
                ? 'java'
                : selectedLanguage === 'rust'
                ? 'rust'
                : selectedLanguage === 'go'
                ? 'go'
                : 'javascript'
            }
            theme="vs-dark"
            value={currentCode}
            onChange={handleCodeChange}
            options={{
              fontSize: 13,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              automaticLayout: true,
              tabSize: 4,
              fontFamily: 'JetBrains Mono, Menlo, Monaco, Consolas, monospace',
              cursorBlinking: 'smooth',
              smoothScrolling: true,
            }}
          />
        </div>

        {/* Editor Action Bottom Bar & Collapsible Console Header */}
        <div className="bg-slate-950 border-t border-slate-800 p-2.5 flex items-center justify-between">
          <button
            onClick={() => setIsConsoleExpanded(!isConsoleExpanded)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-xl text-xs font-mono transition-all"
          >
            <Terminal className="w-3.5 h-3.5 text-indigo-400" />
            <span>Console & Testcases</span>
            {isConsoleExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>

          <div className="flex items-center space-x-2">
            {/* Run Code (Secondary action) */}
            <button
              onClick={handleRun}
              disabled={isExecuting}
              className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/80 rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 fill-current text-slate-300" />
              <span>Run Code</span>
            </button>

            {/* Submit Code (Primary Accent Action) */}
            <button
              onClick={handleSubmit}
              disabled={isExecuting}
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-xl shadow-md shadow-emerald-600/25 transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              {isExecuting ? (
                <>
                  <span className="w-3 h-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  <span>Evaluating...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Solution</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Console & Test Result Panel */}
        {isConsoleExpanded && (
          <div className="bg-slate-950 border-t border-slate-800 h-52 flex flex-col">
            {/* Console Tabs Header */}
            <div className="bg-slate-900 px-4 py-1.5 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setActiveConsoleTab('testcases')}
                  className={`px-3 py-1 rounded-lg text-xs font-mono font-medium transition-all ${
                    activeConsoleTab === 'testcases'
                      ? 'bg-slate-800 text-white border border-slate-700'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Test Cases ({problem.sampleTestCases.length})
                </button>
                <button
                  onClick={() => setActiveConsoleTab('result')}
                  className={`px-3 py-1 rounded-lg text-xs font-mono font-medium transition-all flex items-center gap-1.5 ${
                    activeConsoleTab === 'result'
                      ? 'bg-slate-800 text-white border border-slate-700'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span>Test Result</span>
                  {currentVerdict && getVerdictBadge(currentVerdict)}
                </button>
              </div>
            </div>

            {/* Console Body Area */}
            <div className="flex-1 overflow-y-auto p-4 font-mono text-xs">
              {activeConsoleTab === 'testcases' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5 pb-1">
                    {problem.sampleTestCases.map((tc, idx) => (
                      <button
                        key={tc.id}
                        onClick={() => {
                          setSelectedTestCaseIndex(idx);
                          setCustomInput(tc.inputData);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all flex items-center gap-1 ${
                          selectedTestCaseIndex === idx
                            ? 'bg-indigo-600 text-white font-bold shadow-sm'
                            : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white hover:bg-slate-800'
                        }`}
                      >
                        <span>Case {idx + 1}</span>
                        {!tc.isSample && (
                          <span className="text-[9px] px-1 bg-slate-950 text-slate-400 rounded">Hidden</span>
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] text-slate-400">Sample Input:</label>
                    <textarea
                      value={customInput}
                      onChange={(e) => setCustomInput(e.target.value)}
                      className="w-full h-20 bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              )}

              {activeConsoleTab === 'result' && (
                <div className="space-y-3">
                  {isExecuting ? (
                    <div className="py-6 flex flex-col items-center justify-center space-y-2">
                      <div className="w-6 h-6 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
                      <div className="text-xs text-indigo-400 font-mono font-semibold">
                        Evaluating submission in sandboxed container...
                      </div>
                    </div>
                  ) : currentVerdict ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between bg-slate-900 p-3 rounded-xl border border-slate-800">
                        <div>
                          <div className="text-sm font-bold flex items-center gap-2">
                            {getVerdictBadge(currentVerdict)}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1">
                            Passed {lastExecutionResults.filter(r => r.verdict === 'ACCEPTED').length} / {lastExecutionResults.length} Test Cases
                          </div>
                        </div>

                        <div className="flex items-center gap-4 text-right">
                          <div>
                            <div className="text-[10px] text-slate-500">Avg Runtime</div>
                            <div className="font-bold text-slate-200">
                              {Math.round(lastExecutionResults.reduce((acc, r) => acc + r.runtimeMs, 0) / (lastExecutionResults.length || 1))} ms
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-slate-500">Max Memory</div>
                            <div className="font-bold text-slate-200">
                              {Math.max(...lastExecutionResults.map(r => r.memoryKb), 14200)} KB
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Compilation Error Diagnostic Banner */}
                      {currentVerdict === 'COMPILATION_ERROR' && (
                        <div className="bg-rose-950/40 border border-rose-500/50 p-3.5 rounded-xl space-y-2 text-xs font-mono">
                          <div className="text-rose-300 font-bold flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4 text-rose-400" />
                            <span>Compiler Diagnostic Error Output:</span>
                          </div>
                          <pre className="p-3 bg-slate-950 rounded-lg border border-rose-500/30 text-rose-300 text-[11px] overflow-x-auto whitespace-pre-wrap leading-relaxed">
                            {lastExecutionResults[0]?.stderrSnippet || lastExecutionResults[0]?.errorMessage || 'Compilation failed with syntax or type errors.'}
                          </pre>
                        </div>
                      )}

                      {/* Time Limit Exceeded Banner */}
                      {currentVerdict === 'TIME_LIMIT_EXCEEDED' && (
                        <div className="bg-amber-950/40 border border-amber-500/50 p-3.5 rounded-xl space-y-1.5 text-xs font-mono">
                          <div className="text-amber-300 font-bold flex items-center gap-1.5">
                            <Clock className="w-4 h-4 text-amber-400" />
                            <span>Execution Terminated: Time Limit Exceeded (&gt; {problem.timeLimitMs}ms)</span>
                          </div>
                          <p className="text-[11px] text-slate-400 font-sans">
                            The host watchdog timer killed the container process because it failed to finish within the configured wall-clock time limit. Check for infinite loops (e.g. while True) or suboptimal algorithmic complexity.
                          </p>
                        </div>
                      )}

                      {/* Test cases list badge selection */}
                      {lastExecutionResults.length > 0 && currentVerdict !== 'COMPILATION_ERROR' && (
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {lastExecutionResults.map((res, idx) => (
                              <button
                                key={res.id}
                                onClick={() => setSelectedTestCaseIndex(idx)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all flex items-center gap-1 ${
                                  selectedTestCaseIndex === idx
                                    ? 'ring-2 ring-indigo-500 font-bold bg-slate-800 text-white'
                                    : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
                                }`}
                              >
                                <span
                                  className={`w-2 h-2 rounded-full ${
                                    res.verdict === 'ACCEPTED'
                                      ? 'bg-emerald-400'
                                      : res.verdict === 'WRONG_ANSWER'
                                      ? 'bg-rose-500'
                                      : 'bg-amber-400'
                                  }`}
                                />
                                <span>Case {idx + 1}</span>
                              </button>
                            ))}
                          </div>

                          {/* Detail for selected test case result */}
                          {lastExecutionResults[selectedTestCaseIndex || 0] && (
                            <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 space-y-2.5">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-300">
                                  Case {(selectedTestCaseIndex || 0) + 1} Evaluation Detail
                                </span>
                                {getVerdictBadge(lastExecutionResults[selectedTestCaseIndex || 0].verdict)}
                              </div>

                              <div className="space-y-2 text-xs font-mono">
                                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800/80">
                                  <div className="text-[10px] text-slate-500">Input Data:</div>
                                  <div className="text-slate-300 mt-0.5">
                                    {problem.sampleTestCases[selectedTestCaseIndex || 0]?.inputData || 'N/A'}
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                  <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800/80">
                                    <div className="text-[10px] text-slate-500">Output / Execution Log:</div>
                                    <div
                                      className={`mt-0.5 whitespace-pre-wrap ${
                                        lastExecutionResults[selectedTestCaseIndex || 0].verdict === 'ACCEPTED'
                                          ? 'text-emerald-400 font-semibold'
                                          : 'text-rose-400 font-semibold'
                                      }`}
                                    >
                                      {lastExecutionResults[selectedTestCaseIndex || 0].stdoutSnippet || 'No output'}
                                    </div>
                                  </div>

                                  <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800/80">
                                    <div className="text-[10px] text-slate-500">Expected Output:</div>
                                    <div className="text-slate-300 font-semibold mt-0.5">
                                      {problem.sampleTestCases[selectedTestCaseIndex || 0]?.expectedOutput || 'N/A'}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="py-6 text-center text-slate-500 font-mono text-xs">
                      Click "Run Code" to test against sample cases, or "Submit Solution" for official evaluation.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
