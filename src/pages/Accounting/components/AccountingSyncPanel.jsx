import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Building2,
  Download,
  Database,
  Layers,
  Loader2,
  FileSpreadsheet
} from 'lucide-react';
import { formatCurrency, formatDate } from '../../../utils/formatters';
import { accountingApi } from '../../../api/accountingApi';
import { exportToCsv } from '../../../utils/exportCsv';

export default function AccountingSyncPanel({ onSyncCompleted }) {
  const [syncData, setSyncData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [notification, setNotification] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadSyncStatus = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const data = await accountingApi.getSyncStatus();
      setSyncData(data);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load ledger reconciliation status from DB.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSyncStatus();
  }, [loadSyncStatus]);

  const items = syncData?.items || [];
  const unsyncedCount = syncData?.unsyncedCount ?? 0;
  const lastExportAt = syncData?.lastExportAt || null;
  const lastBatchId = syncData?.lastBatchId || null;

  const handleExportBatch = async (targetRawIds = []) => {
    setIsExporting(true);
    setErrorMsg('');
    try {
      const exportRows = items.map((r) => ({
        SourceID: r.sourceId,
        Type: r.sourceType,
        Entity: r.entity,
        Date: r.sourceDate,
        Amount: r.sourceAmount,
        Account: r.qboAccount,
        BatchRef: r.qboId,
        Status: r.matchStatus
      }));

      if (exportRows.length > 0) {
        exportToCsv('PrimeRoute_Accounting_Ledger_Batch', exportRows);
      }

      const res = await accountingApi.exportSyncBatch(targetRawIds);
      if (res?.syncStatus) {
        setSyncData(res.syncStatus);
      } else {
        await loadSyncStatus();
      }
      setNotification(
        `CSV exported & ${res?.updatedCount || 0} ledger entries marked with batch reference ${res?.batchRef || ''} in MySQL.`
      );
      setTimeout(() => setNotification(''), 5000);
      if (onSyncCompleted) onSyncCompleted();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to record accounting export batch in database.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_2px_12px_rgba(7,29,73,0.04)] overflow-hidden space-y-5 p-5">
      {/* 1. Honest Integration Header Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-[#071D49] via-[#0A2660] to-[#075EE8] text-white space-y-2 relative overflow-hidden shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-white shrink-0">
              <Database className="w-6 h-6 text-blue-200" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-extrabold tracking-tight">
                  Accounting Export &amp; Ledger Reconciliation
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-200 border border-amber-400/30">
                  {syncData?.qboConnected ? 'QBO Connected' : 'Manual Ledger Mode (QBO OAuth Not Connected)'}
                </span>
              </div>
              <p className="text-xs text-blue-100 mt-0.5 leading-relaxed">
                External QuickBooks Online OAuth is not configured. All rows below come live from MySQL (Ledger Entries &amp; Expenses). You can export an accounting CSV batch and persist reconciliation batch references directly in the database.
              </p>
            </div>
          </div>

          <button
            onClick={() => handleExportBatch([])}
            disabled={isExporting || isLoading || items.length === 0}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-md shadow-emerald-900/20 transition-all active:scale-95 duration-150 cursor-pointer shrink-0 disabled:opacity-60 self-start md:self-auto"
          >
            {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {isExporting ? 'Exporting Batch...' : 'Export CSV & Mark Batch'}
          </button>
        </div>
      </div>

      {notification && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900 rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800 rounded-xl flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 2. Honest DB Status Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Integration Mode
          </span>
          <p className="font-extrabold text-[#0A1E42] text-sm flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-[#075EE8]" />
            {syncData?.qboConnected ? 'QuickBooks Online' : 'Manual CSV Batch'}
          </p>
          <span className="text-[11px] text-slate-500 block">
            {syncData?.qboConnected ? 'Live API Enabled' : 'No external QBO API connected'}
          </span>
        </div>

        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            DB Ledger Source
          </span>
          <p className="font-bold text-emerald-600 text-sm flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> MySQL Subledger
          </p>
          <span className="text-[11px] text-slate-500 block">
            {items.length} real financial transaction{items.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Last Batch Export
          </span>
          <p className="font-bold text-slate-800 text-sm font-mono">
            {lastExportAt ? formatDate(lastExportAt) : 'Never Exported'}
          </p>
          <span className="text-[11px] text-slate-500 block font-mono truncate">
            {lastBatchId ? `Batch: ${lastBatchId}` : 'Stored in settings table'}
          </span>
        </div>

        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Unexported Queue
          </span>
          <p
            className={`font-extrabold text-sm ${
              unsyncedCount > 0 ? 'text-amber-600' : 'text-emerald-600'
            }`}
          >
            {unsyncedCount === 0
              ? '0 unexported ledger rows'
              : `${unsyncedCount} ledger row${unsyncedCount === 1 ? '' : 's'} pending`}
          </p>
          <span className="text-[11px] text-slate-500 block">Checked via QBO reconciliation reference</span>
        </div>
      </div>

      {/* 3. Real Reconciliation Matrix Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#0A1E42] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#075EE8]" /> Live Ledger Reconciliation Matrix
            </h4>
            <p className="text-[11px] text-slate-500">
              All real charges, payments, escrow deposits, and payables stored in MySQL
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
            {items.length} DB Records
          </span>
        </div>

        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[880px]">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                  <th className="py-2.5 px-3">Source Record (PrimeRoute)</th>
                  <th className="py-2.5 px-3">Entity / Customer</th>
                  <th className="py-2.5 px-3">Source Date</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-3">Account &amp; Reference</th>
                  <th className="py-2.5 px-3 text-center">Export Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {isLoading ? (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-slate-400">
                      Loading live ledger entries from MySQL...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-slate-400">
                      No accounting transactions recorded in database yet.
                    </td>
                  </tr>
                ) : (
                  items.map((row) => (
                    <tr key={row.id} className="hover:bg-blue-50/20">
                      <td className="py-2.5 px-3 font-mono font-bold text-[#075EE8]">
                        {row.sourceId}
                        <span className="block text-[10px] font-sans font-normal text-slate-400">
                          {row.sourceType}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 font-semibold text-[#0A1E42]">
                        {row.entity}
                      </td>

                      <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px]">
                        {row.sourceDate ? formatDate(row.sourceDate) : '—'}
                      </td>

                      <td className="py-2.5 px-3 text-right font-bold text-slate-900 font-mono">
                        {formatCurrency(row.sourceAmount)}
                      </td>

                      <td className="py-2.5 px-3">
                        <span className="font-mono font-bold text-slate-800 block text-[11px]">
                          {row.qboId}
                        </span>
                        <span className="text-[10px] text-slate-500 block truncate max-w-[220px]">
                          {row.qboAccount}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            row.matchStatus === 'Batch Recorded' || row.matchStatus === 'Settled'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {row.matchStatus === 'Batch Recorded' || row.matchStatus === 'Settled' ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <AlertTriangle className="w-3 h-3 text-amber-600" />
                          )}
                          {row.matchStatus}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-right">
                        {row.ledgerBacked && row.matchStatus === 'Not Synced' ? (
                          <button
                            onClick={() => handleExportBatch([row.rawId])}
                            disabled={isExporting}
                            className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-[10px] font-bold shadow-2xs cursor-pointer transition-all inline-flex items-center gap-1 disabled:opacity-50"
                          >
                            <FileSpreadsheet className="w-3 h-3" /> Export Row
                          </button>
                        ) : (
                          <span className="text-[10px] font-mono text-slate-400">
                            {row.qboId}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
