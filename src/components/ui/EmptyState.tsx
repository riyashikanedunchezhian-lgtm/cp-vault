import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
}) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-vault-border bg-vault-card/50 px-6 py-12 text-center">
    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-vault-border bg-vault-bg text-vault-accent">
      <Icon className="h-5 w-5" />
    </div>
    <h3 className="text-sm font-semibold text-vault-text">{title}</h3>
    <p className="mt-1 max-w-sm text-xs leading-relaxed text-vault-textMuted">{description}</p>
    {(actionLabel || secondaryLabel) && (
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {actionLabel && onAction && (
          <button type="button" onClick={onAction} className="vault-btn-primary text-xs">
            {actionLabel}
          </button>
        )}
        {secondaryLabel && onSecondary && (
          <button type="button" onClick={onSecondary} className="vault-btn-secondary text-xs">
            {secondaryLabel}
          </button>
        )}
      </div>
    )}
  </div>
);
