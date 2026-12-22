import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Lock, ShieldCheck, Upload } from 'lucide-react';
import type { Problem } from '@/types';
import { clearAllDatabaseData, runIntegrityCheck } from '@/database/db';
import {
  decryptBackupString,
  downloadTextFile,
  encryptBackupString,
  exportBackupPayload,
  getStorageEstimate,
  importBackupPayload,
  problemsToCsv,
} from '@/storage/backup';
import { toLocalDateKey } from '@/utils/date';

interface DataManagementPageProps {
  problems: Problem[];
  onBackupDone: () => void;
}

export const DataManagementPage: React.FC<DataManagementPageProps> = ({ problems, onBackupDone }) => {
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [integrity, setIntegrity] = useState<{ ok: boolean; issues: string[]; counts: Record<string, number> } | null>(null);
  const [storage, setStorage] = useState<{ usedBytes: number; quotaBytes: number; percentage: number }>({
    usedBytes: 0,
    quotaBytes: 0,
    percentage: 0,
  });

  useEffect(() => {
    getStorageEstimate().then(setStorage);
  }, []);

  const formatBytes = (b: number) => {
    if (b === 0) return '0 KB';
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleExportJson = async () => {
    setErrorMsg('');
    const payload = await exportBackupPayload();
    downloadTextFile(`cp-vault-backup-${toLocalDateKey()}.json`, JSON.stringify(payload, null, 2));
    onBackupDone();
    setStatusMsg('JSON backup downloaded successfully.');
  };

  const handleExportEncrypted = async () => {
    setErrorMsg('');
    if (!passphrase.trim() || passphrase.length < 6) {
      setErrorMsg('Enter a passphrase of at least 6 characters for encrypted export.');
      return;
    }
    const payload = await exportBackupPayload();
    const encrypted = await encryptBackupString(JSON.stringify(payload), passphrase);
    downloadTextFile(`cp-vault-encrypted-${toLocalDateKey()}.json`, encrypted);
    onBackupDone();
    setStatusMsg('Encrypted AES-GCM backup downloaded.');
  };

  const handleExportCsv = () => {
    const csv = problemsToCsv(problems);
    downloadTextFile(`cp-vault-problems-${toLocalDateKey()}.csv`, csv, 'text/csv');
    setStatusMsg('Problems CSV exported.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg('');
    setStatusMsg('');
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      let decoded = text;
      const peek = JSON.parse(text) as { encrypted?: boolean };
      if (peek.encrypted) {
        if (!passphrase.trim()) {
          setErrorMsg('This backup is encrypted. Enter the passphrase above before importing.');
          return;
        }
        decoded = await decryptBackupString(text, passphrase);
      }
      const res = await importBackupPayload(JSON.parse(decoded), { mode: 'merge' });
      if (!res.success) {
        setErrorMsg(`${res.message} ${res.errors?.slice(0, 2).join(' ') || ''}`);
      } else {
        setStatusMsg(res.message);
      }
    } catch (err) {
      setErrorMsg(`Invalid backup file or wrong passphrase: ${String(err)}`);
    } finally {
      e.target.value = '';
    }
  };

  const handleIntegrityCheck = async () => {
    const res = await runIntegrityCheck();
    setIntegrity(res);
  };

  const handleClearAll = async () => {
    if (!window.confirm('Permanently delete ALL CP Vault problems, notes, solutions, revisions, and plans? This cannot be undone unless you have a backup.')) return;
    await clearAllDatabaseData();
    setStatusMsg('All local workspace data cleared.');
    setIntegrity(null);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-vault-text">Data Management & Backups</h1>
        <p className="text-xs text-vault-textMuted">Your data stays strictly in IndexedDB on your device. Export anytime.</p>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
          <CheckCircle2 className="h-4 w-4" /> {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          <AlertTriangle className="h-4 w-4" /> {errorMsg}
        </div>
      )}

      {/* Storage Usage */}
      <div className="vault-card p-5 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-vault-text">Local IndexedDB Storage Usage</span>
          <span className="font-mono text-vault-textMuted">{formatBytes(storage.usedBytes)} used</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-vault-bg">
          <div className="h-full rounded-full bg-vault-accent" style={{ width: `${Math.max(1, storage.percentage)}%` }} />
        </div>
      </div>

      {/* Export & Import */}
      <div className="vault-card space-y-4 p-5">
        <h2 className="text-sm font-semibold text-vault-text">Export & Restore</h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleExportJson} className="vault-btn-primary text-xs">
            <Download className="h-3.5 w-3.5" /> Export Full JSON Backup
          </button>
          <button type="button" onClick={handleExportCsv} className="vault-btn-secondary text-xs">
            <Download className="h-3.5 w-3.5" /> Export Problems CSV
          </button>
          <label className="vault-btn-secondary cursor-pointer text-xs">
            <Upload className="h-3.5 w-3.5" /> Import JSON Backup
            <input type="file" accept=".json,application/json" onChange={handleImportFile} className="hidden" />
          </label>
        </div>

        <div className="border-t border-vault-borderSubtle pt-4">
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-vault-textMuted">
            <Lock className="h-3.5 w-3.5 text-cyan-400" /> Optional Encrypted Backup Passphrase (AES-GCM 256)
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              type="password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="Minimum 6 characters..."
              className="vault-input flex-1 py-1.5 text-xs"
            />
            <button type="button" onClick={handleExportEncrypted} className="vault-btn-secondary py-1.5 text-xs">
              Export Encrypted JSON
            </button>
          </div>
        </div>
      </div>

      {/* Integrity Check */}
      <div className="vault-card space-y-3 p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-vault-text">Database Integrity Check</h2>
            <p className="text-xs text-vault-textDim">Verify no duplicate URLs, broken collection links, or orphan notes exist.</p>
          </div>
          <button type="button" onClick={handleIntegrityCheck} className="vault-btn-secondary text-xs">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Run Check
          </button>
        </div>

        {integrity && (
          <div className="rounded-lg border border-vault-border bg-vault-bg/60 p-3 text-xs space-y-2">
            <div className={integrity.ok ? 'font-semibold text-emerald-400' : 'font-semibold text-amber-400'}>
              {integrity.ok ? '✓ Database healthy — 0 issues found' : `${integrity.issues.length} issue(s) detected`}
            </div>
            <div className="flex flex-wrap gap-3 font-mono text-[11px] text-vault-textDim">
              {Object.entries(integrity.counts).map(([k, v]) => (
                <span key={k}>{k}: {v}</span>
              ))}
            </div>
            {integrity.issues.length > 0 && (
              <ul className="list-disc pl-5 text-amber-300">
                {integrity.issues.map((i, idx) => <li key={idx}>{i}</li>)}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Danger Zone */}
      <div className="vault-card flex items-center justify-between border-rose-500/30 p-5">
        <div>
          <h2 className="text-sm font-semibold text-rose-400">Clear All Local Data</h2>
          <p className="text-xs text-vault-textDim">Removes all problems, notes, solutions, revisions, and history.</p>
        </div>
        <button
          type="button"
          onClick={handleClearAll}
          className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/25"
        >
          Clear All Data
        </button>
      </div>
    </div>
  );
};
