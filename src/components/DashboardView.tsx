import React, { useState, useRef } from 'react';
import {
  Code2,
  Trophy,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Lock,
  ArrowRight,
  CheckCircle2,
  Clock,
  Zap,
  Flame,
  BookOpen,
  Terminal,
  Cpu,
  BarChart2,
  Filter
} from 'lucide-react';
import { Problem, Submission, AuthUser, Language } from '../types';

interface DashboardViewProps {
  currentUser: AuthUser | null;
  problems: Problem[];
  submissions: Submission[];
  onSelectProblem: (problem: Problem) => void;
  onNavigateTab: (tabId: string, searchFilter?: string) => void;
  onOpenAuth?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  currentUser,
  problems,
  submissions,
  onSelectProblem,
  onNavigateTab,
  onOpenAuth
}) => {
  const carouselRef = useRef<HTMLDivElement>(null);
  const [activeCarouselIndex, setActiveCarouselIndex] = useState(0);

  // Compute User Statistics
  const userSubmissions = currentUser
    ? submissions.filter((s) => s.userId === currentUser.id)
    : submissions;

  const solvedProblemIds = new Set(
    userSubmissions.filter((s) => s.verdict === 'ACCEPTED').map((s) => s.problemId)
  );

  const solvedCount = solvedProblemIds.size;
  const totalProblems = problems.length || 1;
  const overallProgressPct = Math.round((solvedCount / totalProblems) * 100);

  const acceptedSubmissionsCount = userSubmissions.filter((s) => s.verdict === 'ACCEPTED').length;
  const accuracyPct = userSubmissions.length > 0
    ? Math.round((acceptedSubmissionsCount / userSubmissions.length) * 100)
    : 0;

  // Featured Daily Problem (defaults to problem #1 Two Sum or #2)
  const featuredDailyProblem = problems.find((p) => p.id === 1) || problems[0];

  // Topic & Language Progress list
  const topicCategories = [
    {
      id: 'javascript',
      name: 'JavaScript / Node.js',
      icon: Terminal,
      color: 'from-amber-500/20 to-yellow-500/10 border-amber-500/30 text-amber-400',
      barColor: 'bg-amber-400',
      type: 'language',
    },
    {
      id: 'python',
      name: 'Python 3',
      icon: Code2,
      color: 'from-sky-500/20 to-blue-500/10 border-sky-500/30 text-sky-400',
      barColor: 'bg-sky-400',
      type: 'language',
    },
    {
      id: 'cpp',
      name: 'C++ 20',
      icon: Cpu,
      color: 'from-indigo-500/20 to-purple-500/10 border-indigo-500/30 text-indigo-400',
      barColor: 'bg-indigo-400',
      type: 'language',
    },
    {
      id: 'java',
      name: 'Java 17',
      icon: BookOpen,
      color: 'from-orange-500/20 to-red-500/10 border-orange-500/30 text-orange-400',
      barColor: 'bg-orange-400',
      type: 'language',
    },
    {
      id: 'Algorithms',
      name: 'Algorithms & Data Structures',
      icon: Zap,
      color: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/30 text-emerald-400',
      barColor: 'bg-emerald-400',
      type: 'tag',
    },
    {
      id: 'Dynamic Programming',
      name: 'Dynamic Programming',
      icon: BarChart2,
      color: 'from-purple-500/20 to-pink-500/10 border-purple-500/30 text-purple-400',
      barColor: 'bg-purple-400',
      type: 'tag',
    },
  ];

  // Calculate stats for each category
  const topicStats = topicCategories.map((topic) => {
    let relevantProblems: Problem[] = [];
    if (topic.type === 'language') {
      relevantProblems = problems; // All problems support these languages
    } else {
      relevantProblems = problems.filter(
        (p) =>
          p.category?.toLowerCase() === topic.id.toLowerCase() ||
          p.tags.some((t) => t.toLowerCase().includes(topic.id.toLowerCase()))
      );
    }

    let solvedInTopic = 0;
    if (topic.type === 'language') {
      // Distinct problems solved in this language
      const solvedInLang = new Set(
        userSubmissions
          .filter((s) => s.language === (topic.id as Language) && s.verdict === 'ACCEPTED')
          .map((s) => s.problemId)
      );
      solvedInTopic = solvedInLang.size;
    } else {
      solvedInTopic = relevantProblems.filter((p) => solvedProblemIds.has(p.id)).length;
    }

    const totalInTopic = relevantProblems.length || 1;
    const pct = Math.round((solvedInTopic / totalInTopic) * 100);

    return {
      ...topic,
      solvedCount: solvedInTopic,
      totalCount: totalInTopic,
      percentage: Math.min(pct, 100),
    };
  });

  const scrollCarousel = (direction: 'left' | 'right') => {
    if (!carouselRef.current) return;
    const scrollAmount = 340;
    carouselRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
    setActiveCarouselIndex((prev) =>
      direction === 'left' ? Math.max(0, prev - 1) : Math.min(3, prev + 1)
    );
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* 1. Header & Quick Welcome Bar */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950 border border-slate-800 rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-indigo-400" /> HackerRank-Style Dashboard
              </span>
              {currentUser && (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-wider">
                  Logged In as {currentUser.username}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {currentUser ? `Welcome back, ${currentUser.username}!` : 'Welcome to CodeJudge!'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-xl leading-relaxed">
              Practice algorithms, complete daily challenges, and elevate your technical interview readiness with real-time automated execution.
            </p>
          </div>

          {/* User Quick Stats Metrics Grid */}
          <div className="grid grid-cols-3 gap-3 bg-slate-950/80 border border-slate-800/80 p-3.5 rounded-2xl backdrop-blur-sm shrink-0">
            <div className="text-center px-3 py-1">
              <div className="text-[10px] text-slate-500 font-mono uppercase">Solved</div>
              <div className="text-lg font-bold font-mono text-emerald-400 flex items-center justify-center gap-1 mt-0.5">
                <span>{solvedCount}</span>
                <span className="text-xs text-slate-500">/ {totalProblems}</span>
              </div>
            </div>

            <div className="text-center px-3 py-1 border-x border-slate-800/80">
              <div className="text-[10px] text-slate-500 font-mono uppercase">Submissions</div>
              <div className="text-lg font-bold font-mono text-indigo-400 mt-0.5">
                {userSubmissions.length}
              </div>
            </div>

            <div className="text-center px-3 py-1">
              <div className="text-[10px] text-slate-500 font-mono uppercase">Accuracy</div>
              <div className="text-lg font-bold font-mono text-amber-400 mt-0.5">
                {accuracyPct}%
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Featured / Recommended Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              Recommended For You
            </h2>
            <p className="text-xs text-slate-400">Featured challenges, live contests, and skill practice paths.</p>
          </div>

          {/* Carousel Arrows */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => scrollCarousel('left')}
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
              title="Previous"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => scrollCarousel('right')}
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
              title="Next"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Featured Cards Container */}
        <div
          ref={carouselRef}
          className="flex gap-4 overflow-x-auto scrollbar-none pb-2 pt-1 snap-x snap-mandatory"
        >
          {/* Card 1: Daily Challenge (Mint/Emerald style) */}
          <div className="min-w-[290px] sm:min-w-[320px] max-w-[340px] snap-start bg-slate-900 border border-emerald-500/30 hover:border-emerald-500/60 rounded-2xl p-5 flex flex-col justify-between space-y-4 relative overflow-hidden group transition-all shadow-lg hover:shadow-emerald-500/5">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none group-hover:bg-emerald-500/20 transition-all" />

            <div className="space-y-2.5 relative z-10">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 uppercase tracking-wider flex items-center gap-1">
                  <Flame className="w-3 h-3" /> Daily Challenge
                </span>
                <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                  +50 XP
                </span>
              </div>

              <div>
                <h3 className="font-bold text-base text-white group-hover:text-emerald-300 transition-colors">
                  {featuredDailyProblem ? featuredDailyProblem.title : 'Two Sum'}
                </h3>
                <p className="text-xs text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                  {featuredDailyProblem?.description || 'Find two numbers that add up to target.'}
                </p>
              </div>

              <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 pt-1">
                <span className="px-2 py-0.5 bg-slate-950 rounded border border-slate-800 text-emerald-400 font-semibold">
                  {featuredDailyProblem?.difficulty || 'Easy'}
                </span>
                <span>•</span>
                <span>15 mins</span>
                <span>•</span>
                <span>Algorithms</span>
              </div>
            </div>

            <button
              onClick={() => featuredDailyProblem && onSelectProblem(featuredDailyProblem)}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-600/20 flex items-center justify-center gap-1.5 mt-2"
            >
              <span>Solve Now</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Card 2: Weekly Contest */}
          <div className="min-w-[290px] sm:min-w-[320px] max-w-[340px] snap-start bg-slate-900 border border-indigo-500/30 hover:border-indigo-500/60 rounded-2xl p-5 flex flex-col justify-between space-y-4 relative overflow-hidden group transition-all shadow-lg hover:shadow-indigo-500/5">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none group-hover:bg-indigo-500/20 transition-all" />

            <div className="space-y-2.5 relative z-10">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 uppercase tracking-wider flex items-center gap-1">
                  <Trophy className="w-3 h-3 text-indigo-400" /> Live Contest
                </span>
                <span className="text-[10px] font-mono text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                  Rated
                </span>
              </div>

              <div>
                <h3 className="font-bold text-base text-white group-hover:text-indigo-300 transition-colors">
                  Weekly Speed Sprint #42
                </h3>
                <p className="text-xs text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                  4 algorithmic challenges in 90 minutes. Compete globally for leaderboard ranks.
                </p>
              </div>

              <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 pt-1">
                <span className="flex items-center gap-1 text-indigo-400 font-semibold">
                  <Clock className="w-3 h-3" /> Starts in 1h 45m
                </span>
                <span>•</span>
                <span>4 Problems</span>
              </div>
            </div>

            <button
              onClick={() => onNavigateTab('contest')}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-600/20 flex items-center justify-center gap-1.5 mt-2"
            >
              <span>Join Contest Arena</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Card 3: Practice Path (Algorithms) */}
          <div className="min-w-[290px] sm:min-w-[320px] max-w-[340px] snap-start bg-slate-900 border border-amber-500/30 hover:border-amber-500/60 rounded-2xl p-5 flex flex-col justify-between space-y-4 relative overflow-hidden group transition-all shadow-lg hover:shadow-amber-500/5">
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl pointer-events-none group-hover:bg-amber-500/20 transition-all" />

            <div className="space-y-2.5 relative z-10">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 uppercase tracking-wider flex items-center gap-1">
                  <Zap className="w-3 h-3" /> Skill Practice Path
                </span>
                <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">
                  {problems.length} Problems
                </span>
              </div>

              <div>
                <h3 className="font-bold text-base text-white group-hover:text-amber-300 transition-colors">
                  Algorithms Core Masterclass
                </h3>
                <p className="text-xs text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                  Master hash tables, two pointers, sliding window, and DP optimization techniques.
                </p>
              </div>

              <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 pt-1">
                <span className="text-amber-400 font-semibold">{solvedCount} Solved</span>
                <span>•</span>
                <span>All Difficulties</span>
              </div>
            </div>

            <button
              onClick={() => onNavigateTab('problems')}
              className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-amber-600/20 flex items-center justify-center gap-1.5 mt-2"
            >
              <span>Start Practice Path</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Card 4: System Design & Architecture (Locked State - Reference Pattern) */}
          <div className="min-w-[290px] sm:min-w-[320px] max-w-[340px] snap-start bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between space-y-4 relative overflow-hidden opacity-75 grayscale-[20%] hover:grayscale-0 transition-all">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-800 text-slate-400 border border-slate-700 uppercase tracking-wider flex items-center gap-1">
                  <Lock className="w-3 h-3 text-slate-400" /> Locked Module
                </span>
                <span className="text-[10px] font-mono text-slate-500 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                  Coming Soon
                </span>
              </div>

              <div>
                <h3 className="font-bold text-base text-slate-300 flex items-center gap-2">
                  <span>System Design & Architecture</span>
                </h3>
                <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                  Design distributed rate limiters, message queues, and load balancers.
                </p>
              </div>

              <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500 pt-1">
                <span>Requires 10 Solved Problems</span>
              </div>
            </div>

            <button
              disabled
              className="w-full py-2.5 bg-slate-800/80 text-slate-500 rounded-xl text-xs font-bold cursor-not-allowed flex items-center justify-center gap-1.5 border border-slate-700/50 mt-2"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Locked - Prerequisites Required</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Continue Practicing Section */}
      <div className="space-y-4 pt-4">
        <div className="flex items-center justify-between px-1">
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-indigo-400" />
              Continue Practicing
            </h2>
            <p className="text-xs text-slate-400">Track your progress across core languages and algorithmic domains.</p>
          </div>
        </div>

        {/* If user has no solved problems / submissions yet -> Display Empty Encouragement State */}
        {userSubmissions.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-4 shadow-lg">
            <div className="w-12 h-12 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-2xl flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="max-w-md mx-auto space-y-1">
              <h3 className="font-bold text-white text-base">Solve your first problem to unlock progress metrics!</h3>
              <p className="text-xs text-slate-400">
                Your performance, language breakdown, and accuracy metrics will update automatically here as you submit solutions.
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('problems')}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-600/25 inline-flex items-center gap-2"
            >
              <Code2 className="w-4 h-4" />
              <span>Browse Problemset</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {topicStats.map((topic) => {
              const Icon = topic.icon;
              return (
                <div
                  key={topic.id}
                  onClick={() => onNavigateTab('problems', topic.id)}
                  className={`bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-4 cursor-pointer transition-all hover:translate-y-[-2px] hover:shadow-xl group space-y-3`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`p-2.5 rounded-xl bg-gradient-to-br border ${topic.color}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-slate-100 group-hover:text-indigo-300 transition-colors">
                          {topic.name}
                        </h4>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {topic.solvedCount} of {topic.totalCount} Solved
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-bold text-slate-300 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                      {topic.percentage}%
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1">
                    <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                      <div
                        className={`h-full ${topic.barColor} transition-all duration-500`}
                        style={{ width: `${Math.max(topic.percentage, 4)}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
