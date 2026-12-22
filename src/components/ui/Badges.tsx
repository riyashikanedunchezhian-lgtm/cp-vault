import React from 'react';
import type { Platform, Priority, ProblemStatus } from '@/types';
import { PLATFORM_META, PRIORITY_META, STATUS_META } from '@/utils/constants';

export const VaultLogo: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0">
    <rect width="36" height="36" rx="9" fill="#0B0D12" />
    <rect x="0.75" y="0.75" width="34.5" height="34.5" rx="8.25" stroke="url(#vaultGrad)" strokeWidth="1.5" strokeOpacity="0.65" />
    <path d="M13.5 11.5L7.5 18L13.5 24.5" stroke="#8B5CF6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M22.5 11.5L28.5 18L22.5 24.5" stroke="#22D3EE" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M18 14L21.5 18L18 22L14.5 18L18 14Z" fill="url(#vaultGrad)" />
    <defs>
      <linearGradient id="vaultGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
        <stop stopColor="#8B5CF6" />
        <stop offset="1" stopColor="#22D3EE" />
      </linearGradient>
    </defs>
  </svg>
);

export const PlatformBadge: React.FC<{ platform: Platform }> = ({ platform }) => {
  const meta = PLATFORM_META[platform] || PLATFORM_META.other;
  return (
    <span
      className="vault-badge font-mono text-[10px] tracking-wide"
      style={{
        color: meta.color,
        backgroundColor: `${meta.color}1A`,
        borderColor: `${meta.color}33`,
      }}
    >
      {meta.short}
    </span>
  );
};

export const DifficultyBadge: React.FC<{ difficulty: string; rating?: number }> = ({ difficulty, rating }) => {
  let color = '#94A3B8';
  let label = difficulty || 'Unrated';

  if (rating) {
    label = String(rating);
    if (rating < 1200) color = '#94A3B8';
    else if (rating < 1400) color = '#10B981';
    else if (rating < 1600) color = '#22D3EE';
    else if (rating < 1900) color = '#60A5FA';
    else if (rating < 2100) color = '#C084FC';
    else color = '#F59E0B';
  } else {
    const low = label.toLowerCase();
    if (low === 'easy') color = '#10B981';
    else if (low === 'medium') color = '#F59E0B';
    else if (low === 'hard') color = '#F43F5E';
  }

  return (
    <span
      className="vault-badge text-[11px]"
      style={{
        color,
        backgroundColor: `${color}1A`,
        borderColor: `${color}30`,
      }}
    >
      {label}
    </span>
  );
};

export const StatusBadge: React.FC<{ status: ProblemStatus }> = ({ status }) => {
  const meta = STATUS_META[status] || STATUS_META.todo;
  return (
    <span className="vault-badge text-[11px]" style={{ color: meta.color, backgroundColor: meta.bg }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
      {meta.label}
    </span>
  );
};

export const PriorityBadge: React.FC<{ priority: Priority }> = ({ priority }) => {
  const meta = PRIORITY_META[priority] || PRIORITY_META.medium;
  return (
    <span className="vault-badge text-[11px]" style={{ color: meta.color, backgroundColor: meta.bg }}>
      {meta.label}
    </span>
  );
};
