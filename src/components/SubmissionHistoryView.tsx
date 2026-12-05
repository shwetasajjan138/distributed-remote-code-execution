import React, { useState } from 'react';
import { History, CheckCircle2, XCircle, Clock, AlertTriangle, Code2, Eye, FileText, ChevronRight } from 'lucide-react';
import { Submission, Problem, Verdict } from '../types';

interface SubmissionHistoryViewProps {
  submissions: Submission[];
  problems: Problem[];
  onSelectProblemToSolve: (problem: Problem) => void;
}

export const SubmissionHistoryView: React.FC<SubmissionHistoryViewProps> = ({
  submissions,
  problems,
  onSelectProblemToSolve,
}) => {
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);

  const getProblemTitle = (problemId: number) => {
    const p = problems.find((p) => p.id === problemId);
    return p ? p.title : `Problem #${problemId}`;
  };

  const getVerdictBadge = (verdict: Verdict) => {
    switch (verdict) {
      case 'ACCEPTED':
        return (
          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono text-xs font-semibold flex items-center gap-1.5 w-fit">
            <CheckCircle2 className="w-3.5 h-3.5" /> Accepted
          </span>
        );
      case 'WRONG_ANSWER':
        return (
          <span className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20 font-mono text-xs font-semibold flex items-center gap-1.5 w-fit">
            <XCircle className="w-3.5 h-3.5" /> Wrong Answer
          </span>
        );
      case 'TIME_LIMIT_EXCEEDED':
        return (
          <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono text-xs font-semibold flex items-center gap-1.5 w-fit">
            <Clock className="w-3.5 h-3.5" /> TLE
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 border border-slate-700 font-mono text-xs font-semibold flex items-center gap-1.5 w-fit">
            <AlertTriangle className="w-3.5 h-3.5 text-orange-400" /> {verdict}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <History className="w-5 h-5 text-indigo-400" />
            Submission Records
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-time history of code evaluations executed by remote worker containers.
          </p>
        </div>

        <div className="bg-slate-950 border border-slate-800 px-4 py-2.5 rounded-xl font-mono text-center">
          <div className="text-xs text-slate-400">Submissions Logged</div>
          <div className="text-lg font-bold text-indigo-400">{submissions.length}</div>
        </div>
      </div>

      {/* Submissions Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400 font-mono text-[11px] uppercase border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Submission ID</th>
                <th className="py-3.5 px-4">Problem</th>
                <th className="py-3.5 px-4">Verdict</th>
                <th className="py-3.5 px-4">Language</th>
                <th className="py-3.5 px-4">Runtime / Memory</th>
                <th className="py-3.5 px-4">Submitted At</th>
                <th className="py-3.5 px-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {submissions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 font-mono text-xs">
                    No submission history recorded yet. Solve a problem to view execution details.
                  </td>
                </tr>
              ) : (
                submissions.map((sub) => {
                  const targetProblem = problems.find((p) => p.id === sub.problemId);
                  return (
                    <tr
                      key={sub.id}
                      onClick={() => setSelectedSubmission(sub)}
                      className="hover:bg-slate-800/60 cursor-pointer transition-colors group"
                    >
                      <td className="py-4 px-4 font-mono font-semibold text-indigo-400">
                        #{sub.id}
                      </td>
                      <td className="py-4 px-4 font-medium text-slate-100 group-hover:text-indigo-300">
                        {getProblemTitle(sub.problemId)}
                      </td>
                      <td className="py-4 px-4">{getVerdictBadge(sub.verdict)}</td>
                      <td className="py-4 px-4 font-mono uppercase text-slate-400">
                        {sub.language}
                      </td>
                      <td className="py-4 px-4 font-mono text-slate-300">
                        {sub.totalRuntimeMs || 12} ms / {sub.maxMemoryKb || 1420} KB
                      </td>
                      <td className="py-4 px-4 text-slate-400 font-mono">{sub.createdAt}</td>
                      <td className="py-4 px-4 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedSubmission(sub);
                          }}
                          className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Submission Detail Inspection Modal */}
      {selectedSubmission && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-2xl overflow-hidden shadow-2xl space-y-4">
            <div className="bg-slate-950 p-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                  Submission #{selectedSubmission.id} Details
                </h3>
                <p className="text-xs text-slate-400">
                  {getProblemTitle(selectedSubmission.problemId)}
                </p>
              </div>
              <button
                onClick={() => setSelectedSubmission(null)}
                className="text-slate-400 hover:text-white font-mono bg-slate-800 px-2 py-1 rounded-lg text-xs"
              >
                Close ✕
              </button>
            </div>

            <div className="p-4 space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div className="text-[10px] text-slate-500">Verdict</div>
                  <div className="mt-1">{getVerdictBadge(selectedSubmission.verdict)}</div>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div className="text-[10px] text-slate-500">Language</div>
                  <div className="mt-1 font-mono font-bold text-indigo-400 uppercase">
                    {selectedSubmission.language}
                  </div>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div className="text-[10px] text-slate-500">Runtime / Memory</div>
                  <div className="mt-1 font-mono font-bold text-slate-200">
                    {selectedSubmission.totalRuntimeMs || 12}ms / {selectedSubmission.maxMemoryKb || 1420}KB
                  </div>
                </div>
              </div>

              {/* Source Code Box */}
              <div className="space-y-1.5">
                <div className="font-semibold text-slate-300 font-mono">Submitted Source Code:</div>
                <pre className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs font-mono text-emerald-400 overflow-x-auto max-h-60 leading-relaxed">
                  {selectedSubmission.sourceCode}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
