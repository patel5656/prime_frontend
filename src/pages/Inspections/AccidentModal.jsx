import React, { useState, useEffect } from 'react';
import Modal from '../../components/common/Modal';
import {
  ShieldAlert,
  DollarSign,
  FileText,
  Wrench,
  FileCheck,
  Building,
  UploadCloud,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { useFleet } from '../../context/FleetContext';
import { getCurrencySymbol, formatCurrency } from '../../utils/formatters';
import { insuranceApi } from '../../api/insuranceApi';

export default function AccidentModal({
  isOpen,
  onClose,
  onSave,
  accident = null,
}) {
  const { vehicles, drivers } = useFleet();
  const [availablePolicies, setAvailablePolicies] = useState([]);

  useEffect(() => {
    insuranceApi.getPolicies()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const mapped = data.map((p) => ({
            id: String(p.id || p.policyNumber),
            insurer: p.insurer || p.insurerName || p.provider || '',
            policyNumber: p.policyNumber || p.policy_no || p.id,
            deductibleTerms: p.deductibleTerms || p.deductible || ''
          }));
          setAvailablePolicies(mapped);
        }
      })
      .catch(() => {});
  }, []);

  const [formData, setFormData] = useState({
    incidentDate: new Date().toISOString().split('T')[0],
    vehicle: '',
    plate: '',
    driver: '',
    location: '',
    policeReportNumber: '',
    thirdPartyInfo: '',
    damage: '',
    damageDescription: '',
    repairEstimate: 0,
    repairInvoiceNumber: '',
    repairInvoiceAmount: 0,
    repairInvoiceFile: '',
    insuranceCarrier: '',
    claimNumber: '',
    linkedPolicyId: '',
    deductibleTerms: '',
    deductibleAmount: 0,
    driverCharge: 0,
    insurancePaid: 0,
    driverRecovered: 0,
    amountRecovered: 0,
    assignedShop: '',
    status: 'Open',
    resolutionStatus: 'Open',
    notes: ''
  });

  useEffect(() => {
    if (accident) {
      const rawResStatus = accident.resolutionStatus || accident.status || 'Open';
      const normalizedStatus =
        rawResStatus === 'Reported'
          ? 'Open'
          : rawResStatus === 'Resolved'
            ? 'Settled'
            : rawResStatus === 'Under Investigation'
              ? 'Under Review'
              : rawResStatus === 'Repair Pending'
                ? 'Repairs In Progress'
                : rawResStatus;

      setFormData({
        ...accident,
        policeReportNumber: accident.policeReportNumber === 'N/A' ? '' : (accident.policeReportNumber || ''),
        thirdPartyInfo: accident.thirdPartyInfo === 'None reported' ? '' : (accident.thirdPartyInfo || ''),
        damage: accident.damage || accident.damageDescription || '',
        damageDescription: accident.damageDescription || accident.damage || '',
        repairInvoiceNumber: accident.repairInvoiceNumber === 'N/A' ? '' : (accident.repairInvoiceNumber || ''),
        repairInvoiceAmount: accident.repairInvoiceAmount !== undefined ? Number(accident.repairInvoiceAmount) : Number(accident.repairEstimate || 0),
        repairInvoiceFile: accident.repairInvoiceFile || '',
        assignedShop: accident.assignedShop || '',
        claimNumber: accident.claimNumber === 'N/A' ? '' : (accident.claimNumber || ''),
        linkedPolicyId: accident.linkedPolicyId ? String(accident.linkedPolicyId) : '',
        deductibleTerms: accident.deductibleTerms || '',
        driverCharge: accident.driverCharge !== undefined ? Number(accident.driverCharge) : 0,
        insurancePaid: Number(accident.insurancePaid || 0),
        driverRecovered: Number(accident.driverRecovered || 0),
        amountRecovered: accident.amountRecovered !== undefined
          ? Number(accident.amountRecovered)
          : (Number(accident.insurancePaid || 0) + Number(accident.driverRecovered || 0)),
        resolutionStatus: normalizedStatus,
        status: normalizedStatus,
        notes: accident.notes || ''
      });
    } else {
      const defaultVehicle = (vehicles && vehicles[0]) || null;
      const defaultDriver = (drivers && drivers[0]) || null;
      const firstPolicy = availablePolicies[0] || null;

      setFormData({
        id: `ACC-${Date.now()}`,
        incidentDate: new Date().toISOString().split('T')[0],
        vehicle: defaultVehicle ? (defaultVehicle.name || `${defaultVehicle.make} ${defaultVehicle.model}`) : '',
        plate: defaultVehicle?.plate || '',
        driver: defaultVehicle?.driver && defaultVehicle.driver !== 'Unassigned' ? defaultVehicle.driver : (defaultDriver?.name || ''),
        location: '',
        policeReportNumber: '',
        thirdPartyInfo: '',
        damage: '',
        damageDescription: '',
        repairEstimate: 0,
        repairInvoiceNumber: '',
        repairInvoiceAmount: 0,
        repairInvoiceFile: '',
        insuranceCarrier: firstPolicy?.insurer || '',
        claimNumber: '',
        linkedPolicyId: firstPolicy?.id || '',
        deductibleTerms: firstPolicy?.deductibleTerms || '',
        deductibleAmount: 0,
        driverCharge: 0,
        insurancePaid: 0,
        driverRecovered: 0,
        amountRecovered: 0,
        assignedShop: '',
        status: 'Open',
        resolutionStatus: 'Open',
        notes: ''
      });
    }
  }, [accident, isOpen, vehicles, drivers, availablePolicies]);

  const handleVehicleChange = (vehicleName) => {
    const selected = (vehicles || []).find((v) => (v.name === vehicleName || `${v.make} ${v.model}` === vehicleName));
    setFormData((prev) => ({
      ...prev,
      vehicle: vehicleName,
      plate: selected?.plate || prev.plate,
      driver: selected?.driver && selected.driver !== 'Unassigned' ? selected.driver : prev.driver
    }));
  };

  const handlePolicyChange = (policyId) => {
    const pol = (availablePolicies || []).find((p) => p.id === policyId);
    if (pol) {
      setFormData((prev) => ({
        ...prev,
        linkedPolicyId: pol.id,
        insuranceCarrier: pol.insurer,
        deductibleTerms: pol.deductibleTerms || ''
      }));
    } else {
      setFormData((prev) => ({ ...prev, linkedPolicyId: policyId }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const finalData = {
      ...formData,
      status: formData.resolutionStatus,
      damageDescription: formData.damage,
      amountRecovered: (Number(formData.insurancePaid) || 0) + (Number(formData.driverRecovered) || 0)
    };
    onSave(finalData);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={accident ? 'Edit Accident & Claim Record' : 'Record Accident & Insurance Claim'}
      subtitle="Track damage assessment, repair invoice vouchers, insurance claim link, deductible terms, and driver recovery"
      maxWidth="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
        <div className="p-6 space-y-5 overflow-y-auto max-h-[calc(85vh-140px)]">
          {/* Incident Primary Details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Incident Date *</label>
              <input
                type="date"
                value={formData.incidentDate}
                onChange={(e) => setFormData((p) => ({ ...p, incidentDate: e.target.value }))}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 bg-white"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Vehicle *</label>
              <select
                value={formData.vehicle}
                onChange={(e) => handleVehicleChange(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 bg-white"
                required
              >
                {(vehicles || []).map((v) => {
                  const label = v.name || `${v.make} ${v.model}`;
                  return (
                    <option key={v.id} value={label}>
                      {label} ({v.plate})
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Involved Driver *</label>
              <select
                value={formData.driver}
                onChange={(e) => setFormData((p) => ({ ...p, driver: e.target.value }))}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 bg-white"
                required
              >
                <option value="Unassigned">Unassigned</option>
                {(drivers || []).map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Location & Police Report */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Incident Location</label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData((p) => ({ ...p, location: e.target.value }))}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                placeholder="e.g. Route 9 North & Main St, Edison NJ"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Police Report #</label>
              <input
                type="text"
                value={formData.policeReportNumber}
                onChange={(e) => setFormData((p) => ({ ...p, policeReportNumber: e.target.value }))}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                placeholder="e.g. NJSP-2025-99812"
              />
            </div>
          </div>

          {/* Damage Description (Requirement 2) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Vehicle Damage Assessment & Circumstances *
            </label>
            <textarea
              rows="2"
              value={formData.damage}
              onChange={(e) => setFormData((p) => ({ ...p, damage: e.target.value, damageDescription: e.target.value }))}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
              placeholder="Describe physical damage to bumper, panels, glass, structural components..."
              required
            />
          </div>

          {/* Repair Estimate & Repair Invoice (Requirement 2) */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3.5">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5 text-blue-600" />
              Repair Estimate & Workshop Invoice Record
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Repair Estimate ($) *</label>
                <input
                  type="number"
                  value={formData.repairEstimate}
                  onChange={(e) => setFormData((p) => ({ ...p, repairEstimate: Number(e.target.value) }))}
                  className="w-full px-3 py-2 text-xs font-mono font-bold border border-slate-200 rounded-xl bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Repair Invoice #</label>
                <input
                  type="text"
                  value={formData.repairInvoiceNumber}
                  onChange={(e) => setFormData((p) => ({ ...p, repairInvoiceNumber: e.target.value }))}
                  placeholder="INV-SHOP-8819"
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">{`Repair Invoice Amount (${getCurrencySymbol()})`}</label>
                <input
                  type="number"
                  value={formData.repairInvoiceAmount}
                  onChange={(e) => setFormData((p) => ({ ...p, repairInvoiceAmount: Number(e.target.value) }))}
                  className="w-full px-3 py-2 text-xs font-mono font-bold border border-slate-200 rounded-xl bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Assigned Repair Body Shop</label>
                <input
                  type="text"
                  value={formData.assignedShop}
                  onChange={(e) => setFormData((p) => ({ ...p, assignedShop: e.target.value }))}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
                  placeholder="e.g. Speedy Pro Auto Clinic"
                />
              </div>
            </div>

            {/* Repair Invoice Document Voucher */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-2.5 bg-white border border-slate-200 rounded-xl text-xs">
              <div className="flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <div>
                  <span className="font-bold text-slate-800">Shop Repair Invoice / Estimate File: </span>
                  <span className="font-mono text-slate-600">{formData.repairInvoiceFile || 'No invoice file attached'}</span>
                </div>
              </div>
              <input
                type="text"
                value={formData.repairInvoiceFile}
                onChange={(e) => setFormData((p) => ({ ...p, repairInvoiceFile: e.target.value }))}
                placeholder="voucher_filename.pdf"
                className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg w-full sm:w-56 font-mono"
              />
            </div>
          </div>

          {/* Insurance Claim, Deductible Terms, Driver Charge, Recovery (Requirement 2) */}
          <div className="p-4 bg-blue-50/40 border border-blue-100 rounded-2xl space-y-3.5">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-blue-600" />
              Insurance Claim Link, Deductible Terms & Driver Recovery
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Linked Insurance Policy *</label>
                <select
                  value={formData.linkedPolicyId}
                  onChange={(e) => handlePolicyChange(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white font-medium"
                >
                  <option value="">Select Insurance Policy...</option>
                  {(availablePolicies || []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.insurer} ({p.policyNumber})
                    </option>
                  ))}
                  <option value="Internal Escrow">Direct Fleet Expense (Below Deductible)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Insurance Claim # *</label>
                <input
                  type="text"
                  value={formData.claimNumber}
                  onChange={(e) => setFormData((p) => ({ ...p, claimNumber: e.target.value }))}
                  placeholder="CLM-TRV-882190"
                  className="w-full px-3 py-2 text-xs font-mono font-bold border border-slate-200 rounded-xl bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Deductible Terms *</label>
                <input
                  type="text"
                  value={formData.deductibleTerms}
                  onChange={(e) => setFormData((p) => ({ ...p, deductibleTerms: e.target.value }))}
                  placeholder={`${formatCurrency(500)} Collision Deductible`}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
                  required
                />
              </div>
            </div>

            {/* Financials: Deductible, Driver Charge, Ins Paid, Recovered */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 pt-1">
              <div className="p-2.5 bg-white rounded-xl border border-blue-100 shadow-2xs">
                <label className="block text-[10px] font-bold text-slate-400 uppercase">Policy Deductible ($)</label>
                <input
                  type="number"
                  value={formData.deductibleAmount}
                  onChange={(e) => setFormData((p) => ({ ...p, deductibleAmount: Number(e.target.value) }))}
                  className="w-full mt-1 text-sm font-mono font-extrabold text-slate-800 bg-transparent border-b border-slate-200 focus:outline-none"
                />
              </div>

              <div className="p-2.5 bg-white rounded-xl border border-blue-100 shadow-2xs">
                <label className="block text-[10px] font-bold text-rose-500 uppercase">Driver Charge ($)</label>
                <input
                  type="number"
                  value={formData.driverCharge}
                  onChange={(e) => setFormData((p) => ({ ...p, driverCharge: Number(e.target.value) }))}
                  className="w-full mt-1 text-sm font-mono font-extrabold text-rose-600 bg-transparent border-b border-slate-200 focus:outline-none"
                  title="Deductible or damage charge billed to driver"
                />
              </div>

              <div className="p-2.5 bg-white rounded-xl border border-blue-100 shadow-2xs">
                <label className="block text-[10px] font-bold text-slate-400 uppercase">Insurance Paid ($)</label>
                <input
                  type="number"
                  value={formData.insurancePaid}
                  onChange={(e) => setFormData((p) => ({ ...p, insurancePaid: Number(e.target.value) }))}
                  className="w-full mt-1 text-sm font-mono font-extrabold text-slate-800 bg-transparent border-b border-slate-200 focus:outline-none"
                />
              </div>

              <div className="p-2.5 bg-white rounded-xl border border-blue-100 shadow-2xs">
                <label className="block text-[10px] font-bold text-emerald-600 uppercase">Driver Recovered ($)</label>
                <input
                  type="number"
                  value={formData.driverRecovered}
                  onChange={(e) => setFormData((p) => ({ ...p, driverRecovered: Number(e.target.value) }))}
                  className="w-full mt-1 text-sm font-mono font-extrabold text-emerald-600 bg-transparent border-b border-slate-200 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Resolution Status & Third-Party Info (Requirement 2) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Claim Resolution Status *</label>
              <select
                value={formData.resolutionStatus}
                onChange={(e) => setFormData((p) => ({ ...p, resolutionStatus: e.target.value, status: e.target.value }))}
                className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl bg-white"
              >
                <option value="Open">🔴 Open (Pending Body Shop Estimate)</option>
                <option value="Under Review">🟡 Under Review (Insurance Adjuster Inspection)</option>
                <option value="Repairs In Progress">🔵 Repairs In Progress (Body Shop Dispatched)</option>
                <option value="Settled">🟢 Settled (Repairs Done & Funds Recovered)</option>
                <option value="Disputed">🟣 Disputed (Liability Appeal / Third-Party Contested)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Third-Party Details</label>
              <input
                type="text"
                value={formData.thirdPartyInfo}
                onChange={(e) => setFormData((p) => ({ ...p, thirdPartyInfo: e.target.value }))}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
                placeholder="Third-party vehicle, plate, insurer, and contact"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Resolution & Subrogation Notes</label>
            <textarea
              rows="2"
              value={formData.notes}
              onChange={(e) => setFormData((p) => ({ ...p, notes: e.target.value }))}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
              placeholder="Record adjuster remarks, subrogation status, deposit deductions..."
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#F8FAFC] border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition-all cursor-pointer"
          >
            Save Claim Record
          </button>
        </div>
      </form>
    </Modal>
  );
}
