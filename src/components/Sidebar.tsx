import React, { useState } from 'react';
import {
  Code2,
  Terminal,
  Trophy,
  History,
  Layers,
  LogIn,
  LogOut,
  ShieldCheck,
  ChevronRight,
  Play,
  Menu,
  X,
  Cpu,
  Sparkles,
  Activity,
  LayoutDashboard,
  Download
} from 'lucide-react';
import { AuthUser } from '../types';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentUser: AuthUser | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  activeProblemTitle?: string;
  onRunQuickCode?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  currentUser,
  onOpenAuth,
  onLogout,
  activeProblemTitle,
  onRunQuickCode,
}) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      description: 'Overview & Recommendations',
    },
    {
      id: 'problems',
      label: 'Problems',
      icon: Code2,
      description: 'Algorithm Problemset',
      badge: '8'
    },
    {
      id: 'editor',
      label: 'Code Editor',
      icon: Terminal,
      description: 'Monaco IDE Sandbox',
    },
    {
      id: 'submissions',
      label: 'Submissions',
      icon: History,
      description: 'Evaluation Log',
    },
    {
      id: 'contest',
      label: 'Contest & Ranks',
      icon: Trophy,
      description: 'Global Leaderboard',
    },
    {
      id: 'admin',
      label: 'System Topology',
      icon: Layers,
      description: 'Architecture & Workers',
      isSpecial: true,
      badge: 'Admin'
    },
  ];

  const handleTabClick = (id: string) => {
    setActiveTab(id);
    setIsMobileOpen(false);
  };

  const SidebarContent = () => (
    <div className="h-full flex flex-col justify-between p-4 bg-slate-900 border-r border-slate-800 text-slate-200">
      {/* Top Branding & Main Menu List */}
      <div className="space-y-6">
        {/* Brand Header */}
        <div className="flex items-center justify-between px-2 pt-1 pb-2 border-b border-slate-800/80">
          <button
            onClick={() => handleTabClick('dashboard')}
            className="flex items-center space-x-3 text-left focus:outline-none group"
          >
            <div className="p-2 bg-indigo-600 rounded-xl text-white shadow-lg shadow-indigo-600/30 group-hover:bg-indigo-500 transition-all">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-sm tracking-tight text-white flex items-center gap-1.5">
                CodeJudge
                <span className="text-[10px] font-mono px-1.5 py-0.2 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded font-semibold">
                  v2.0
                </span>
              </div>
              <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Async Worker Engine</span>
              </div>
            </div>
          </button>

          {/* Mobile close button */}
          <button
            onClick={() => setIsMobileOpen(false)}
            className="md:hidden p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Category Label */}
        <div className="px-2">
          <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
            Navigation Menu
          </span>
        </div>

        {/* Column-wise Main Nav Links */}
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleTabClick(item.id)}
                className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between transition-all group ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20 border border-indigo-500/40'
                    : item.isSpecial
                    ? 'text-indigo-300 hover:bg-indigo-950/40 hover:text-indigo-200 border border-indigo-500/10'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70 border border-transparent'
                }`}
              >
                <div className="flex items-center space-x-3 text-left">
                  <div
                    className={`p-1.5 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-indigo-500/30 text-white'
                        : item.isSpecial
                        ? 'bg-indigo-500/10 text-indigo-400 group-hover:bg-indigo-500/20'
                        : 'bg-slate-800 text-slate-400 group-hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-semibold">{item.label}</div>
                    <div
                      className={`text-[10px] font-normal leading-tight ${
                        isActive ? 'text-indigo-200' : 'text-slate-500'
                      }`}
                    >
                      {item.description}
                    </div>
                  </div>
                </div>

                {item.badge && (
                  <span
                    className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-md ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : item.isSpecial
                        ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Active Problem Widget (If editing code) */}
        {activeTab === 'editor' && activeProblemTitle && (
          <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono uppercase">
              <span className="flex items-center gap-1 font-semibold text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> Active Code Session
              </span>
            </div>
            <div className="text-xs font-semibold text-slate-200 truncate">
              {activeProblemTitle}
            </div>
            {onRunQuickCode && (
              <button
                onClick={onRunQuickCode}
                className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-all"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>Run Code Sandbox</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bottom User Profile / Auth Area */}
      <div className="pt-4 border-t border-slate-800/80 space-y-3">
        {currentUser ? (
          <div className="space-y-2">
            <div className="p-2.5 bg-slate-950/90 border border-slate-800 rounded-xl flex items-center justify-between">
              <div className="flex items-center space-x-2.5 overflow-hidden">
                <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white font-bold font-mono text-xs flex items-center justify-center uppercase shadow-sm shrink-0">
                  {currentUser.username.charAt(0)}
                </div>
                <div className="truncate">
                  <div className="text-xs font-bold text-white truncate">{currentUser.username}</div>
                  <div className="text-[10px] text-indigo-300 font-medium truncate">
                    {currentUser.institution || 'University Computer Science'}
                  </div>
                  <div className="text-[9px] text-slate-500 font-mono truncate">{currentUser.email}</div>
                </div>
              </div>

              <span className="text-[9px] uppercase font-mono font-bold px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded">
                {currentUser.role}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleTabClick('submissions')}
                className="py-1.5 px-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-medium flex items-center justify-center gap-1 transition-colors"
              >
                <History className="w-3 h-3 text-indigo-400" />
                <span>My Logs</span>
              </button>
              <button
                onClick={onLogout}
                className="py-1.5 px-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-lg text-[11px] font-medium flex items-center justify-center gap-1 transition-colors border border-rose-500/20"
              >
                <LogOut className="w-3 h-3" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={onOpenAuth}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/25 transition-all flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In / Register</span>
          </button>
        )}

        <a
          href="/distributed-remote-code-execution-system.zip"
          download="distributed-remote-code-execution-system.zip"
          className="w-full py-2 px-3 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 rounded-xl text-xs font-mono font-semibold flex items-center justify-center gap-2 transition-all shadow-sm"
        >
          <Download className="w-4 h-4 text-indigo-400" />
          <span>Download Project ZIP</span>
        </a>

        <div className="text-[10px] text-center font-mono text-slate-600 pt-1">
          CodeJudge Engine v2.0 • Online
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Header Bar with Drawer Toggle */}
      <div className="md:hidden bg-slate-900 border-b border-slate-800 px-4 h-14 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => setIsMobileOpen(true)}
            className="p-2 text-slate-300 hover:text-white bg-slate-800 rounded-lg border border-slate-700"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center space-x-2">
            <Code2 className="w-5 h-5 text-indigo-400" />
            <span className="font-bold text-sm text-white tracking-tight">CodeJudge</span>
          </div>
        </div>

        {activeTab === 'editor' && onRunQuickCode && (
          <button
            onClick={onRunQuickCode}
            className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>Run</span>
          </button>
        )}
      </div>

      {/* Desktop Fixed Left Column Sidebar */}
      <aside className="hidden md:block w-64 h-screen sticky top-0 shrink-0 z-30">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            onClick={() => setIsMobileOpen(false)}
          />
          <div className="relative w-72 max-w-full h-full z-10">
            <SidebarContent />
          </div>
        </div>
      )}
    </>
  );
};
