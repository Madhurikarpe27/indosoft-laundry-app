import React, { useRef } from 'react';
import { DatabaseBackup, Download, ScrollText, ShieldCheck, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDateTime } from '../utils/money';

export const BackupSecurityView: React.FC = () => {
  const {
    activeShop,
    shopBackupLogs,
    shopAuditLogs,
    exportShopBackupJson,
    restoreFromBackupJson,
    triggerManualAutoBackupLog,
    language,
    showToast,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mr = language === 'mr';

  if (!activeShop) return null;

  const handleDownloadBackup = () => {
    const json = exportShopBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `indosoft-backup-${activeShop.shop_id}-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(mr ? 'JSON बॅकअप डाउनलोड झाला!' : 'JSON backup downloaded!');
  };

  const handleFileRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const res = restoreFromBackupJson(reader.result);
        if (!res.ok) {
          showToast(res.error || 'Restore failed', 'error');
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#0F1B2D]">
          {mr ? 'बॅकअप व सुरक्षा' : 'Backup & Security'}
        </h1>
        <p className="text-xs text-[#526071] mt-0.5">
          {mr
            ? 'तुमच्या दुकानाचा डेटा सुरक्षित ठेवा आणि सर्व बदलांची ऑडिट नोंद पहा.'
            : 'Protect your shop data with JSON backups and review the full audit trail.'}
        </p>
      </div>

      {/* Backup Controls Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EAF4F5] text-[#0B5D6B] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F1B2D]">
                {mr ? 'ऑटोमॅटिक बॅकअप व रिस्टोअर' : 'Automated Backup & Restore'}
              </h2>
              <p className="text-xs text-[#526071] mt-0.5 tabular-nums">
                {mr ? 'शेवटचा बॅकअप: ' : 'Latest backup: '}
                {shopBackupLogs[0]
                  ? formatDateTime(shopBackupLogs[0].created_at, language)
                  : mr
                    ? 'उपलब्ध नाही'
                    : 'None yet'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={triggerManualAutoBackupLog}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-[#0F1B2D] min-h-[40px] cursor-pointer"
            >
              <DatabaseBackup className="w-4 h-4" />
              <span>{mr ? 'स्नॅपशॉट घ्या' : 'Save Snapshot'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] hover:bg-[#084752] text-white px-4 py-2.5 text-xs font-semibold min-h-[40px] cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{mr ? 'JSON बॅकअप डाउनलोड' : 'Export JSON'}</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-[#0F1B2D] min-h-[40px] cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>{mr ? 'रिस्टोअर करा' : 'Restore JSON'}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileRestore}
              className="hidden"
            />
          </div>
        </div>

        {/* Backup Logs */}
        <div className="mt-5 pt-4 border-t border-slate-100">
          <h3 className="text-xs font-semibold text-[#526071] mb-2">
            {mr ? 'बॅकअप लॉग्स' : 'Backup Logs'}
          </h3>
          <div className="divide-y divide-slate-100 text-xs">
            {shopBackupLogs.slice(0, 6).map((b) => (
              <div key={b.backup_id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 tabular-nums">
                <div>
                  <span className="font-semibold text-[#0F1B2D]">
                    {b.type === 'auto'
                      ? mr
                        ? 'ऑटो बॅकअप'
                        : 'Auto Snapshot'
                      : b.type === 'manual_export'
                        ? mr
                          ? 'JSON डाउनलोड'
                          : 'Manual Export'
                        : mr
                          ? 'रिस्टोअर'
                          : 'Restore'}
                  </span>
                  <span className="text-slate-300 mx-1.5">·</span>
                  <span className="text-[#526071]">{formatDateTime(b.created_at, language)}</span>
                </div>
                <div className="text-[#526071]">
                  {b.record_count} {mr ? 'नोंदी' : 'records'} · {b.size_kb} KB ·{' '}
                  <span className="text-emerald-700 font-semibold">
                    {b.status === 'completed' ? (mr ? 'यशस्वी' : 'Completed') : 'Failed'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Activity / Audit Log Table */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <ScrollText className="w-4 h-4 text-[#0B5D6B]" />
          <h2 className="text-sm font-bold text-[#0F1B2D]">
            {mr ? 'ऑडिट / कृती नोंदवही (Activity Log)' : 'Activity & Audit Log'}
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs min-w-[540px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[#526071] font-semibold">
                <th className="text-left px-4 py-2.5">{mr ? 'वेळ' : 'Time'}</th>
                <th className="text-left px-4 py-2.5">{mr ? 'वापरकर्ता' : 'Actor'}</th>
                <th className="text-left px-4 py-2.5">{mr ? 'तपशील' : 'Details'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shopAuditLogs.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-6 text-center text-[#526071]">
                    {mr ? 'कोणतीही नोंद नाही.' : 'No audit logs yet.'}
                  </td>
                </tr>
              ) : (
                shopAuditLogs.map((log) => (
                  <tr key={log.log_id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-2.5 whitespace-nowrap text-[#526071] tabular-nums">
                      {formatDateTime(log.created_at, language)}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap font-medium text-[#0F1B2D]">
                      {log.actor_name}
                    </td>
                    <td className="px-4 py-2.5 text-[#0F1B2D]">
                      {mr ? log.summary_mr : log.summary_en}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
