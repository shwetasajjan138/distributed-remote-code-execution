import React, { useState } from 'react';
import { LogIn, UserPlus, Shield, User, Lock, Mail, Key, Sparkles, CheckCircle2, ArrowRight, X } from 'lucide-react';
import { AuthUser } from '../types';

interface AuthPageProps {
  onLogin: (user: AuthUser) => void;
  onCancel?: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onLogin, onCancel }) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'student' | 'admin'>('student');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'login') {
      if (!username.trim() || !password.trim()) {
        setError('Please enter both username/email and password.');
        return;
      }
    } else {
      if (!username.trim() || !email.trim() || !password.trim()) {
        setError('Please fill in all required fields.');
        return;
      }
      if (!email.includes('@')) {
        setError('Please enter a valid email address.');
        return;
      }
    }

    setLoading(true);

    setTimeout(() => {
      setLoading(false);
      const newUser: AuthUser = {
        id: Math.floor(Math.random() * 1000) + 10,
        username: username.trim() || (mode === 'login' ? 'code_student' : 'new_coder'),
        email: email.trim() || `${username.trim() || 'user'}@university.edu`,
        institution: 'University Computer Science',
        role: role,
        token: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.${btoa(JSON.stringify({ username, role }))}.sig`
      };
      onLogin(newUser);
    }, 500);
  };

  const handleQuickDemoLogin = (demoRole: 'student' | 'admin') => {
    setError(null);
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      const demoUser: AuthUser = demoRole === 'student'
        ? {
            id: 101,
            username: 'code_student',
            email: 'student@university.edu',
            institution: 'University Computer Science',
            role: 'student',
            token: 'demo_student_token_101'
          }
        : {
            id: 999,
            username: 'judge_admin',
            email: 'admin@university.edu',
            institution: 'University Computer Science',
            role: 'admin',
            token: 'demo_admin_token_999'
          };
      onLogin(demoUser);
    }, 400);
  };

  return (
    <div className="w-full max-w-md mx-auto bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden text-slate-100">
      {/* Top Header */}
      <div className="bg-slate-950 p-6 border-b border-slate-800/80 relative">
        {onCancel && (
          <button
            onClick={onCancel}
            className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-600 rounded-xl text-white shadow-lg shadow-indigo-600/30">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white tracking-tight">Code Execution Platform</h2>
            <p className="text-xs text-slate-400">Sign in to access execution queues & judge engine</p>
          </div>
        </div>

        {/* Clear Tab Switcher */}
        <div className="grid grid-cols-2 bg-slate-900 p-1 rounded-xl border border-slate-800 mt-5">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(null); }}
            className={`py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-2 transition-all ${
              mode === 'login'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode('signup'); setError(null); }}
            className={`py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-2 transition-all ${
              mode === 'signup'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            Create Account
          </button>
        </div>
      </div>

      {/* Form Content */}
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        {error && (
          <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs p-3 rounded-xl flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            {mode === 'login' ? 'Username or Email' : 'Choose Username'}
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={mode === 'login' ? 'e.g. code_student' : 'e.g. codemaster99'}
              className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl pl-9 pr-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono transition-all"
            />
          </div>
        </div>

        {mode === 'signup' && (
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@university.edu"
                className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl pl-9 pr-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono transition-all"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
          <div className="relative">
            <Key className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl pl-9 pr-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono transition-all"
            />
          </div>
        </div>

        {mode === 'signup' && (
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Role Permission</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole('student')}
                className={`py-2 px-3 text-xs rounded-xl border font-semibold flex items-center justify-center gap-1.5 transition-all ${
                  role === 'student'
                    ? 'bg-indigo-950/80 border-indigo-500 text-indigo-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <User className="w-3.5 h-3.5" /> Student
              </button>
              <button
                type="button"
                onClick={() => setRole('admin')}
                className={`py-2 px-3 text-xs rounded-xl border font-semibold flex items-center justify-center gap-1.5 transition-all ${
                  role === 'admin'
                    ? 'bg-amber-950/80 border-amber-500 text-amber-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Shield className="w-3.5 h-3.5" /> System Admin
              </button>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-xl transition-all shadow-md shadow-indigo-600/30 flex items-center justify-center gap-2 mt-2"
        >
          {loading ? (
            <span className="flex items-center gap-2 font-mono">
              <span className="w-3 h-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
              Authenticating JWT...
            </span>
          ) : (
            <>
              <span>{mode === 'login' ? 'Sign In Now' : 'Complete Registration'}</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>

        {/* Quick Instant Demo Account Presets */}
        <div className="pt-4 border-t border-slate-800 space-y-2">
          <p className="text-[11px] font-mono text-slate-400 text-center flex items-center justify-center gap-1.5 uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Instant Demo Login
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleQuickDemoLogin('student')}
              className="px-3 py-2 bg-slate-800 hover:bg-indigo-950/50 hover:border-indigo-500/50 border border-slate-700/80 rounded-xl text-xs text-slate-200 font-medium transition-all flex items-center justify-center gap-1.5"
            >
              <User className="w-3.5 h-3.5 text-indigo-400" />
              <span>Demo Student</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickDemoLogin('admin')}
              className="px-3 py-2 bg-slate-800 hover:bg-amber-950/50 hover:border-amber-500/50 border border-slate-700/80 rounded-xl text-xs text-amber-300 font-medium transition-all flex items-center justify-center gap-1.5"
            >
              <Shield className="w-3.5 h-3.5 text-amber-400" />
              <span>Demo Admin</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
