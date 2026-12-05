import React, { useState } from 'react';
import { Search, CheckCircle2, Clock, Circle, ArrowUpRight, Code2, Tag, Filter, Sparkles } from 'lucide-react';
import { Problem, ProblemDifficulty } from '../types';

interface ProblemListViewProps {
  problems: Problem[];
  onSelectProblem: (problem: Problem) => void;
  initialSearchTerm?: string;
}

export const ProblemListView: React.FC<ProblemListViewProps> = ({
  problems,
  onSelectProblem,
  initialSearchTerm = '',
}) => {
  const [searchTerm, setSearchTerm] = useState(initialSearchTerm);
  const [difficultyFilter, setDifficultyFilter] = useState<string>('ALL');

  const filteredProblems = problems.filter((problem) => {
    const matchesSearch =
      problem.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      problem.tags.some((t) => t.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (problem.category && problem.category.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesDifficulty =
      difficultyFilter === 'ALL' || problem.difficulty.toUpperCase() === difficultyFilter.toUpperCase();

    return matchesSearch && matchesDifficulty;
  });

  const getDifficultyBadge = (difficulty: ProblemDifficulty) => {
    switch (difficulty) {
      case 'Easy':
        return (
          <span className="px-2 py-0.5 text-[11px] font-mono font-semibold rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Easy
          </span>
        );
      case 'Medium':
        return (
          <span className="px-2 py-0.5 text-[11px] font-mono font-semibold rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
            Medium
          </span>
        );
      case 'Hard':
        return (
          <span className="px-2 py-0.5 text-[11px] font-mono font-semibold rounded bg-rose-500/10 text-rose-400 border border-rose-500/20">
            Hard
          </span>
        );
    }
  };

  const getStatusIcon = (status?: string) => {
    if (status === 'SOLVED') {
      return <span title="Solved"><CheckCircle2 className="w-4 h-4 text-emerald-400" /></span>;
    } else if (status === 'ATTEMPTED') {
      return <span title="Attempted"><Clock className="w-4 h-4 text-amber-400" /></span>;
    }
    return <span title="Not Started"><Circle className="w-4 h-4 text-slate-700" /></span>;
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Banner & Quick Hero Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-60 h-60 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 uppercase tracking-wider">
                Remote Code Judge Engine
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Problem Set & Practice
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl">
              Solve algorithmic challenges evaluated asynchronously by sandboxed Celery worker containers.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-slate-950 border border-slate-800 px-4 py-2.5 rounded-xl text-center">
              <div className="text-xs text-slate-400">Total Problems</div>
              <div className="text-lg font-bold font-mono text-white">{problems.length}</div>
            </div>
            <div className="bg-slate-950 border border-slate-800 px-4 py-2.5 rounded-xl text-center">
              <div className="text-xs text-slate-400">Solved</div>
              <div className="text-lg font-bold font-mono text-emerald-400">
                {problems.filter((p) => p.status === 'SOLVED').length}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar Row */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/80 p-3 border border-slate-800 rounded-2xl">
        {/* Search Input */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search problem title or tag..."
            className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl pl-9 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-mono"
          />
        </div>

        {/* Difficulty Pill Filter */}
        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <span className="text-xs text-slate-500 font-medium mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Filter:
          </span>
          {['ALL', 'EASY', 'MEDIUM', 'HARD'].map((diff) => (
            <button
              key={diff}
              onClick={() => setDifficultyFilter(diff)}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono font-semibold transition-all ${
                difficultyFilter === diff
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {diff}
            </button>
          ))}
        </div>
      </div>

      {/* Problems Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400 font-mono text-[11px] uppercase border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 w-12 text-center">Status</th>
                <th className="py-3.5 px-4">Title</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Difficulty</th>
                <th className="py-3.5 px-4">Acceptance</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredProblems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500 font-mono text-xs">
                    No problems match your current search/filter.
                  </td>
                </tr>
              ) : (
                filteredProblems.map((problem) => (
                  <tr
                    key={problem.id}
                    onClick={() => onSelectProblem(problem)}
                    className="hover:bg-slate-800/60 cursor-pointer transition-colors group"
                  >
                    <td className="py-4 px-4 text-center">{getStatusIcon(problem.status)}</td>
                    <td className="py-4 px-4 font-medium text-slate-100 group-hover:text-indigo-300 transition-colors">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">{problem.title}</span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        {problem.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-1.5 py-0.2 bg-slate-950 text-slate-400 border border-slate-800 rounded text-[10px] font-mono"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-slate-400 font-mono text-xs">
                      {problem.category || 'General'}
                    </td>
                    <td className="py-4 px-4">{getDifficultyBadge(problem.difficulty)}</td>
                    <td className="py-4 px-4 font-mono text-slate-300">
                      {problem.acceptanceRate}%
                    </td>
                    <td className="py-4 px-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectProblem(problem);
                        }}
                        className="px-3 py-1.5 bg-indigo-600/90 hover:bg-indigo-500 text-white rounded-lg font-semibold text-xs transition-all shadow-sm flex items-center gap-1 ml-auto"
                      >
                        <span>Solve</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
