import React, { useState, useEffect, useCallback } from 'react';
import {
  Bell,
  Mail,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Save,
  RefreshCw,
  History,
  Sliders
} from 'lucide-react';
import { notificationsApi } from '../../../api/notificationsApi';

const LEAD_TIME_OPTIONS = [
  'Real-time (Immediate)',
  '1 Day Before',
  '2 Days Before',
  '3 Days Before',
  '5 Days Before',
  '7 Days Before',
  '14 Days Before',
  '30 Days Before',
  'Within 500 Miles',
  'Weekly Follow-up'
];

export default function NotificationsSettingsTab() {
  const [events, setEvents] = useState([]);
  const [dedupWindow, setDedupWindow] = useState('24 hours');
  const [alertHistory, setAlertHistory] = useState([]);
  const [historyFilter, setHistoryFilter] = useState('All'); // All | Unresolved | Resolved
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveToast, setSaveToast] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadNotificationData = useCallback(async (syncAlerts = true) => {
    try {
      setIsLoading(true);
      setErrorMsg('');
      const [settingsData, alertsData] = await Promise.all([
        notificationsApi.getSettings(),
        notificationsApi.getAlerts({ sync: syncAlerts })
      ]);
      if (settingsData) {
        setDedupWindow(settingsData.dedupWindow || '24 hours');
        setEvents(Array.isArray(settingsData.rules) ? settingsData.rules : []);
      }
      setAlertHistory(Array.isArray(alertsData) ? alertsData : []);
    } catch (err) {
      console.error('Failed to load notification data from MySQL:', err);
      setErrorMsg(err.message || 'Failed to load notification settings from database.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotificationData(true);
    const onExternalUpdate = () => loadNotificationData(false);
    window.addEventListener('primeroute_alerts_updated', onExternalUpdate);
    return () => window.removeEventListener('primeroute_alerts_updated', onExternalUpdate);
  }, [loadNotificationData]);

  const handleToggleEmail = (id) => {
    setEvents((prev) =>
      prev.map((e) => (e.id === id ? { ...e, email: !e.email } : e))
    );
  };

  const handleToggleSms = (id) => {
    setEvents((prev) =>
      prev.map((e) => (e.id === id ? { ...e, sms: !e.sms } : e))
    );
  };

  const handleLeadTimeChange = (id, newLeadTime) => {
    setEvents((prev) =>
      prev.map((e) => (e.id === id ? { ...e, leadTime: newLeadTime } : e))
    );
  };

  const handleRecipientsChange = (id, newRecipients) => {
    setEvents((prev) =>
      prev.map((e) => (e.id === id ? { ...e, recipients: newRecipients } : e))
    );
  };

  const handleToggleAlertStatus = async (alertItem) => {
    const nextResolved = alertItem.status !== 'Resolved';
    try {
      setErrorMsg('');
      const updated = await notificationsApi.toggleAlertStatus(
        alertItem.rawId || alertItem.id,
        nextResolved
      );
      if (updated) {
        setAlertHistory((prev) =>
          prev.map((a) => (a.id === alertItem.id ? updated : a))
        );
      } else {
        await loadNotificationData(false);
      }
      window.dispatchEvent(new Event('primeroute_alerts_updated'));
    } catch (err) {
      console.error('Failed to update alert status:', err);
      setErrorMsg(err.message || 'Failed to update alert resolution status.');
    }
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      setErrorMsg('');
      const updatedSettings = await notificationsApi.updateSettings({
        dedupWindow,
        rules: events
      });
      if (updatedSettings) {
        setDedupWindow(updatedSettings.dedupWindow || dedupWindow);
        setEvents(Array.isArray(updatedSettings.rules) ? updatedSettings.rules : events);
      }
      const refreshedAlerts = await notificationsApi.getAlerts({ sync: true });
      setAlertHistory(Array.isArray(refreshedAlerts) ? refreshedAlerts : []);
      window.dispatchEvent(new Event('primeroute_alerts_updated'));
      setSaveToast('Notification routing rules and deduplication settings saved to MySQL.');
      setTimeout(() => setSaveToast(''), 3500);
    } catch (err) {
      console.error('Failed to save notification settings:', err);
      setErrorMsg(err.message || 'Failed to save notification settings to database.');
    } finally {
      setIsSaving(false);
    }
  };

  const filteredAlerts = alertHistory.filter((a) => {
    if (historyFilter === 'All') return true;
    return a.status === historyFilter;
  });

  return (
    <div className="space-y-6">
      {saveToast && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-3 text-xs font-bold text-emerald-800 shadow-2xs animate-slide-down">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{saveToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setSaveToast('')}
            className="text-emerald-700 hover:text-emerald-900 text-xs font-bold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between gap-3 text-xs font-bold text-rose-800 shadow-2xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg('')}
            className="text-rose-700 hover:text-rose-900 text-xs font-bold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Deduplication & Rate Limiting Card */}
      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-[#075EE8]" />
            <div>
              <h3 className="text-base font-bold text-[#0A1E42]">Notification Rate-Limiting &amp; Deduplication</h3>
              <p className="text-xs text-slate-500">Prevent driver and staff alert fatigue by suppressing redundant messages</p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => loadNotificationData(true)}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl transition-all cursor-pointer disabled:opacity-60"
              title="Refresh rules and evaluate live alerts from database"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving || isLoading}
              className="flex items-center gap-2 px-5 py-2 bg-[#075EE8] hover:bg-[#0650C7] text-white text-xs font-bold rounded-xl shadow-md transition-all active:scale-95 duration-150 cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" /> {isSaving ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </div>

        <div className="mt-4 max-w-xl">
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Avoid Repeated Messages (Deduplication Window) *
          </label>
          <select
            value={dedupWindow}
            onChange={(e) => setDedupWindow(e.target.value)}
            disabled={isLoading}
            className="w-full px-3.5 py-2.5 text-xs font-bold border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#075EE8]"
          >
            <option value="12 hours">Suppress repeat alerts within 12 hours</option>
            <option value="24 hours">Suppress repeat alerts within 24 hours (Recommended)</option>
            <option value="48 hours">Suppress repeat alerts within 48 hours</option>
            <option value="Weekly">Suppress repeat alerts within 7 calendar days</option>
            <option value="Until Resolved">Once only (Never repeat until status updates or resolves)</option>
          </select>
        </div>
      </div>

      {/* Database-Driven Notification Event Triggers */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)] overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#075EE8]" />
            <h3 className="text-base font-bold text-[#0A1E42]">
              Event-Driven Notification Rules ({events.length} {events.length === 1 ? 'Scenario' : 'Scenarios'})
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Live rules from MySQL <code className="text-[11px] bg-slate-100 px-1.5 py-0.5 rounded">notification_rules</code> — configure Email &amp; SMS channels, lead times, and role recipients
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[960px]">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Event Trigger &amp; Description</th>
                <th className="py-3 px-3 text-center">Email</th>
                <th className="py-3 px-3 text-center">SMS</th>
                <th className="py-3 px-4">Advance Notice / Lead Time</th>
                <th className="py-3 px-4">Designated Recipients</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan="5" className="py-8 text-center text-slate-400">
                    Loading notification rules from MySQL...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-8 text-center text-slate-400">
                    No notification rules found in MySQL database.
                  </td>
                </tr>
              ) : (
                events.map((evt) => {
                  const leadOptions = LEAD_TIME_OPTIONS.includes(evt.leadTime)
                    ? LEAD_TIME_OPTIONS
                    : [evt.leadTime, ...LEAD_TIME_OPTIONS];

                  return (
                    <tr key={evt.id} className="hover:bg-blue-50/15 transition-colors">
                      <td className="py-3.5 px-4 max-w-sm">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-[#0A1E42] text-xs">{evt.event}</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                            {evt.category}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{evt.description}</p>
                      </td>

                      <td className="py-3.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleEmail(evt.id)}
                          className={`p-2 rounded-xl border transition-all cursor-pointer ${
                            evt.email
                              ? 'bg-blue-50 border-blue-200 text-[#075EE8] shadow-2xs'
                              : 'bg-slate-50 border-slate-200 text-slate-300 hover:text-slate-500'
                          }`}
                          title={evt.email ? 'Email Enabled' : 'Email Disabled'}
                        >
                          <Mail className="w-4 h-4" />
                        </button>
                      </td>

                      <td className="py-3.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleSms(evt.id)}
                          className={`p-2 rounded-xl border transition-all cursor-pointer ${
                            evt.sms
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700 shadow-2xs'
                              : 'bg-slate-50 border-slate-200 text-slate-300 hover:text-slate-500'
                          }`}
                          title={evt.sms ? 'SMS Enabled' : 'SMS Disabled'}
                        >
                          <Smartphone className="w-4 h-4" />
                        </button>
                      </td>

                      <td className="py-3.5 px-4">
                        <select
                          value={evt.leadTime}
                          onChange={(e) => handleLeadTimeChange(evt.id, e.target.value)}
                          className="w-full px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#075EE8]"
                        >
                          {leadOptions.map((lt) => (
                            <option key={lt} value={lt}>
                              {lt}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-3.5 px-4">
                        <input
                          type="text"
                          value={evt.recipients}
                          onChange={(e) => handleRecipientsChange(evt.id, e.target.value)}
                          placeholder="e.g. Owner, Billing Team"
                          className="w-full px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#075EE8]"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live MySQL Alert History Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)] overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#075EE8]" />
              <h3 className="text-base font-bold text-[#0A1E42]">
                Notification &amp; Alert Dispatch History ({alertHistory.length})
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Live database alerts generated from your drivers, rentals, violations, maintenance &amp; compliance records
            </p>
          </div>

          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 self-start sm:self-auto">
            {['All', 'Unresolved', 'Resolved'].map((filterOption) => (
              <button
                key={filterOption}
                type="button"
                onClick={() => setHistoryFilter(filterOption)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  historyFilter === filterOption
                    ? 'bg-white text-[#0A1E42] shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {filterOption}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto px-5 pb-5 pt-3">
          <table className="w-full text-left border-collapse text-xs min-w-[900px]">
            <thead>
              <tr className="bg-[#F8FAFC] border-y border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-3">Alert ID</th>
                <th className="py-3 px-3">Event &amp; Alert Details</th>
                <th className="py-3 px-3">Target Record</th>
                <th className="py-3 px-3">Channel</th>
                <th className="py-3 px-3">Recipients</th>
                <th className="py-3 px-3">Updated</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-400">
                    Loading live alerts from MySQL...
                  </td>
                </tr>
              ) : filteredAlerts.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-400">
                    No alert records found for "{historyFilter}" status.
                  </td>
                </tr>
              ) : (
                filteredAlerts.map((alt) => (
                  <tr key={alt.id} className="hover:bg-blue-50/20 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-[#075EE8] whitespace-nowrap">{alt.id}</td>
                    <td className="py-3 px-3 max-w-xs">
                      <p className="font-bold text-[#0A1E42]">{alt.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{alt.message}</p>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-700 whitespace-nowrap">{alt.record}</td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="font-mono text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                        {alt.channel}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-600 text-[11px]">{alt.recipient}</td>
                    <td className="py-3 px-3 text-slate-500 whitespace-nowrap">{alt.timestamp}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wider ${
                          alt.status === 'Resolved'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-rose-50 text-rose-800 border-rose-200'
                        }`}
                      >
                        {alt.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleToggleAlertStatus(alt)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer shadow-2xs ${
                          alt.status === 'Resolved'
                            ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                        title="Persist alert resolution state to MySQL"
                      >
                        {alt.status === 'Resolved' ? 'Reopen Alert' : 'Mark Resolved'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
