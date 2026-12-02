import React, { useState, useEffect } from 'react';
import {
  Tags,
  Car,
  Receipt,
  Plus,
  CheckCircle2,
  RefreshCw,
  Trash2,
  Edit2,
  AlertCircle
} from 'lucide-react';
import { settingsApi } from '../../../api/settingsApi';
import { auditApi } from '../../../api/auditApi';
import Modal from '../../../components/common/Modal';

export default function StatusesAndCategoriesTab() {
  const [activeSection, setActiveSection] = useState('vehicles'); // vehicles | expenses | tickets

  // Managed Lists State - 100% Database Driven
  const [vehicleStatuses, setVehicleStatuses] = useState([]);
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [ticketStatuses, setTicketStatuses] = useState([]);

  const [isLoadingDb, setIsLoadingDb] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Modals State
  const [isVehicleModalOpen, setIsVehicleModalOpen] = useState(false);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);

  // Editing State
  const [editingItem, setEditingItem] = useState(null); // { type: 'vehicle' | 'expense' | 'ticket', data: {...} }

  // Forms State
  const [newVehicleStatus, setNewVehicleStatus] = useState({
    name: '',
    color: 'blue',
    description: '',
    canRent: false,
    canIntake: true
  });

  const [newExpenseCategory, setNewExpenseCategory] = useState({
    code: '',
    name: '',
    taxDeductible: true,
    requiresApproval: true
  });

  const [newTicketStatus, setNewTicketStatus] = useState({
    name: '',
    stage: 'Review',
    chargeable: false,
    description: ''
  });

  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Load purely from Database
  const loadDataFromDatabase = async (silent = false) => {
    try {
      if (!silent) setIsLoadingDb(true);
      const data = await settingsApi.getStatusesAndCategories();
      if (data) {
        setVehicleStatuses(Array.isArray(data.vehicleStatuses) ? data.vehicleStatuses : []);
        setExpenseCategories(Array.isArray(data.expenseCategories) ? data.expenseCategories : []);
        setTicketStatuses(Array.isArray(data.ticketStatuses) ? data.ticketStatuses : []);
      }
    } catch (err) {
      console.error('Error fetching live data from database:', err);
      showToast('Could not reach database: ' + (err.message || 'Network error'));
    } finally {
      if (!silent) setIsLoadingDb(false);
    }
  };

  useEffect(() => {
    loadDataFromDatabase();
  }, []);

  // 1. Vehicle Status Handlers
  const handleAddVehicleStatus = async (e) => {
    e.preventDefault();
    if (!newVehicleStatus.name.trim()) return;
    const newEntry = {
      id: `VS-${Date.now()}`,
      name: newVehicleStatus.name.trim(),
      color: newVehicleStatus.color,
      description: newVehicleStatus.description || 'Fleet status',
      canRent: Boolean(newVehicleStatus.canRent),
      canIntake: Boolean(newVehicleStatus.canIntake),
      isSystem: false
    };

    setIsSaving(true);
    try {
      const updatedList = await settingsApi.addVehicleStatus(newEntry);
      if (Array.isArray(updatedList)) setVehicleStatuses(updatedList);
      window.dispatchEvent(new Event('statuses_updated'));
      setIsVehicleModalOpen(false);
      setNewVehicleStatus({ name: '', color: 'blue', description: '', canRent: false, canIntake: true });
      showToast(`Vehicle status "${newEntry.name}" saved to database successfully.`);

      auditApi.appendAuditLog({
        module: 'Settings',
        action: 'Create',
        entityType: 'Vehicle Status',
        record: `${newEntry.id} (${newEntry.name})`,
        previousValue: null,
        newValue: `Status: ${newEntry.name}, Rental: ${newEntry.canRent ? 'Yes' : 'Blocked'}, Intake: ${newEntry.canIntake ? 'Allowed' : 'Restricted'}`,
        notes: `Created new vehicle status "${newEntry.name}" in database.`
      }).catch(() => {});
    } catch (err) {
      console.error('Error adding vehicle status:', err);
      showToast(`Error: ${err.message || 'Could not save to database'}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateVehicleStatus = async (e) => {
    e.preventDefault();
    if (!editingItem?.data?.id) return;
    setIsSaving(true);
    try {
      const updatedList = await settingsApi.updateVehicleStatus(editingItem.data.id, editingItem.data);
      if (Array.isArray(updatedList)) setVehicleStatuses(updatedList);
      window.dispatchEvent(new Event('statuses_updated'));
      setEditingItem(null);
      showToast(`Vehicle status updated in database successfully.`);

      auditApi.appendAuditLog({
        module: 'Settings',
        action: 'Edit',
        entityType: 'Vehicle Status',
        record: `${editingItem.data.id} (${editingItem.data.name})`,
        previousValue: `Name: ${editingItem.data.name}`,
        newValue: `Rental: ${editingItem.data.canRent ? 'Yes' : 'Blocked'}, Intake: ${editingItem.data.canIntake ? 'Allowed' : 'Restricted'}`,
        notes: `Updated status settings for "${editingItem.data.name}" in database.`
      }).catch(() => {});
    } catch (err) {
      showToast(`Error: ${err.message || 'Could not update'}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteVehicleStatus = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete status "${name}" from the database?`)) return;
    setIsSaving(true);
    try {
      const updated = await settingsApi.deleteVehicleStatus(id);
      if (Array.isArray(updated)) setVehicleStatuses(updated);
      window.dispatchEvent(new Event('statuses_updated'));
      showToast(`Vehicle status "${name}" deleted from database.`);

      auditApi.appendAuditLog({
        module: 'Settings',
        action: 'Archive',
        entityType: 'Vehicle Status',
        record: `${id} (${name})`,
        previousValue: `Active Status: ${name}`,
        newValue: 'Deleted from fleet database',
        notes: `Removed vehicle status "${name}" from database.`
      }).catch(() => {});
    } catch (err) {
      showToast(`Error: ${err.message || 'Could not delete from database'}`);
    } finally {
      setIsSaving(false);
    }
  };

  // 2. Expense Category Handlers
  const handleAddExpenseCategory = async (e) => {
    e.preventDefault();
    if (!newExpenseCategory.name.trim()) return;
    const code = newExpenseCategory.code.trim().toUpperCase() || `EXP-${newExpenseCategory.name.slice(0, 3).toUpperCase()}`;
    const newEntry = {
      id: `EC-${Date.now()}`,
      code,
      name: newExpenseCategory.name.trim().toLowerCase(),
      taxDeductible: newExpenseCategory.taxDeductible,
      requiresApproval: newExpenseCategory.requiresApproval,
      status: 'Active'
    };

    setIsSaving(true);
    try {
      const updatedList = await settingsApi.addExpenseCategory(newEntry);
      if (Array.isArray(updatedList)) setExpenseCategories(updatedList);
      window.dispatchEvent(new Event('statuses_updated'));
      setIsExpenseModalOpen(false);
      setNewExpenseCategory({ code: '', name: '', taxDeductible: true, requiresApproval: true });
      showToast(`Expense category "${newEntry.name}" saved to database successfully.`);

      auditApi.appendAuditLog({
        module: 'Settings',
        action: 'Create',
        entityType: 'Expense Category',
        record: `${newEntry.code} (${newEntry.name})`,
        previousValue: null,
        newValue: `Category: ${newEntry.name}, Approval: ${newEntry.requiresApproval ? 'Required' : 'Auto-approved'}`,
        notes: `Created new expense category "${newEntry.name}" in database.`
      }).catch(() => {});
    } catch (err) {
      showToast(`Error: ${err.message || 'Could not save to database'}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateExpenseCategory = async (e) => {
    e.preventDefault();
    if (!editingItem?.data?.id) return;
    setIsSaving(true);
    try {
      const updatedList = await settingsApi.updateExpenseCategory(editingItem.data.id, editingItem.data);
      if (Array.isArray(updatedList)) setExpenseCategories(updatedList);
      window.dispatchEvent(new Event('statuses_updated'));
      setEditingItem(null);
      showToast(`Expense category updated in database successfully.`);

      auditApi.appendAuditLog({
        module: 'Settings',
        action: 'Edit',
        entityType: 'Expense Category',
        record: `${editingItem.data.code || editingItem.data.id} (${editingItem.data.name})`,
        previousValue: `Name: ${editingItem.data.name}`,
        newValue: `Tax Deductible: ${editingItem.data.taxDeductible ? 'Yes' : 'No'}, Approval: ${editingItem.data.requiresApproval ? 'Required' : 'Auto-approved'}`,
        notes: `Updated expense category "${editingItem.data.name}" in database.`
      }).catch(() => {});
    } catch (err) {
      showToast(`Error: ${err.message || 'Could not update'}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteExpenseCategory = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete category "${name}" from the database?`)) return;
    setIsSaving(true);
    try {
      const updated = await settingsApi.deleteExpenseCategory(id);
      if (Array.isArray(updated)) setExpenseCategories(updated);
      window.dispatchEvent(new Event('statuses_updated'));
      showToast(`Expense category "${name}" deleted from database.`);

      auditApi.appendAuditLog({
        module: 'Settings',
        action: 'Archive',
        entityType: 'Expense Category',
        record: `${id} (${name})`,
        previousValue: `Active Category: ${name}`,
        newValue: 'Deleted from database',
        notes: `Removed expense category "${name}" from database.`
      }).catch(() => {});
    } catch (err) {
      showToast(`Error: ${err.message || 'Could not delete from database'}`);
    } finally {
      setIsSaving(false);
    }
  };

  // 3. Ticket Status Handlers
  const handleAddTicketStatus = async (e) => {
    e.preventDefault();
    if (!newTicketStatus.name.trim()) return;
    const newEntry = {
      id: `TS-${Date.now()}`,
      name: newTicketStatus.name.trim(),
      stage: newTicketStatus.stage,
      chargeable: newTicketStatus.chargeable,
      description: newTicketStatus.description || 'Citation review state'
    };

    setIsSaving(true);
    try {
      const updatedList = await settingsApi.addTicketStatus(newEntry);
      if (Array.isArray(updatedList)) setTicketStatuses(updatedList);
      window.dispatchEvent(new Event('statuses_updated'));
      setIsTicketModalOpen(false);
      setNewTicketStatus({ name: '', stage: 'Review', chargeable: false, description: '' });
      showToast(`Ticket review status "${newEntry.name}" saved to database successfully.`);

      auditApi.appendAuditLog({
        module: 'Settings',
        action: 'Create',
        entityType: 'Ticket Status',
        record: `${newEntry.id} (${newEntry.name})`,
        previousValue: null,
        newValue: `Status: ${newEntry.name}, Stage: ${newEntry.stage}`,
        notes: `Created new citation review status "${newEntry.name}" in database.`
      }).catch(() => {});
    } catch (err) {
      showToast(`Error: ${err.message || 'Could not save to database'}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateTicketStatus = async (e) => {
    e.preventDefault();
    if (!editingItem?.data?.id) return;
    setIsSaving(true);
    try {
      const updatedList = await settingsApi.updateTicketStatus(editingItem.data.id, editingItem.data);
      if (Array.isArray(updatedList)) setTicketStatuses(updatedList);
      window.dispatchEvent(new Event('statuses_updated'));
      setEditingItem(null);
      showToast(`Ticket status updated in database successfully.`);

      auditApi.appendAuditLog({
        module: 'Settings',
        action: 'Edit',
        entityType: 'Ticket Status',
        record: `${editingItem.data.id} (${editingItem.data.name})`,
        previousValue: `Name: ${editingItem.data.name}`,
        newValue: `Stage: ${editingItem.data.stage}, Chargeable: ${editingItem.data.chargeable ? 'Eligible' : 'Review Hold'}`,
        notes: `Updated citation review status "${editingItem.data.name}" in database.`
      }).catch(() => {});
    } catch (err) {
      showToast(`Error: ${err.message || 'Could not update'}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteTicketStatus = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete ticket status "${name}" from the database?`)) return;
    setIsSaving(true);
    try {
      const updated = await settingsApi.deleteTicketStatus(id);
      if (Array.isArray(updated)) setTicketStatuses(updated);
      window.dispatchEvent(new Event('statuses_updated'));
      showToast(`Ticket status "${name}" deleted from database.`);

      auditApi.appendAuditLog({
        module: 'Settings',
        action: 'Archive',
        entityType: 'Ticket Status',
        record: `${id} (${name})`,
        previousValue: `Active Status: ${name}`,
        newValue: 'Deleted from database',
        notes: `Removed ticket status "${name}" from database.`
      }).catch(() => {});
    } catch (err) {
      showToast(`Error: ${err.message || 'Could not delete from database'}`);
    } finally {
      setIsSaving(false);
    }
  };

  const getStatusColorBadge = (color) => {
    switch (color) {
      case 'emerald':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'blue':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'indigo':
        return 'bg-indigo-50 text-indigo-800 border-indigo-200';
      case 'amber':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'rose':
        return 'bg-rose-50 text-rose-800 border-rose-200';
      case 'slate':
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-3 text-xs font-bold text-emerald-800 shadow-2xs animate-slide-down">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-emerald-700 hover:text-emerald-900 text-xs font-bold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Navigation Sub-Tabs & Live DB Status */}
      <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-base font-bold text-[#0A1E42] flex items-center gap-2">
              <Tags className="w-4 h-4 text-[#075EE8]" /> Admin-Managed Statuses &amp; Controlled Categories
            </h3>
            {isLoadingDb ? (
              <span className="text-[11px] text-slate-400 flex items-center gap-1 font-medium bg-slate-50 px-2.5 py-1 rounded-full border border-slate-200">
                <RefreshCw className="w-3 h-3 animate-spin text-[#075EE8]" /> Loading from Database...
              </span>
            ) : (
              <button
                type="button"
                onClick={() => loadDataFromDatabase()}
                title="Click to reload live from MySQL Database"
                className="text-[11px] text-emerald-600 hover:text-emerald-700 flex items-center gap-1.5 font-semibold bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-200 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Database Live Sync Active
                <RefreshCw className="w-2.5 h-2.5 text-emerald-500 opacity-60 ml-0.5" />
              </button>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Maintain controlled system classifications for vehicles, accounting expenses, and traffic citations (100% MySQL Database Connected)
          </p>
        </div>

        {/* Section Switcher Chips */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveSection('vehicles')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSection === 'vehicles'
                ? 'bg-white text-[#0A1E42] shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Car className="w-3.5 h-3.5" />
            <span>Vehicle Statuses ({vehicleStatuses.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('expenses')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSection === 'expenses'
                ? 'bg-white text-[#0A1E42] shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Tags className="w-3.5 h-3.5" />
            <span>Expense Categories ({expenseCategories.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('tickets')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSection === 'tickets'
                ? 'bg-white text-[#0A1E42] shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Ticket Statuses ({ticketStatuses.length})</span>
          </button>
        </div>
      </div>

      {/* 1. Vehicle Statuses Section */}
      {activeSection === 'vehicles' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)] overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-[#0A1E42]">Controlled Vehicle Fleet Statuses</h4>
              <p className="text-xs text-slate-500">
                Governs rental agreement allocation, maintenance workflows, and public intake availability
              </p>
            </div>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setIsVehicleModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-[#075EE8] hover:bg-[#0650C7] text-white text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-3.5 h-3.5" /> Add Vehicle Status
            </button>
          </div>

          <div className="overflow-x-auto px-5 pb-5">
            <table className="w-full text-left border-collapse text-xs min-w-[700px]">
              <thead>
                <tr className="bg-[#F8FAFC] border-y border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-3">Status Name</th>
                  <th className="py-3 px-3">Visual Chip</th>
                  <th className="py-3 px-3">Operational Scope &amp; Description</th>
                  <th className="py-3 px-3 text-center">Rental Eligible</th>
                  <th className="py-3 px-3 text-center">Intake Ready</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoadingDb ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      <RefreshCw className="w-5 h-5 animate-spin mx-auto text-[#075EE8] mb-2" />
                      <span className="font-medium text-xs">Loading vehicle statuses from database...</span>
                    </td>
                  </tr>
                ) : vehicleStatuses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No vehicle statuses in database. Click "Add Vehicle Status" above to create one.
                    </td>
                  </tr>
                ) : (
                  vehicleStatuses.map((vs) => (
                    <tr key={vs.id} className="hover:bg-blue-50/20 transition-colors">
                      <td className="py-3.5 px-3 font-black text-[#0A1E42] text-xs">{vs.name}</td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wider ${getStatusColorBadge(
                            vs.color
                          )}`}
                        >
                          {vs.name}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-slate-600 max-w-sm">{vs.description}</td>
                      <td className="py-3.5 px-3 text-center">
                        {vs.canRent ? (
                          <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded font-bold text-[10px]">
                            Yes
                          </span>
                        ) : (
                          <span className="text-slate-400 font-medium">Blocked</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        {vs.canIntake ? (
                          <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded font-bold text-[10px]">
                            Allowed
                          </span>
                        ) : (
                          <span className="text-slate-400 font-medium">Restricted</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1 justify-end">
                          <button
                            type="button"
                            onClick={() => setEditingItem({ type: 'vehicle', data: { ...vs } })}
                            title="Edit in database"
                            className="p-1 text-slate-400 hover:text-[#075EE8] rounded transition-colors cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteVehicleStatus(vs.id, vs.name)}
                            title="Delete from database"
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. Expense Categories Section */}
      {activeSection === 'expenses' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)] overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-[#0A1E42]">Controlled Expense Categories</h4>
              <p className="text-xs text-slate-500">
                {expenseCategories.length} database-controlled categories governing company expense entry
              </p>
            </div>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setIsExpenseModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-[#075EE8] hover:bg-[#0650C7] text-white text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-3.5 h-3.5" /> Add Category
            </button>
          </div>

          <div className="overflow-x-auto px-5 pb-5">
            <table className="w-full text-left border-collapse text-xs min-w-[700px]">
              <thead>
                <tr className="bg-[#F8FAFC] border-y border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-3">GL Account Code</th>
                  <th className="py-3 px-3">Category Name</th>
                  <th className="py-3 px-3 text-center">Tax Deductible</th>
                  <th className="py-3 px-3 text-center">Manager Approval Required</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoadingDb ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      <RefreshCw className="w-5 h-5 animate-spin mx-auto text-[#075EE8] mb-2" />
                      <span className="font-medium text-xs">Loading expense categories from database...</span>
                    </td>
                  </tr>
                ) : expenseCategories.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      No expense categories in database. Click "Add Category" to create one.
                    </td>
                  </tr>
                ) : (
                  expenseCategories.map((ec) => (
                    <tr key={ec.id} className="hover:bg-blue-50/20 transition-colors">
                      <td className="py-3.5 px-3 font-mono font-bold text-slate-700">{ec.code}</td>
                      <td className="py-3.5 px-3 font-black text-[#0A1E42] capitalize">{ec.name}</td>
                      <td className="py-3.5 px-3 text-center">
                        {ec.taxDeductible ? (
                          <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded font-bold text-[10px]">
                            ✓ Deductible
                          </span>
                        ) : (
                          <span className="text-slate-400 font-medium">Non-deductible</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        {ec.requiresApproval ? (
                          <span className="text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded font-bold text-[10px]">
                            Required
                          </span>
                        ) : (
                          <span className="text-slate-400 font-medium">Auto-approved</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1 justify-end">
                          <button
                            type="button"
                            onClick={() => setEditingItem({ type: 'expense', data: { ...ec } })}
                            title="Edit in database"
                            className="p-1 text-slate-400 hover:text-[#075EE8] rounded transition-colors cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteExpenseCategory(ec.id, ec.name)}
                            title="Delete from database"
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. Ticket Review Statuses Section */}
      {activeSection === 'tickets' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)] overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-[#0A1E42]">Controlled Ticket &amp; Violation Review Workflow</h4>
              <p className="text-xs text-slate-500">
                {ticketStatuses.length} database-controlled lifecycle stages before citations can be settled or billed
              </p>
            </div>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setIsTicketModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-[#075EE8] hover:bg-[#0650C7] text-white text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-3.5 h-3.5" /> Add Ticket Status
            </button>
          </div>

          <div className="overflow-x-auto px-5 pb-5">
            <table className="w-full text-left border-collapse text-xs min-w-[700px]">
              <thead>
                <tr className="bg-[#F8FAFC] border-y border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-3">Lifecycle State</th>
                  <th className="py-3 px-3">Workflow Stage</th>
                  <th className="py-3 px-3">Audit Scope &amp; Processing Rules</th>
                  <th className="py-3 px-3 text-center">Driver Chargeable</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoadingDb ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      <RefreshCw className="w-5 h-5 animate-spin mx-auto text-[#075EE8] mb-2" />
                      <span className="font-medium text-xs">Loading ticket workflow states from database...</span>
                    </td>
                  </tr>
                ) : ticketStatuses.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      No ticket statuses in database. Click "Add Ticket Status" to create one.
                    </td>
                  </tr>
                ) : (
                  ticketStatuses.map((ts) => (
                    <tr key={ts.id} className="hover:bg-blue-50/20 transition-colors">
                      <td className="py-3.5 px-3 font-black text-[#0A1E42]">{ts.name}</td>
                      <td className="py-3.5 px-3">
                        <span className="font-mono text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                          {ts.stage}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-slate-600 max-w-sm">{ts.description}</td>
                      <td className="py-3.5 px-3 text-center">
                        {ts.chargeable ? (
                          <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded font-bold text-[10px]">
                            Eligible
                          </span>
                        ) : (
                          <span className="text-slate-400 font-medium">Review Hold</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1 justify-end">
                          <button
                            type="button"
                            onClick={() => setEditingItem({ type: 'ticket', data: { ...ts } })}
                            title="Edit in database"
                            className="p-1 text-slate-400 hover:text-[#075EE8] rounded transition-colors cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTicketStatus(ts.id, ts.name)}
                            title="Delete from database"
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Add Vehicle Status */}
      <Modal
        isOpen={isVehicleModalOpen}
        onClose={() => setIsVehicleModalOpen(false)}
        title="Add Vehicle Fleet Status"
        subtitle="Introduce an operational state directly into the MySQL database"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAddVehicleStatus} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Status Name *</label>
            <input
              type="text"
              required
              value={newVehicleStatus.name}
              onChange={(e) => setNewVehicleStatus((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Staged at Detailer"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Color Palette</label>
            <select
              value={newVehicleStatus.color}
              onChange={(e) => setNewVehicleStatus((p) => ({ ...p, color: e.target.value }))}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
            >
              <option value="emerald">Emerald Green (Operational)</option>
              <option value="blue">Blue (Reserved / Transit)</option>
              <option value="indigo">Indigo (Commercial Deployment)</option>
              <option value="amber">Amber (Maintenance Warning)</option>
              <option value="rose">Rose Red (Unavailable / Blocked)</option>
              <option value="slate">Slate Gray (Decommissioned)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Operational Description</label>
            <textarea
              rows={2}
              value={newVehicleStatus.description}
              onChange={(e) => setNewVehicleStatus((p) => ({ ...p, description: e.target.value }))}
              placeholder="Explain when vehicles enter this status..."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
            />
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={newVehicleStatus.canRent}
                onChange={(e) => setNewVehicleStatus((p) => ({ ...p, canRent: e.target.checked }))}
                className="rounded text-[#075EE8]"
              />
              <span>Vehicles in this status can be rented</span>
            </label>

            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={newVehicleStatus.canIntake}
                onChange={(e) => setNewVehicleStatus((p) => ({ ...p, canIntake: e.target.checked }))}
                className="rounded text-[#075EE8]"
              />
              <span>Allowed in intake staging queue</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsVehicleModalOpen(false)}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 bg-[#075EE8] hover:bg-[#0650C7] text-white text-xs font-bold rounded-xl shadow-sm disabled:opacity-60 flex items-center gap-1.5"
            >
              {isSaving && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              <span>Create Vehicle Status</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Add Expense Category */}
      <Modal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        title="Add Expense Category"
        subtitle="Save GL classification directly to MySQL database"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAddExpenseCategory} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Category Name *</label>
            <input
              type="text"
              required
              value={newExpenseCategory.name}
              onChange={(e) => setNewExpenseCategory((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. detailing, aerodynamic wash"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">GL Account Code</label>
            <input
              type="text"
              value={newExpenseCategory.code}
              onChange={(e) => setNewExpenseCategory((p) => ({ ...p, code: e.target.value }))}
              placeholder="e.g. EXP-DET"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl font-mono uppercase"
            />
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={newExpenseCategory.taxDeductible}
                onChange={(e) => setNewExpenseCategory((p) => ({ ...p, taxDeductible: e.target.checked }))}
                className="rounded text-[#075EE8]"
              />
              <span>Tax Deductible Fleet Expense</span>
            </label>

            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={newExpenseCategory.requiresApproval}
                onChange={(e) => setNewExpenseCategory((p) => ({ ...p, requiresApproval: e.target.checked }))}
                className="rounded text-[#075EE8]"
              />
              <span>Managerial Approval Required before payout</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsExpenseModalOpen(false)}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 bg-[#075EE8] hover:bg-[#0650C7] text-white text-xs font-bold rounded-xl shadow-sm disabled:opacity-60 flex items-center gap-1.5"
            >
              {isSaving && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              <span>Create Expense Category</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Add Ticket Status */}
      <Modal
        isOpen={isTicketModalOpen}
        onClose={() => setIsTicketModalOpen(false)}
        title="Add Ticket Workflow Status"
        subtitle="Save citation lifecycle state directly to MySQL database"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAddTicketStatus} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Status Title *</label>
            <input
              type="text"
              required
              value={newTicketStatus.name}
              onChange={(e) => setNewTicketStatus((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Sent to Hearing"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Workflow Stage</label>
            <select
              value={newTicketStatus.stage}
              onChange={(e) => setNewTicketStatus((p) => ({ ...p, stage: e.target.value }))}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
            >
              <option value="Intake">Intake (Imported from Tag)</option>
              <option value="Review">Review (Telematics Audit)</option>
              <option value="Matched">Matched (Associated to Driver)</option>
              <option value="Billing">Billing (Charged to Balance)</option>
              <option value="Settled">Settled (Fine Paid)</option>
              <option value="Adjudication">Adjudication (Legal Appeal)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Scope Description</label>
            <textarea
              rows={2}
              value={newTicketStatus.description}
              onChange={(e) => setNewTicketStatus((p) => ({ ...p, description: e.target.value }))}
              placeholder="Describe ticket condition in this state..."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
            />
          </div>

          <div className="pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={newTicketStatus.chargeable}
                onChange={(e) => setNewTicketStatus((p) => ({ ...p, chargeable: e.target.checked }))}
                className="rounded text-[#075EE8]"
              />
              <span>Can charge driver balance in this state</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsTicketModalOpen(false)}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 bg-[#075EE8] hover:bg-[#0650C7] text-white text-xs font-bold rounded-xl shadow-sm disabled:opacity-60 flex items-center gap-1.5"
            >
              {isSaving && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              <span>Create Ticket Status</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Edit Item in Database */}
      <Modal
        isOpen={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title={`Edit ${editingItem?.type === 'vehicle' ? 'Vehicle Status' : editingItem?.type === 'expense' ? 'Expense Category' : 'Ticket Status'}`}
        subtitle="Update record values directly in MySQL database"
        maxWidth="max-w-md"
      >
        {editingItem?.type === 'vehicle' && (
          <form onSubmit={handleUpdateVehicleStatus} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Status Name *</label>
              <input
                type="text"
                required
                value={editingItem.data.name || ''}
                onChange={(e) => setEditingItem((p) => ({ ...p, data: { ...p.data, name: e.target.value } }))}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Color Palette</label>
              <select
                value={editingItem.data.color || 'blue'}
                onChange={(e) => setEditingItem((p) => ({ ...p, data: { ...p.data, color: e.target.value } }))}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
              >
                <option value="emerald">Emerald Green (Operational)</option>
                <option value="blue">Blue (Reserved / Transit)</option>
                <option value="indigo">Indigo (Commercial Deployment)</option>
                <option value="amber">Amber (Maintenance Warning)</option>
                <option value="rose">Rose Red (Unavailable / Blocked)</option>
                <option value="slate">Slate Gray (Decommissioned)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
              <textarea
                rows={2}
                value={editingItem.data.description || ''}
                onChange={(e) => setEditingItem((p) => ({ ...p, data: { ...p.data, description: e.target.value } }))}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingItem.data.canRent)}
                  onChange={(e) => setEditingItem((p) => ({ ...p, data: { ...p.data, canRent: e.target.checked } }))}
                  className="rounded text-[#075EE8]"
                />
                <span>Vehicles in this status can be rented (Rental Eligible: Yes)</span>
              </label>

              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingItem.data.canIntake)}
                  onChange={(e) => setEditingItem((p) => ({ ...p, data: { ...p.data, canIntake: e.target.checked } }))}
                  className="rounded text-[#075EE8]"
                />
                <span>Allowed in intake staging queue (Intake Ready: Allowed)</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-4 py-2 bg-[#075EE8] text-white text-xs font-bold rounded-xl shadow-sm"
              >
                Save Changes
              </button>
            </div>
          </form>
        )}

        {editingItem?.type === 'expense' && (
          <form onSubmit={handleUpdateExpenseCategory} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Category Name *</label>
              <input
                type="text"
                required
                value={editingItem.data.name || ''}
                onChange={(e) => setEditingItem((p) => ({ ...p, data: { ...p.data, name: e.target.value } }))}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">GL Account Code</label>
              <input
                type="text"
                value={editingItem.data.code || ''}
                onChange={(e) => setEditingItem((p) => ({ ...p, data: { ...p.data, code: e.target.value } }))}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl font-mono uppercase"
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingItem.data.taxDeductible)}
                  onChange={(e) => setEditingItem((p) => ({ ...p, data: { ...p.data, taxDeductible: e.target.checked } }))}
                  className="rounded text-[#075EE8]"
                />
                <span>Tax Deductible Fleet Expense</span>
              </label>

              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingItem.data.requiresApproval)}
                  onChange={(e) => setEditingItem((p) => ({ ...p, data: { ...p.data, requiresApproval: e.target.checked } }))}
                  className="rounded text-[#075EE8]"
                />
                <span>Managerial Approval Required before payout</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-4 py-2 bg-[#075EE8] text-white text-xs font-bold rounded-xl shadow-sm"
              >
                Save Changes
              </button>
            </div>
          </form>
        )}

        {editingItem?.type === 'ticket' && (
          <form onSubmit={handleUpdateTicketStatus} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Status Title *</label>
              <input
                type="text"
                required
                value={editingItem.data.name || ''}
                onChange={(e) => setEditingItem((p) => ({ ...p, data: { ...p.data, name: e.target.value } }))}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Workflow Stage</label>
              <select
                value={editingItem.data.stage || 'Review'}
                onChange={(e) => setEditingItem((p) => ({ ...p, data: { ...p.data, stage: e.target.value } }))}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
              >
                <option value="Intake">Intake (Imported from Tag)</option>
                <option value="Review">Review (Telematics Audit)</option>
                <option value="Matched">Matched (Associated to Driver)</option>
                <option value="Billing">Billing (Charged to Balance)</option>
                <option value="Settled">Settled (Fine Paid)</option>
                <option value="Adjudication">Adjudication (Legal Appeal)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Scope Description</label>
              <textarea
                rows={2}
                value={editingItem.data.description || ''}
                onChange={(e) => setEditingItem((p) => ({ ...p, data: { ...p.data, description: e.target.value } }))}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
              />
            </div>

            <div className="pt-2 border-t border-slate-100">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingItem.data.chargeable)}
                  onChange={(e) => setEditingItem((p) => ({ ...p, data: { ...p.data, chargeable: e.target.checked } }))}
                  className="rounded text-[#075EE8]"
                />
                <span>Can charge driver balance in this state (Driver Chargeable: Eligible)</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-4 py-2 bg-[#075EE8] text-white text-xs font-bold rounded-xl shadow-sm"
              >
                Save Changes
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
