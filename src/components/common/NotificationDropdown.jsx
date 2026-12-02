import React from 'react';
import { Bell, Clock, AlertTriangle, ShieldAlert, CheckCircle2, Wrench, Receipt, FolderArchive, Users } from 'lucide-react';

const EVENT_ICON_MAP = {
  overdue_payments: Users,
  contract_ending: Clock,
  document_expiry: FolderArchive,
  oil_change_due: Wrench,
  unpaid_tolls_tickets: Receipt,
  unresolved_accidents: ShieldAlert,
  vehicles_awaiting_inspection: AlertTriangle
};

export default function NotificationDropdown({ isOpen, onClose, onNavigate, alerts = [], isLoading = false, onMarkResolved }) {
  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-dropdown border border-slate-100 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
        <div className="flex items-center justify-between px-4 py-3 bg-[#F8FAFC] border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#075EE8]" />
            <span className="font-bold text-sm text-[#0A1E42]">Live System Alerts</span>
          </div>
          <span className="text-[11px] font-semibold text-[#075EE8] bg-blue-50 px-2 py-0.5 rounded-full">
            {alerts.length} Active
          </span>
        </div>

        <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
          {isLoading ? (
            <div className="p-6 text-center text-xs text-slate-400">
              Loading live alerts from MySQL...
            </div>
          ) : alerts.length === 0 ? (
            <div className="p-6 text-center space-y-1.5">
              <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto" />
              <p className="text-xs font-bold text-slate-700">All clear</p>
              <p className="text-[11px] text-slate-400">No unresolved alerts in the database.</p>
            </div>
          ) : (
            alerts.map((item) => {
              const Icon = EVENT_ICON_MAP[item.eventType] || AlertTriangle;
              const colorClass = item.severity === 'danger'
                ? 'text-rose-600 bg-rose-50'
                : item.severity === 'warning'
                  ? 'text-amber-600 bg-amber-50'
                  : 'text-[#075EE8] bg-blue-50';

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    onNavigate(item.targetTab || 'dashboard');
                    onClose();
                  }}
                  className="p-3.5 hover:bg-slate-50 transition-colors cursor-pointer flex gap-3 items-start"
                >
                  <div className={`p-2 rounded-xl shrink-0 ${colorClass}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#0A1E42] truncate">{item.title}</p>
                      <span className="text-[10px] text-slate-400 shrink-0">{item.timeAgo || item.timestamp}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{item.message}</p>
                    {onMarkResolved && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onMarkResolved(item);
                        }}
                        className="mt-1.5 text-[10px] font-bold text-emerald-700 hover:underline cursor-pointer"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="p-2.5 bg-[#F8FAFC] border-t border-slate-100 text-center">
          <button
            type="button"
            onClick={() => {
              onNavigate('settings');
              onClose();
            }}
            className="text-xs font-semibold text-[#075EE8] hover:underline cursor-pointer"
          >
            Manage notification rules &amp; history →
          </button>
        </div>
      </div>
    </>
  );
}
