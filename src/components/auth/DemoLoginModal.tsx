'use client';

import React, { useState } from 'react';
import { AuthUser } from '@/lib/auth';
import { Lock } from 'lucide-react';

interface Props {
  onSuccess: (user: AuthUser, options?: { isNewSignup?: boolean }) => void;
}

export const DemoLoginModal: React.FC<Props> = ({ onSuccess }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('admin@printavenue.com');
  const [password, setPassword] = useState('Admin@2027');
  const [signupRole, setSignupRole] = useState<'customer' | 'gig_worker'>('customer');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const demoAccounts = [
    {
      name: 'Admin',
      email: 'admin@printavenue.com',
      password: 'Admin@2027',
      role: 'Store Admin',
      badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    },
    {
      name: 'Production Staff',
      email: 'staff@printavenue.com',
      password: 'Staff@2027',
      role: 'Print & Ship',
      badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    },
    {
      name: 'Customer Demo',
      email: 'user@printavenue.com',
      password: 'User@2027',
      role: 'Client Studio',
      badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    },
    {
      name: 'Gig Designer Demo',
      email: 'gig@printavenue.com',
      password: 'Gig@2027',
      role: 'Gig Worker',
      badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    },
  ];

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'signup') {
        const res = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password, role: signupRole }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Signup failed');
        onSuccess(data.user, { isNewSignup: signupRole === 'customer' });
      } else {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Authentication failed');
        onSuccess(data.user, { isNewSignup: false });
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  const selectDemoAccount = (acc: (typeof demoAccounts)[0]) => {
    setMode('signin');
    setEmail(acc.email);
    setPassword(acc.password);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl text-slate-100 my-4">
        <div className="text-center mb-5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-rose-600 to-amber-500 flex items-center justify-center text-white mx-auto mb-3 shadow-lg">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-extrabold tracking-tight text-white">
            {mode === 'signin' ? 'Sign In to PrintAvenue' : 'Create PrintAvenue Account'}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {mode === 'signin'
              ? 'Choose a demo profile or enter database credentials'
              : 'Sign up as a Customer to build personalized Visiting Cards or join as a Gig Designer'}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800 mb-5 text-xs">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError('');
            }}
            className={`py-2 rounded-lg font-bold transition ${
              mode === 'signin' ? 'bg-rose-600 text-white' : 'text-slate-400'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setEmail('');
              setPassword('');
              setError('');
            }}
            className={`py-2 rounded-lg font-bold transition ${
              mode === 'signup' ? 'bg-rose-600 text-white' : 'text-slate-400'
            }`}
          >
            Sign Up (New)
          </button>
        </div>

        {/* 1-Click Demo Profiles */}
        {mode === 'signin' && (
          <div className="space-y-1.5 mb-5">
            <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              Quick 1-Click Demo Accounts:
            </label>
            <div className="grid grid-cols-2 gap-2">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => selectDemoAccount(acc)}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    email === acc.email
                      ? 'bg-slate-800 border-rose-500 ring-1 ring-rose-500'
                      : 'bg-slate-950/60 border-slate-800 hover:bg-slate-800/80'
                  }`}
                >
                  <span className="font-bold text-xs text-white block truncate">
                    {acc.name}
                  </span>
                  <span className={`inline-block mt-1 text-[9px] font-bold px-1.5 py-0.2 rounded border ${acc.badgeClass}`}>
                    {acc.role}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 mb-4 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-300 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'signup' && (
            <>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setSignupRole('customer')}
                  className={`py-2 px-3 rounded-xl border font-bold ${
                    signupRole === 'customer'
                      ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  Customer
                </button>
                <button
                  type="button"
                  onClick={() => setSignupRole('gig_worker')}
                  className={`py-2 px-3 rounded-xl border font-bold ${
                    signupRole === 'gig_worker'
                      ? 'bg-sky-600/20 border-sky-500 text-sky-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  Gig Designer
                </button>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your Name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-rose-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-rose-500 font-mono"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-rose-600/30 transition disabled:opacity-50"
          >
            {loading
              ? 'Please wait...'
              : mode === 'signup'
              ? signupRole === 'customer'
                ? 'Continue to Card Setup →'
                : 'Register as Gig Designer →'
              : 'Enter Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
};
