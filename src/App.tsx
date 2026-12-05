import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { ProblemListView } from './components/ProblemListView';
import { ProblemEditorView } from './components/ProblemEditorView';
import { SubmissionHistoryView } from './components/SubmissionHistoryView';
import { ContestLeaderboard } from './components/ContestLeaderboard';
import { ArchitectureDiagram } from './components/ArchitectureDiagram';
import { WorkerClusterView } from './components/WorkerClusterView';
import { ObservabilityDashboard } from './components/ObservabilityDashboard';
import { SecurityAuditPanel } from './components/SecurityAuditPanel';
import { MonorepoViewer } from './components/MonorepoViewer';
import { AuthPage } from './components/AuthPage';
import { Download, PackageCheck, CheckCircle2 } from 'lucide-react';

import { PROBLEMS_DATA } from './data/problems';
import { Problem, Submission, Language, Verdict, ExecutionResult, WorkerNode, AuthUser } from './types';
import { submitSolution, pollSubmissionStatus, runSampleCode, fetchAllSubmissions } from './utils/apiClient';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [problemSearchFilter, setProblemSearchFilter] = useState<string>('');
  const [problems, setProblems] = useState<Problem[]>(PROBLEMS_DATA);
  const [selectedProblem, setSelectedProblem] = useState<Problem>(PROBLEMS_DATA[0]);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>({
    id: 1,
    username: 'code_student',
    email: 'student@university.edu',
    institution: 'University Computer Science',
    role: 'student',
    token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.demo.sig',
  });
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);

  // Execution state
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const [currentVerdict, setCurrentVerdict] = useState<Verdict | null>(null);
  const [lastExecutionResults, setLastExecutionResults] = useState<ExecutionResult[]>([]);

  // System admin tabs (for viva topology)
  const [adminTab, setAdminTab] = useState<'topology' | 'workers' | 'metrics' | 'security' | 'monorepo'>('topology');

  // Submissions state initialized empty
  const [submissions, setSubmissions] = useState<Submission[]>([]);

  const [workers, setWorkers] = useState<WorkerNode[]>([
    { id: 'w1', name: 'worker-1', status: 'idle', processedCount: 14, cpuUsage: 2.1, memoryUsageMb: 84 },
    { id: 'w2', name: 'worker-2', status: 'idle', processedCount: 18, cpuUsage: 1.8, memoryUsageMb: 91 },
    { id: 'w3', name: 'worker-3', status: 'idle', processedCount: 11, cpuUsage: 2.4, memoryUsageMb: 78 },
  ]);

  const handleNavigateTab = (tabId: string, searchFilter?: string) => {
    if (searchFilter !== undefined) {
      setProblemSearchFilter(searchFilter);
    }
    setActiveTab(tabId);
  };

  const handleSelectProblem = (p: Problem) => {
    setSelectedProblem(p);
    setActiveTab('editor');
  };

  const handleLogin = (user: AuthUser) => {
    setCurrentUser(user);
    setShowAuthModal(false);
  };

  const handleLogout = () => {
    setCurrentUser(null);
  };

  // Load initial submissions from real backend on mount
  useEffect(() => {
    fetchAllSubmissions().then((subs) => {
      if (subs && subs.length > 0) {
        setSubmissions(subs);
      }
    });
  }, []);

  const handleRunCode = async (problemId: number, language: Language, code: string) => {
    setIsExecuting(true);
    setCurrentVerdict('PENDING');

    try {
      const runResult = await runSampleCode(problemId, language, code);
      setCurrentVerdict(runResult.verdict);
      setLastExecutionResults(runResult.execution_results);
    } catch (err: any) {
      setCurrentVerdict('SYSTEM_ERROR');
      setLastExecutionResults([
        {
          id: Date.now(),
          testCaseId: 0,
          verdict: 'SYSTEM_ERROR',
          runtimeMs: 0,
          memoryKb: 0,
          stdoutSnippet: null,
          stderrSnippet: err?.message || 'Infrastructure execution error',
          errorMessage: err?.message || 'Infrastructure error',
          isSample: true,
        },
      ]);
    } finally {
      setIsExecuting(false);
    }
  };

  const handleSubmitCode = async (problemId: number, language: Language, code: string) => {
    setIsExecuting(true);
    setCurrentVerdict('PENDING');

    try {
      // 1. Submit solution to backend
      const queuedSub = await submitSolution(
        problemId,
        language,
        code,
        5,
        currentUser ? currentUser.id : 1
      );

      // 2. Add to active submissions list
      setSubmissions((prev) => [queuedSub, ...prev.filter((s) => s.id !== queuedSub.id)]);

      // 3. Poll for real worker verdict
      const finalSub = await pollSubmissionStatus(queuedSub.id, (interimSub) => {
        setSubmissions((prev) =>
          prev.map((s) => (s.id === interimSub.id ? interimSub : s))
        );
      });

      // 4. Update UI with final verdict
      setCurrentVerdict(finalSub.verdict);
      setLastExecutionResults(finalSub.executionResults);

      setSubmissions((prev) =>
        prev.map((s) => (s.id === finalSub.id ? finalSub : s))
      );

      const isAccepted = finalSub.verdict === 'ACCEPTED';
      setProblems((prev) =>
        prev.map((p) => (p.id === problemId ? { ...p, status: isAccepted ? 'SOLVED' : 'ATTEMPTED' } : p))
      );
      setSelectedProblem((prev) => (prev.id === problemId ? { ...prev, status: isAccepted ? 'SOLVED' : 'ATTEMPTED' } : prev));
    } catch (err: any) {
      setCurrentVerdict('SYSTEM_ERROR');
      const errorMsg = err?.message || 'Submission failed';
      setLastExecutionResults([
        {
          id: Date.now(),
          testCaseId: 0,
          verdict: 'SYSTEM_ERROR',
          runtimeMs: 0,
          memoryKb: 0,
          stdoutSnippet: null,
          stderrSnippet: errorMsg,
          errorMessage: errorMsg,
          isSample: true,
        },
      ]);
    } finally {
      setIsExecuting(false);
    }
  };

  const handleSimulateCrash = (workerId: string) => {
    setWorkers((prev) =>
      prev.map((w) => (w.id === workerId ? { ...w, status: 'offline', currentSubmissionId: undefined } : w))
    );
    setTimeout(() => {
      setWorkers((prev) => prev.map((w) => (w.id === workerId ? { ...w, status: 'idle' } : w)));
    }, 3500);
  };

  const handleAddWorker = () => {
    const nextNum = workers.length + 1;
    const newWorker: WorkerNode = {
      id: `w${nextNum}`,
      name: `worker-${nextNum}`,
      status: 'idle',
      processedCount: 0,
      cpuUsage: 1.2,
      memoryUsageMb: 72,
    };
    setWorkers((prev) => [...prev, newWorker]);
  };

  const queuedCount = submissions.filter((s) => s.status === 'QUEUED').length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row font-sans selection:bg-indigo-500 selection:text-white">
      {/* Left Column Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        onOpenAuth={() => setShowAuthModal(true)}
        onLogout={handleLogout}
        activeProblemTitle={selectedProblem.title}
        onRunQuickCode={() => {
          if (activeTab !== 'editor') setActiveTab('editor');
        }}
      />

      {/* Right Column Main Workspace & Body Container */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto">
        {/* Auth Modal Overlay */}
        {showAuthModal && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="relative w-full max-w-md">
              <AuthPage onLogin={handleLogin} onCancel={() => setShowAuthModal(false)} />
            </div>
          </div>
        )}

        {/* Top Direct Download Banner for Complete Project ZIP */}
        <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-950 border-b border-indigo-500/30 px-4 py-2.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-emerald-500/20 text-emerald-400 rounded-lg border border-emerald-500/30">
              <PackageCheck className="w-4 h-4" />
            </div>
            <div>
              <span className="font-semibold text-white">Full Distributed Remote Code Execution System</span>
              <span className="text-slate-400 text-[11px] ml-2 hidden md:inline">
                (All 62 files included • FastAPI + Celery + Docker Sandboxing + Tests)
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href="/distributed-remote-code-execution-system.zip"
              download="distributed-remote-code-execution-system.zip"
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-mono font-bold rounded-lg shadow-md shadow-indigo-600/30 transition-all flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Project ZIP (156 KB)</span>
            </a>
          </div>
        </div>

        {/* Main Screen Body Views */}
        <main className="flex-1 w-full p-4 lg:p-6 transition-all duration-200">
          {activeTab === 'dashboard' && (
            <DashboardView
              currentUser={currentUser}
              problems={problems}
              submissions={submissions}
              onSelectProblem={handleSelectProblem}
              onNavigateTab={handleNavigateTab}
              onOpenAuth={() => setShowAuthModal(true)}
            />
          )}

          {activeTab === 'problems' && (
            <ProblemListView
              problems={problems}
              onSelectProblem={handleSelectProblem}
              initialSearchTerm={problemSearchFilter}
            />
          )}

          {activeTab === 'editor' && (
            <ProblemEditorView
              problem={selectedProblem}
              submissions={submissions}
              onRunCode={handleRunCode}
              onSubmitCode={handleSubmitCode}
              isExecuting={isExecuting}
              currentVerdict={currentVerdict}
              lastExecutionResults={lastExecutionResults}
            />
          )}

          {activeTab === 'submissions' && (
            <SubmissionHistoryView
              submissions={submissions}
              problems={problems}
              onSelectProblemToSolve={handleSelectProblem}
            />
          )}

          {activeTab === 'contest' && (
            <ContestLeaderboard
              submissions={submissions}
              problems={problems}
              currentUser={currentUser}
              onNavigateToProblems={() => setActiveTab('problems')}
            />
          )}

          {/* Secondary System Topology / Admin View (For Academic Viva & Monorepo Inspection) */}
          {activeTab === 'admin' && (
            <div className="max-w-6xl mx-auto space-y-6">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight">System Topology & Architecture</h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Inspect the underlying asynchronous AMQP message broker, Celery worker nodes, and Docker cgroup security.
                  </p>
                </div>

                {/* Sub-tabs for Admin view */}
                <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 overflow-x-auto">
                  {[
                    { id: 'topology', label: 'Architecture Topology' },
                    { id: 'workers', label: 'Worker Cluster' },
                    { id: 'metrics', label: 'Prometheus Metrics' },
                    { id: 'security', label: 'Docker Sandboxing' },
                    { id: 'monorepo', label: 'Monorepo Files' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setAdminTab(tab.id as any)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all whitespace-nowrap ${
                        adminTab === tab.id
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'text-slate-400 hover:text-white hover:bg-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Admin Subview Content */}
              {adminTab === 'topology' && <ArchitectureDiagram />}
              {adminTab === 'workers' && (
                <WorkerClusterView
                  workers={workers}
                  queuedCount={queuedCount}
                  onSimulateCrash={handleSimulateCrash}
                  onAddWorker={handleAddWorker}
                />
              )}
              {adminTab === 'metrics' && <ObservabilityDashboard />}
              {adminTab === 'security' && <SecurityAuditPanel />}
              {adminTab === 'monorepo' && <MonorepoViewer />}
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-900 bg-slate-950/80 py-3 text-center text-xs text-slate-500 mt-auto">
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>CodeJudge — Remote Code Execution & Evaluation System</span>
            <span className="font-mono text-slate-600">Phase 0 Initialized • LeetCode UI Active</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
