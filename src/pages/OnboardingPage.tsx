import React from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Database, RotateCcw, Shield, Sparkles } from 'lucide-react';
import { VaultLogo } from '@/components/ui/Badges';

interface OnboardingPageProps {
  onComplete: () => void;
  onQuickAdd: () => void;
}

const FEATURES = [
  { icon: BookOpen, title: 'Knowledge Vault', desc: 'Capture intuition, brute-force vs optimized approaches, edge cases, and syntax-highlighted solutions.' },
  { icon: RotateCcw, title: 'Spaced Repetition', desc: 'Never forget key tricks with 1, 3, 7, 14, and 30-day timezone-safe recall scheduling.' },
  { icon: Shield, title: '100% Local-First', desc: 'Stored privately in your browser IndexedDB. No accounts, no paid APIs, no tracking.' },
  { icon: Database, title: 'Portable Backups', desc: 'Export JSON, CSV, Markdown notes, or encrypted AES-GCM backups anytime.' },
];

export const OnboardingPage: React.FC<OnboardingPageProps> = ({ onComplete, onQuickAdd }) => (
  <div className="mx-auto flex min-h-[calc(100vh-56px)] max-w-4xl flex-col justify-center px-6 py-12">
    <div className="vault-card overflow-hidden p-8 sm:p-10">
      <div className="flex items-center gap-3">
        <VaultLogo size={42} />
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-vault-accentSoft px-2.5 py-0.5 text-[11px] font-medium text-vault-accent">
            <Sparkles className="h-3 w-3" /> Local-First Developer Workspace
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-vault-text">Welcome to CP Vault</h1>
        </div>
      </div>

      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-vault-textMuted">
        Master Problems. Track Progress. Think Better. CP Vault transforms LeetCode and Codeforces bookmarking into a
        disciplined engineering system for deep recall, structured notes, spaced repetition, and honest analytics.
      </p>

      <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {FEATURES.map((f) => {
          const Icon = f.icon;
          return (
            <div key={f.title} className="rounded-xl border border-vault-border bg-vault-bg/70 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-vault-text">
                <Icon className="h-4 w-4 text-vault-accent" />
                {f.title}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-vault-textMuted">{f.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-7 rounded-xl border border-vault-border bg-vault-bg/50 p-4">
        <div className="text-xs font-semibold text-vault-text">Quick Start Checklist</div>
        <div className="mt-2.5 grid grid-cols-1 gap-2 text-xs text-vault-textMuted sm:grid-cols-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            Visit a LeetCode or Codeforces problem
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            Click “Save to Vault” or use Quick Add
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            Press <span className="kbd">⌘K</span> for instant search
          </div>
        </div>
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-3">
        <button type="button" onClick={onComplete} className="vault-btn-primary">
          Open Workspace <ArrowRight className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            onComplete();
            onQuickAdd();
          }}
          className="vault-btn-secondary"
        >
          Add First Problem
        </button>
      </div>
    </div>
  </div>
);
