import React, { useState, useEffect } from 'react';
import { Trophy, Clock, Zap, CheckCircle2, XCircle, Award, Sparkles, Filter, Code2, AlertCircle } from 'lucide-react';
import { Submission, Problem, AuthUser } from '../types';

interface ContestLeaderboardProps {
  submissions?: Submission[];
  problems?: Problem[];
  currentUser?: AuthUser | null;
  onNavigateToProblems?: () => void;
}

interface DynamicContestant {
  rank: number;
  userId: number;
  username: string;
  institution: string;
  problemsSolved: number;
  totalPenaltyMs: number;
  problemStatuses: {
    [problemKey: string]: {
      status: 'AC' | 'WA' | 'TLE' | 'PENDING' | 'NOT_ATTEMPTED';
      attempts: number;
      timeMinutes: number;
    };
  };
}

export const ContestLeaderboard: React.FC<ContestLeaderboardProps> = ({
  submissions = [],
  problems = [],
  currentUser = null,
  onNavigateToProblems,
}) => {
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number>(7140); // 1h 59m
  const [isContestActive, setIsContestActive] = useState<boolean>(true);
  const [isFrozen, setIsFrozen] = useState<boolean>(false);
  const [filterInstitution, setFilterInstitution] = useState<string>('all');

  useEffect(() => {
    if (!isContestActive) return;
    const timer = setInterval(() => {
      setTimeLeftSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isContestActive]);

  const formatCountdown = (totalSecs: number) => {
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Build dynamic contestants list from real submissions
  const userMap = new Map<number, { username: string; institution: string }>();

  // Include logged in user by default if logged in
  if (currentUser) {
    userMap.set(currentUser.id, {
      username: currentUser.username,
      institution: 'University Computer Science',
    });
  }

  // Find all distinct users from submissions
  submissions.forEach((sub) => {
    if (!userMap.has(sub.userId)) {
      userMap.set(sub.userId, {
        username: sub.userId === currentUser?.id ? currentUser.username : `User #${sub.userId}`,
        institution: 'University Computer Science',
      });
    }
  });

  const dynamicContestants: DynamicContestant[] = [];

  // Evaluate problem statuses per user
  const contestProblems = problems.slice(0, 4); // First 4 problems as P1, P2, P3, P4

  userMap.forEach((userInfo, uid) => {
    const userSubs = submissions.filter((s) => s.userId === uid);
    if (userSubs.length === 0) return; // Only show users who have submitted

    let solvedCount = 0;
    let totalPenalty = 0;
    const pStatuses: DynamicContestant['problemStatuses'] = {};

    contestProblems.forEach((prob, idx) => {
      const pKey = `P${idx + 1}`;
      const probSubs = userSubs
        .filter((s) => s.problemId === prob.id)
        .sort((a, b) => a.id - b.id);

      if (probSubs.length === 0) {
        pStatuses[pKey] = { status: 'NOT_ATTEMPTED', attempts: 0, timeMinutes: 0 };
        return;
      }

      const acIndex = probSubs.findIndex((s) => s.verdict === 'ACCEPTED');
      if (acIndex !== -1) {
        solvedCount++;
        const attempts = acIndex + 1;
        const timeMins = Math.max(1, Math.floor((probSubs[acIndex].totalRuntimeMs || 25) / 10));
        const penalty = timeMins + (attempts - 1) * 20;
        totalPenalty += penalty;

        pStatuses[pKey] = {
          status: 'AC',
          attempts,
          timeMinutes: timeMins,
        };
      } else {
        pStatuses[pKey] = {
          status: 'WA',
          attempts: probSubs.length,
          timeMinutes: 0,
        };
      }
    });

    dynamicContestants.push({
      rank: 0, // Assigned after sorting
      userId: uid,
      username: userInfo.username,
      institution: userInfo.institution,
      problemsSolved: solvedCount,
      totalPenaltyMs: totalPenalty,
      problemStatuses: pStatuses,
    });
  });

  // Sort by solved count desc, then total penalty asc
  dynamicContestants.sort((a, b) => {
    if (b.problemsSolved !== a.problemsSolved) {
      return b.problemsSolved - a.problemsSolved;
    }
    return a.totalPenaltyMs - b.totalPenaltyMs;
  });

  // Assign ranks
  dynamicContestants.forEach((c, idx) => {
    c.rank = idx + 1;
  });

  const filteredContestants = dynamicContestants.filter((c) =>
    filterInstitution === 'all' ? true : c.institution === filterInstitution
  );

  return (
    <div className="space-y-6">
      {/* Contest Status Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950/60 to-slate-900 border border-indigo-500/30 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400 shadow-lg shadow-amber-500/10">
              <Trophy className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Live Contest Scoreboard & Leaderboard
                <span className="text-xs bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2.5 py-0.5 rounded-full font-mono font-bold">
                  ICPC Rules Active
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Real-time user rankings calculated dynamically based on problem acceptance and passing test cases.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-slate-950 border border-slate-800 px-4 py-2 rounded-xl text-right font-mono">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Contest Clock Remaining</span>
              <span className="text-lg font-bold text-amber-300 tracking-wider flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-400" />
                {formatCountdown(timeLeftSeconds)}
              </span>
            </div>

            <button
              onClick={() => setIsContestActive((prev) => !prev)}
              className={`px-4 py-2 rounded-xl font-bold text-xs transition-all font-mono shadow-md ${
                isContestActive
                  ? 'bg-rose-600/20 text-rose-300 border border-rose-500/40 hover:bg-rose-600/30'
                  : 'bg-emerald-600 text-white hover:bg-emerald-500'
              }`}
            >
              {isContestActive ? 'Pause Contest' : 'Resume Contest'}
            </button>
          </div>
        </div>

        {/* Contest Info Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono">
          <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-1">
            <span className="text-slate-400 text-[10px] uppercase font-bold">Scoring Rule</span>
            <div className="text-indigo-300 font-bold">ICPC Time + Penalty</div>
            <p className="text-[10px] text-slate-500 font-sans">+20 mins per rejected submission prior to AC</p>
          </div>

          <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-1">
            <span className="text-slate-400 text-[10px] uppercase font-bold">Passing Criteria</span>
            <div className="text-amber-300 font-bold">100% Testcases Accepted</div>
            <p className="text-[10px] text-slate-500 font-sans">Must pass all test cases to score AC</p>
          </div>

          <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-1">
            <span className="text-slate-400 text-[10px] uppercase font-bold">Scoreboard Status</span>
            <div className="text-emerald-400 font-bold">{isFrozen ? 'FROZEN' : 'LIVE UPDATES'}</div>
            <p className="text-[10px] text-slate-500 font-sans">Updates instantly on solution submit</p>
          </div>

          <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-1">
            <span className="text-slate-400 text-[10px] uppercase font-bold">Active Submissions</span>
            <div className="text-slate-200 font-bold">{submissions.length} total attempts</div>
            <p className="text-[10px] text-slate-500 font-sans">{submissions.filter(s => s.verdict === 'ACCEPTED').length} accepted solutions</p>
          </div>
        </div>
      </div>

      {/* Leaderboard Table / Empty State */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-bold text-white">Official Standings Scoreboard</h3>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400">Filter Institution:</span>
            <select
              value={filterInstitution}
              onChange={(e) => setFilterInstitution(e.target.value)}
              className="bg-slate-800 border border-slate-700 text-slate-200 rounded px-2.5 py-1 text-xs focus:outline-none"
            >
              <option value="all">All Institutions</option>
              <option value="University Computer Science">University Computer Science</option>
            </select>
          </div>
        </div>

        {filteredContestants.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-4">
            <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-2xl flex items-center justify-center mx-auto">
              <Trophy className="w-6 h-6" />
            </div>
            <div className="max-w-md mx-auto space-y-1">
              <h4 className="font-bold text-white text-base">No Rank Data Available Yet</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                The leaderboard starts empty. Solve problems and pass all test cases to rank on the live leaderboard!
              </p>
            </div>
            {onNavigateToProblems && (
              <button
                onClick={onNavigateToProblems}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-600/25 inline-flex items-center gap-2"
              >
                <Code2 className="w-4 h-4" />
                <span>Go to Problems & Submit Solution</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 bg-slate-950/60 uppercase text-[11px]">
                  <th className="py-3 px-4 font-semibold w-16">Rank</th>
                  <th className="py-3 px-4 font-semibold">Contestant</th>
                  <th className="py-3 px-4 font-semibold text-center w-24">Solved</th>
                  <th className="py-3 px-4 font-semibold text-center w-28">Penalty (m)</th>
                  {contestProblems.map((prob, idx) => (
                    <th key={prob.id} className="py-3 px-4 font-semibold text-center">
                      P{idx + 1} ({prob.title.slice(0, 12)})
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {filteredContestants.map((c) => (
                  <tr key={c.userId} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-4 font-bold">
                      {c.rank === 1 ? (
                        <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded font-extrabold flex items-center justify-center gap-1 w-8">
                          🥇 1
                        </span>
                      ) : c.rank === 2 ? (
                        <span className="px-2 py-0.5 bg-slate-700 text-slate-200 border border-slate-600 rounded font-bold flex items-center justify-center gap-1 w-8">
                          🥈 2
                        </span>
                      ) : c.rank === 3 ? (
                        <span className="px-2 py-0.5 bg-amber-800/30 text-amber-400 border border-amber-700/40 rounded font-bold flex items-center justify-center gap-1 w-8">
                          🥉 3
                        </span>
                      ) : (
                        <span className="text-slate-400 px-2">{c.rank}</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-white flex items-center gap-1.5">
                        {c.username}
                        {c.rank === 1 && <Sparkles className="w-3.5 h-3.5 text-amber-400 inline" />}
                      </div>
                      <div className="text-[10px] text-slate-400 font-sans">{c.institution}</div>
                    </td>

                    <td className="py-3.5 px-4 text-center font-bold text-emerald-400 text-sm">
                      {c.problemsSolved}
                    </td>

                    <td className="py-3.5 px-4 text-center font-bold text-indigo-300">
                      {c.totalPenaltyMs}
                    </td>

                    {contestProblems.map((prob, idx) => {
                      const pKey = `P${idx + 1}`;
                      const st = c.problemStatuses[pKey];
                      if (!st || st.status === 'NOT_ATTEMPTED') {
                        return (
                          <td key={pKey} className="py-3.5 px-4 text-center text-slate-600 font-mono">
                            -
                          </td>
                        );
                      }
                      if (st.status === 'AC') {
                        return (
                          <td key={pKey} className="py-3.5 px-4 text-center">
                            <div className="inline-block px-2.5 py-1 bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 rounded text-center">
                              <div className="font-bold flex items-center justify-center gap-1">
                                <CheckCircle2 className="w-3 h-3 text-emerald-400" /> +{st.attempts}
                              </div>
                              <div className="text-[9px] text-emerald-400/80">{st.timeMinutes}m</div>
                            </div>
                          </td>
                        );
                      }
                      return (
                        <td key={pKey} className="py-3.5 px-4 text-center">
                          <div className="inline-block px-2.5 py-1 bg-rose-950/70 border border-rose-500/40 text-rose-300 rounded text-center">
                            <div className="font-bold flex items-center justify-center gap-1">
                              <XCircle className="w-3 h-3 text-rose-400" /> -{st.attempts}
                            </div>
                            <div className="text-[9px] text-rose-400/80">WA</div>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

