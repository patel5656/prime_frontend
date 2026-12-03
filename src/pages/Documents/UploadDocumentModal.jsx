import React, { useState, useRef, useEffect } from 'react';
import Modal from '../../components/common/Modal';
import {
  UploadCloud,
  Camera,
  CheckCircle2,
  Lock,
  Link2,
  FileText,
  AlertCircle,
  X,
  Loader2
} from 'lucide-react';
import { useRole } from '../../context/RoleContext';
import { useFleet } from '../../context/FleetContext';

const CONTROLLED_TYPES = [
  { value: 'title', label: 'Certificate of Title' },
  { value: 'registration', label: 'Vehicle Registration' },
  { value: 'license', label: 'Driver / Commercial License' },
  { value: 'contract', label: 'Rental / Lease Contract' },
  { value: 'inspection', label: 'Inspection Checklist / DOT' },
  { value: 'receipt', label: 'Expense / Fuel Receipt' },
  { value: 'invoice', label: 'Vendor / Repair Invoice' },
  { value: 'insurance', label: 'Insurance Policy / COI' },
  { value: 'accident record', label: 'Accident / Police Report' },
  { value: 'toll/ticket', label: 'Toll Citation / Violation' },
  { value: 'other', label: 'Other Regulatory / Legal' },
];

export default function UploadDocumentModal({
  isOpen,
  onClose,
  onSave
}) {
  const { activeRole } = useRole();
  const { vehicles = [], drivers = [], rentals = [], accidents = [] } = useFleet();
  const cameraInputRef = useRef(null);

  const defaultExpiry = new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0];

  const [formData, setFormData] = useState({
    name: '',
    type: 'registration',
    recordCategory: 'Vehicle',
    selectedRecordId: '',
    expiryDate: defaultExpiry,
    isPermanent: false,
    version: 'v1.0',
    notes: '',
    isRestricted: false,
    file: null,
    fileName: '',
    fileSize: '',
    fileType: ''
  });

  const [previewThumbUrl, setPreviewThumbUrl] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Reset form cleanly on open
  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
      setIsSubmitting(false);
      setFormData({
        name: '',
        type: 'registration',
        recordCategory: vehicles.length > 0 ? 'Vehicle' : 'General',
        selectedRecordId: vehicles?.[0]?.dbId || vehicles?.[0]?.id || '',
        expiryDate: defaultExpiry,
        isPermanent: false,
        version: 'v1.0',
        notes: '',
        isRestricted: false,
        file: null,
        fileName: '',
        fileSize: '',
        fileType: ''
      });
      setPreviewThumbUrl(null);
    }
  }, [isOpen, vehicles]);

  // Clean up image preview URL
  useEffect(() => {
    return () => {
      if (previewThumbUrl) URL.revokeObjectURL(previewThumbUrl);
    };
  }, [previewThumbUrl]);

  const applySelectedFile = (file) => {
    if (!file) return;
    setErrorMsg('');
    if (previewThumbUrl) {
      URL.revokeObjectURL(previewThumbUrl);
      setPreviewThumbUrl(null);
    }

    const extension = file.name.split('.').pop()?.toUpperCase() || 'FILE';
    const sizeLabel = file.size < 1024 * 1024
      ? `${Math.max(1, Math.round(file.size / 1024))} KB`
      : `${(file.size / (1024 * 1024)).toFixed(2)} MB`;

    if (file.type && file.type.startsWith('image/')) {
      setPreviewThumbUrl(URL.createObjectURL(file));
    }

    setFormData((prev) => ({
      ...prev,
      file,
      fileName: file.name,
      fileSize: sizeLabel,
      fileType: extension,
      name: prev.name || file.name.replace(/\.[^/.]+$/, '')
    }));
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      applySelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files[0]) {
      applySelectedFile(e.target.files[0]);
    }
  };

  const clearSelectedFile = () => {
    if (previewThumbUrl) URL.revokeObjectURL(previewThumbUrl);
    setPreviewThumbUrl(null);
    setFormData((p) => ({
      ...p,
      file: null,
      fileName: '',
      fileSize: '',
      fileType: ''
    }));
  };

  const getLinkedRecordInfo = () => {
    const { recordCategory, selectedRecordId } = formData;
    if (recordCategory === 'Vehicle') {
      const v = (vehicles || []).find((item) => String(item.dbId || item.id) === String(selectedRecordId) || item.plate === selectedRecordId) || vehicles?.[0];
      if (v) {
        const vName = v.name || `${v.make || ''} ${v.model || ''}`.trim();
        return {
          type: 'vehicle',
          id: v.dbId || v.id,
          name: `${vName} (${v.plate})`,
          formatted: `Vehicle: ${vName} (${v.plate})`
        };
      }
    }
    if (recordCategory === 'Driver') {
      const d = (drivers || []).find((item) => String(item.rawId || item.id) === String(selectedRecordId)) || drivers?.[0];
      if (d) {
        const dName = d.name || `${d.first_name || ''} ${d.last_name || ''}`.trim();
        return {
          type: 'driver',
          id: d.rawId || d.id,
          name: dName,
          formatted: `Driver: ${dName}`
        };
      }
    }
    if (recordCategory === 'Contract') {
      const r = (rentals || []).find((item) => String(item.rawId || item.id) === String(selectedRecordId) || item.contractNumber === selectedRecordId) || rentals?.[0];
      if (r) {
        return {
          type: 'rental',
          id: r.rawId || r.id,
          name: `Contract ${r.contractNumber || r.id}`,
          formatted: `Contract: ${r.contractNumber || r.id} (${r.customer || r.driver || 'Driver'})`
        };
      }
    }
    if (recordCategory === 'Claim') {
      const acc = (accidents || []).find((item) => String(item.id) === String(selectedRecordId) || item.claimNumber === selectedRecordId) || accidents?.[0];
      if (acc) {
        return {
          type: 'claim',
          id: acc.claimNumber || acc.id,
          name: `Claim ${acc.claimNumber || acc.id}`,
          formatted: `Claim: ${acc.claimNumber || acc.id} – ${acc.vehicle || 'Vehicle'}`
        };
      }
    }
    return {
      type: 'general',
      id: selectedRecordId || 'GEN-FLEET',
      name: 'General Fleet Operations',
      formatted: 'General Fleet Operations Hub'
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.file) {
      setErrorMsg('Please select or capture a real file (PDF, JPG, PNG, DOC, DOCX) before uploading.');
      return;
    }

    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const linked = getLinkedRecordInfo();
      await onSave({
        file: formData.file,
        name: formData.name,
        type: formData.type,
        category: CONTROLLED_TYPES.find((t) => t.value === formData.type)?.label || 'General Document',
        linkedRecord: linked,
        relatedTo: linked.formatted,
        expiryDate: formData.isPermanent ? null : formData.expiryDate,
        version: formData.version || 'v1.0',
        notes: formData.notes,
        isRestricted: formData.isRestricted
      });
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Upload failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Upload Fleet Document"
      subtitle="Upload official PDFs, images, titles, registrations, CDLs, contracts, or insurance policies"
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
        <div className="p-6 space-y-5 overflow-y-auto max-h-[calc(85vh-140px)]">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Drag and Drop Zone & Mobile Camera Capture */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">
              Document File Upload (Drag &amp; Drop or Mobile Camera) *
            </label>

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-5 text-center transition-all ${
                isDragging
                  ? 'border-blue-500 bg-blue-50/60 scale-[1.01]'
                  : formData.file
                  ? 'border-emerald-400 bg-emerald-50/40'
                  : 'border-slate-200 hover:border-blue-400 bg-slate-50/50'
              }`}
            >
              {formData.file ? (
                <div className="space-y-2">
                  {previewThumbUrl ? (
                    <div className="relative w-36 h-24 mx-auto rounded-xl overflow-hidden border border-emerald-300 shadow-sm">
                      <img src={previewThumbUrl} alt={formData.fileName} className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <FileText className="w-9 h-9 text-emerald-600 mx-auto" />
                  )}
                  <div className="flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <p className="text-xs font-bold text-slate-800 truncate max-w-[260px]">{formData.fileName}</p>
                    <button
                      type="button"
                      onClick={clearSelectedFile}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded-full hover:bg-rose-50 cursor-pointer"
                      title="Remove selected file"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 font-mono">{formData.fileSize} • {formData.fileType}</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <UploadCloud className="w-8 h-8 text-slate-400 mx-auto" />
                  <div>
                    <p className="text-xs font-bold text-slate-700">
                      Drag and drop your file here, or{' '}
                      <label className="text-blue-600 hover:underline cursor-pointer">
                        browse files
                        <input
                          type="file"
                          onChange={handleFileSelect}
                          className="hidden"
                          accept=".pdf,.docx,.doc,.jpg,.jpeg,.png,.webp"
                        />
                      </label>
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Supports PDF, Word, JPG, PNG, WEBP up to 15 MB
                    </p>
                  </div>
                </div>
              )}

              {/* Mobile Camera Trigger */}
              <div className="pt-3 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="px-3.5 py-1.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl shadow-2xs transition-all inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5 text-blue-600" />
                  Capture Photo
                </button>
                <input
                  type="file"
                  ref={cameraInputRef}
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </div>
            </div>
          </div>

          {/* Document Title & Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Document Name / Title *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. NY Commercial DMV Registration"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 bg-white"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Document Type *
              </label>
              <select
                value={formData.type}
                onChange={(e) => setFormData((p) => ({ ...p, type: e.target.value }))}
                className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 bg-white"
                required
              >
                {CONTROLLED_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label} ({t.value})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Link-to-Record Selector */}
          <div className="p-4 bg-blue-50/40 border border-blue-100 rounded-2xl space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-blue-600" />
              Link to Fleet Asset / Entity Record *
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Entity Category
                </label>
                <select
                  value={formData.recordCategory}
                  onChange={(e) => {
                    const cat = e.target.value;
                    let defaultId = 'GEN-FLEET';
                    if (cat === 'Vehicle') defaultId = vehicles?.[0]?.dbId || vehicles?.[0]?.id || '';
                    if (cat === 'Driver') defaultId = drivers?.[0]?.rawId || drivers?.[0]?.id || '';
                    if (cat === 'Contract') defaultId = rentals?.[0]?.rawId || rentals?.[0]?.id || '';
                    if (cat === 'Claim') defaultId = accidents?.[0]?.claimNumber || accidents?.[0]?.id || '';

                    setFormData((p) => ({
                      ...p,
                      recordCategory: cat,
                      selectedRecordId: defaultId
                    }));
                  }}
                  className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl bg-white"
                >
                  <option value="Vehicle">Vehicle</option>
                  <option value="Driver">Driver</option>
                  <option value="Contract">Rental / Lease Contract</option>
                  <option value="Claim">Accident &amp; Insurance Claim</option>
                  <option value="General">General Fleet / Facility</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Specific Record Subject
                </label>
                <select
                  value={formData.selectedRecordId}
                  onChange={(e) => setFormData((p) => ({ ...p, selectedRecordId: e.target.value }))}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white font-medium"
                >
                  {formData.recordCategory === 'Vehicle' &&
                    (vehicles || []).map((v) => (
                      <option key={v.dbId || v.id} value={v.dbId || v.id}>
                        {v.name || `${v.make || ''} ${v.model || ''}`.trim()} ({v.plate})
                      </option>
                    ))}
                  {formData.recordCategory === 'Driver' &&
                    (drivers || []).map((d) => (
                      <option key={d.rawId || d.id} value={d.rawId || d.id}>
                        {d.name || `${d.first_name || ''} ${d.last_name || ''}`.trim()}
                      </option>
                    ))}
                  {formData.recordCategory === 'Contract' &&
                    (rentals || []).map((r) => (
                      <option key={r.rawId || r.id} value={r.rawId || r.id}>
                        {r.contractNumber || r.id} – {r.customer || r.driver}
                      </option>
                    ))}
                  {formData.recordCategory === 'Claim' &&
                    (accidents || []).map((acc) => (
                      <option key={acc.id} value={acc.claimNumber || acc.id}>
                        {acc.claimNumber || acc.id} – {acc.vehicle}
                      </option>
                    ))}
                  {formData.recordCategory === 'General' && (
                    <>
                      <option value="FAC-HUB-01">Fleet Operations Hub</option>
                      <option value="FAC-STAGING-02">Main Depot Staging Facility</option>
                      <option value="CORP-LEGAL-03">Corporate Holding &amp; Legal</option>
                    </>
                  )}
                </select>
              </div>
            </div>
          </div>

          {/* Expiration Date & Version */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Expiration Date
              </label>
              <input
                type="date"
                disabled={formData.isPermanent}
                value={formData.expiryDate}
                onChange={(e) => setFormData((p) => ({ ...p, expiryDate: e.target.value }))}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white disabled:bg-slate-100 disabled:text-slate-400"
              />
              <label className="flex items-center gap-1.5 mt-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isPermanent}
                  onChange={(e) => setFormData((p) => ({ ...p, isPermanent: e.target.checked }))}
                  className="w-3.5 h-3.5 text-blue-600 rounded"
                />
                <span className="text-[11px] text-slate-500 font-semibold">No Expiration (Permanent)</span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Version Tag
              </label>
              <input
                type="text"
                value={formData.version}
                onChange={(e) => setFormData((p) => ({ ...p, version: e.target.value }))}
                placeholder="v1.0"
                className="w-full px-3 py-2 text-xs font-mono font-bold border border-slate-200 rounded-xl bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Uploaded By
              </label>
              <input
                type="text"
                value={activeRole?.name || 'Current Staff'}
                readOnly
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-100 text-slate-600 font-semibold cursor-not-allowed"
              />
            </div>
          </div>

          {/* Restricted Document Access Control */}
          <div className="p-3.5 bg-amber-50/60 border border-amber-200 rounded-2xl flex items-start gap-3">
            <input
              type="checkbox"
              id="isRestricted"
              checked={formData.isRestricted}
              onChange={(e) => setFormData((p) => ({ ...p, isRestricted: e.target.checked }))}
              className="w-4 h-4 text-amber-600 rounded border-amber-300 focus:ring-amber-500 mt-0.5"
            />
            <div className="text-xs">
              <label htmlFor="isRestricted" className="font-bold text-amber-900 cursor-pointer flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-amber-700" />
                Restricted / Confidential Document (Lock State)
              </label>
              <p className="text-[11px] text-amber-800 mt-0.5 leading-relaxed">
                When enabled, only authorized Owner / Secondary Admin / Finance roles can preview or download this file.
              </p>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Version Changelog &amp; Metadata Notes
            </label>
            <textarea
              rows="2"
              value={formData.notes}
              onChange={(e) => setFormData((p) => ({ ...p, notes: e.target.value }))}
              placeholder="e.g. Certified copy received from county clerk."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-[#F8FAFC] border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !formData.file}
            className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-60 inline-flex items-center gap-1.5"
          >
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {isSubmitting ? 'Uploading...' : 'Upload Document'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
