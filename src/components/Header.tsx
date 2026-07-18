/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { ShieldCheck, Cpu, Database, Network } from "lucide-react";

interface HeaderProps {
  mode: 'simulator' | 'daraja';
  setMode: (mode: 'simulator' | 'daraja') => void;
  isDarajaConfigured: boolean;
}

export default function Header({ mode, setMode, isDarajaConfigured }: HeaderProps) {
  return (
    <header className="border-b border-[#222222] bg-[#0c0c0c]/90 backdrop-blur-md sticky top-0 z-40 px-6 py-4" id="payswift-header">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
        {/* Brand Logo */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-accent shadow-lg shadow-primary/20">
            <svg
              className="w-5 h-5 text-[#0a0a0a] font-bold"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={3}
                d="M13 10V3L4 14h7v7l9-11h-7z"
              />
            </svg>
            <div className="absolute -inset-0.5 rounded-xl bg-primary opacity-30 blur-sm -z-10 animate-pulse"></div>
          </div>
          <div>
            <span className="font-display text-2xl font-extrabold tracking-tight text-white">
              Pay<span className="text-primary">Swift</span>
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary animate-ping"></span>
              <span className="text-[10px] uppercase tracking-widest font-bold text-slate-500">M-Pesa Gateway</span>
            </div>
          </div>
        </div>

        {/* Integration Mode Selectors & Security Badge */}
        <div className="flex flex-wrap items-center gap-4">
          {/* Environment Mode Switcher */}
          <div className="bg-[#111111] border border-[#222222] p-1 rounded-xl flex items-center gap-1">
            <button
              onClick={() => setMode('simulator')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                mode === 'simulator'
                  ? 'bg-primary text-[#0a0a0a] font-bold shadow-md shadow-primary/15'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Test payment using visual on-screen mobile simulator"
            >
              <Cpu className="w-3.5 h-3.5" />
              On-Screen Simulator
            </button>
            <button
              onClick={() => setMode('daraja')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                mode === 'daraja'
                  ? 'bg-primary text-[#0a0a0a] font-bold shadow-md shadow-primary/15'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Connect to real Safaricom Daraja Sandbox API"
            >
              <Database className="w-3.5 h-3.5" />
              Real Daraja Sandbox
              {isDarajaConfigured ? (
                <span className="inline-block w-2 h-2 rounded-full bg-[#0a0a0a] border border-emerald-400" />
              ) : (
                <span className="inline-block w-2 h-2 rounded-full bg-[#0a0a0a] border border-amber-400" />
              )}
            </button>
          </div>

          {/* Secure Payment Indicator */}
          <div className="flex items-center gap-2 bg-emerald-950/20 border border-emerald-900/40 text-emerald-400 px-3.5 py-1.5 rounded-xl text-xs font-semibold">
            <ShieldCheck className="w-4 h-4" />
            <span className="hidden xs:inline">Bank-Level Security</span>
            <span className="text-[10px] bg-emerald-500/10 text-emerald-300 px-1.5 py-0.5 rounded uppercase tracking-wider font-bold">Secure</span>
          </div>
        </div>
      </div>
    </header>
  );
}
