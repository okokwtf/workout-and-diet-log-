import React, { useRef, useState } from 'react';
import { AppBackupPayload, UserSettings } from '../types';
import { exportAllData, importAllData } from '../db/indexedDb';
import { Download, Upload, X, Smartphone, CheckCircle2 } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  settings: UserSettings;
  onUpdateSettings: (s: UserSettings) => void;
  onDataImported: () => void;
  canInstall: boolean;
  onInstallClick: () => void;
}

export const SettingsModal: React.FC<Props> = ({
  open,
  onClose,
  settings,
  onUpdateSettings,
  onDataImported,
  canInstall,
  onInstallClick
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleExport = async () => {
    const payload = await exportAllData();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `iron-pace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onUpdateSettings({ ...settings, lastBackupAt: Date.now() });
    setStatusMsg('Backup exported successfully.');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as AppBackupPayload;
      await importAllData(parsed);
      onDataImported();
      setStatusMsg('Backup restored! All logs loaded.');
    } catch {
      setStatusMsg('Invalid backup file.');
    }
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-zinc-800 bg-zinc-950 p-5 max-h-[88vh] overflow-y-auto space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-zinc-100">Settings &amp; Backup</h2>
          <button onClick={onClose} className="p-2 rounded-full bg-zinc-900 text-zinc-400 hover:text-zinc-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Install App */}
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium text-emerald-400">
            <Smartphone className="w-4 h-4" /> Install App on Phone / Desktop
          </div>
          {canInstall ? (
            <button
              onClick={onInstallClick}
              className="w-full py-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold"
            >
              Install Iron &amp; Pace Now
            </button>
          ) : (
            <p className="text-xs text-zinc-400 leading-relaxed">
              On Android Chrome: tap <strong className="text-zinc-200">⋮ → Install app</strong>. On iPhone Safari: tap{' '}
              <strong className="text-zinc-200">Share → Add to Home Screen</strong>.
            </p>
          )}
        </div>

        {/* Units & Theme */}
        <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-300">Weight &amp; Distance Units</span>
            <div className="flex rounded-lg bg-zinc-950 p-0.5 border border-zinc-800 text-xs">
              <button
                onClick={() => onUpdateSettings({ ...settings, unitWeight: 'kg', unitDist: 'km' })}
                className={`px-2.5 py-1 rounded-md ${
                  settings.unitWeight === 'kg' ? 'bg-zinc-800 text-zinc-100 font-medium' : 'text-zinc-500'
                }`}
              >
                kg / km
              </button>
              <button
                onClick={() => onUpdateSettings({ ...settings, unitWeight: 'lbs', unitDist: 'mi' })}
                className={`px-2.5 py-1 rounded-md ${
                  settings.unitWeight === 'lbs' ? 'bg-zinc-800 text-zinc-100 font-medium' : 'text-zinc-500'
                }`}
              >
                lbs / mi
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-zinc-800/70">
            <div>
              <label className="block text-[10px] text-zinc-400 mb-1">Calorie Goal</label>
              <input
                type="number"
                value={settings.calorieTarget}
                onChange={(e) => onUpdateSettings({ ...settings, calorieTarget: parseInt(e.target.value, 10) || 2000 })}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-[10px] text-zinc-400 mb-1">Protein (g)</label>
              <input
                type="number"
                value={settings.proteinTarget}
                onChange={(e) => onUpdateSettings({ ...settings, proteinTarget: parseInt(e.target.value, 10) || 150 })}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-[10px] text-zinc-400 mb-1">Daily Steps</label>
              <input
                type="number"
                value={settings.stepTarget}
                onChange={(e) => onUpdateSettings({ ...settings, stepTarget: parseInt(e.target.value, 10) || 10000 })}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-100"
              />
            </div>
          </div>
        </div>

        {/* Backup & Restore */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-3.5 space-y-2.5">
          <p className="text-xs font-medium text-zinc-200">Data Safety &amp; Backup</p>
          <p className="text-[11px] text-zinc-400">
            Your logs live safely in IndexedDB and survive app updates. Export a JSON file anytime to transfer devices.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleExport}
              className="py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-100 flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export JSON
            </button>
            <button
              onClick={() => fileRef.current?.click()}
              className="py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-100 flex items-center justify-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" /> Import JSON
            </button>
          </div>
          <input ref={fileRef} type="file" accept="application/json" onChange={handleImport} className="hidden" />
          {statusMsg && (
            <p className="text-xs text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> {statusMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
