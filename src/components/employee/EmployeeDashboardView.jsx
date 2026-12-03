import React from 'react';
import {
  FileText,
  CarFront,
  Calendar,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  User,
  MapPin,
  Fuel,
  Gauge,
  Phone,
  FileCheck
} from 'lucide-react';
import { useRole } from '../../context/RoleContext';
import { useFleet } from '../../context/FleetContext';
import StatusBadge from '../common/StatusBadge';

export default function EmployeeDashboardView({ onNavigate }) {
  const { activeRole, paperworkData } = useRole();
  const { vehicles, drivers, rentals, inspections } = useFleet();

  const currentUser = (() => {
    try {
      const raw = localStorage.getItem('primeroute_current_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const empEmail = (currentUser?.email || paperworkData?.personal?.email || activeRole?.email || '').toLowerCase();
  const empName = (currentUser?.name || activeRole?.fullName || '').trim();
  const matchedDriver = drivers.find(
    (d) =>
      (empEmail && (d.email || '').toLowerCase() === empEmail) ||
      (empName && (d.name || '').toLowerCase() === empName.toLowerCase())
  ) || null;

  const activeRental = rentals.find(
    (r) =>
      String(r.status || '').toLowerCase() === 'active' &&
      matchedDriver &&
      (String(r.driverId) === String(matchedDriver.id) || (r.driver || '').toLowerCase() === (matchedDriver.name || '').toLowerCase())
  ) || null;

  const assignedVehicle = activeRental
    ? vehicles.find((v) => String(v.id) === String(activeRental.vehicleId) || v.plate === activeRental.plate)
    : vehicles.find((v) => matchedDriver && (v.driver || '').toLowerCase() === (matchedDriver.name || '').toLowerCase()) || null;

  const myInspectionsCount = matchedDriver
    ? inspections.filter((i) => (i.driver || '').toLowerCase() === (matchedDriver.name || '').toLowerCase()).length
    : inspections.length;

  const empIdLabel = paperworkData?.employment?.employeeId || (currentUser?.id ? `USR-${currentUser.id}` : '—');
  const deptLabel = paperworkData?.employment?.department || activeRole?.title || 'Fleet Operations';

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Approved':
        return <StatusBadge status="Approved" />;
      case 'Pending Review':
        return <StatusBadge status="Pending Review" />;
      case 'Draft':
        return <StatusBadge status="Draft" />;
      case 'Rejected':
        return <StatusBadge status="Rejected" />;
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            Action Required
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Greeting */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-[0_2px_10px_rgba(7,29,73,0.03)]">
        <div className="flex items-center gap-4">
          <img
            src={activeRole.avatar}
            alt={activeRole.fullName}
            onError={(e) => { e.currentTarget.src = '/placeholders/avatar-default.svg'; }}
            className="w-16 h-16 rounded-2xl object-cover ring-4 ring-blue-50 shadow-md"
          />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-[#0A1E42] tracking-tight">
                Welcome back, {activeRole.fullName}!
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-[#075EE8] border border-blue-200">
                {activeRole.title}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Account ID: <strong className="text-slate-700 font-mono">{empIdLabel}</strong> • Role: {deptLabel}
            </p>
          </div>
        </div>

        <button
          onClick={() => onNavigate('employee-paperwork')}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#075EE8] hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all active:scale-95"
        >
          <FileCheck className="w-4 h-4" />
          My Onboarding Paperwork
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* High-Priority Paperwork Status Banner */}
      <div className="bg-gradient-to-r from-blue-50 via-indigo-50/50 to-slate-50 p-5 rounded-3xl border border-blue-200/80 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-[#075EE8] text-white rounded-2xl shadow-sm shrink-0">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="text-base font-bold text-[#0A1E42]">
                Employee Onboarding &amp; Compliance Paperwork
              </h3>
              {getStatusBadge(paperworkData.status)}
            </div>
            <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
              {paperworkData.status === 'Approved'
                ? 'Your paperwork has been reviewed and verified by the compliance department. Your credentials and certifications are active.'
                : paperworkData.status === 'Pending Review'
                ? 'Your paperwork has been submitted and is currently being reviewed by operations management. We will notify you once approved.'
                : 'All PrimeRoute fleet drivers and staff must complete personal information, upload required documents (ID, License, Tax Form), and sign safety policies before commencing routes.'}
            </p>
          </div>
        </div>

        <button
          onClick={() => onNavigate('employee-paperwork')}
          className="px-4 py-2 rounded-xl bg-white hover:bg-blue-50 text-[#075EE8] border border-blue-200 font-bold text-xs shadow-xs transition-colors shrink-0 flex items-center gap-1.5"
        >
          {paperworkData.status === 'Approved' ? 'View Submitted Documents' : 'Open Paperwork Form'}
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Main Grid: Assigned Vehicle & Shift Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Assigned Vehicle Card */}
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-100 shadow-[0_2px_10px_rgba(7,29,73,0.03)] space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">Current Assignment</span>
              <h3 className="text-lg font-bold text-[#0A1E42] mt-0.5">Assigned Fleet Vehicle</h3>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-1.5 ${
              assignedVehicle
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}>
              <span className={`w-2 h-2 rounded-full ${assignedVehicle ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
              {assignedVehicle ? 'Active Assignment' : 'No Active Assignment'}
            </span>
          </div>

          {assignedVehicle ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="sm:col-span-1">
                <img
                  src={assignedVehicle.image || '/placeholders/vehicle-default.svg'}
                  alt={assignedVehicle.name}
                  onError={(e) => { e.currentTarget.src = '/placeholders/vehicle-default.svg'; }}
                  className="w-full h-32 rounded-xl object-cover shadow-xs"
                />
              </div>
              <div className="sm:col-span-2 space-y-2">
                <div className="flex items-baseline justify-between">
                  <h4 className="text-base font-bold text-[#0A1E42]">
                    {assignedVehicle.year ? `${assignedVehicle.year} ` : ''}{assignedVehicle.name}
                  </h4>
                  <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 font-mono text-xs font-bold text-slate-700">
                    {assignedVehicle.plate || '—'}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  VIN: {assignedVehicle.vin || '—'} • Type: {assignedVehicle.type || 'Fleet Unit'}
                </p>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/60 text-xs">
                  <div>
                    <span className="text-[11px] text-slate-400 block">Odometer</span>
                    <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                      <Gauge className="w-3.5 h-3.5 text-blue-600" />
                      {assignedVehicle.mileage || '0 mi'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 block">Fuel Type</span>
                    <span className="font-bold text-emerald-700 flex items-center gap-1 mt-0.5">
                      <Fuel className="w-3.5 h-3.5 text-emerald-600" />
                      {assignedVehicle.fuel || 'Gasoline'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 block">Hub / Depot</span>
                    <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      {assignedVehicle.depotLocation || assignedVehicle.location || 'Unassigned'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 text-center space-y-1">
              <CarFront className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-xs font-bold text-[#0A1E42]">No Fleet Vehicle Currently Assigned</p>
              <p className="text-[11px] text-slate-500">
                When dispatch assigns an active rental or fleet unit to {empName || 'your account'}, live details will appear here automatically.
              </p>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <div className="text-xs text-slate-500 flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              Depot: {assignedVehicle?.depotLocation || assignedVehicle?.location || 'Assigned Upon Dispatch'}
            </div>
            <button
              onClick={() => onNavigate('inspections')}
              className="text-xs font-bold text-[#075EE8] hover:underline flex items-center gap-1 cursor-pointer"
            >
              Start Pre-Trip Inspection →
            </button>
          </div>
        </div>

        {/* Live Account & Fleet Summary */}
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-[0_2px_10px_rgba(7,29,73,0.03)] space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-[#0A1E42]">Live Operations Summary</h3>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
              DB Synced
            </span>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-100 text-blue-700 rounded-lg">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#0A1E42]">Onboarding Status</p>
                  <p className="text-[11px] text-slate-500">Paperwork verification</p>
                </div>
              </div>
              <span className="text-xs font-black text-blue-600">{paperworkData.status || 'Not Started'}</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-100 text-emerald-700 rounded-lg">
                  <CarFront className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#0A1E42]">Fleet Units Available</p>
                  <p className="text-[11px] text-slate-500">Live MySQL registry</p>
                </div>
              </div>
              <span className="text-base font-black text-slate-800 font-mono">
                {vehicles.filter((v) => v.status === 'Available').length}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-purple-100 text-purple-700 rounded-lg">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#0A1E42]">Recorded Inspections</p>
                  <p className="text-[11px] text-slate-500">Logged in database</p>
                </div>
              </div>
              <span className="text-base font-black text-slate-800 font-mono">{myInspectionsCount}</span>
            </div>
          </div>

          <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-100 text-xs text-slate-600">
            <strong className="text-[#075EE8] block mb-0.5">Operations Manager:</strong>
            {paperworkData?.employment?.assignedManager || 'Fleet Operations Administration'}
          </div>
        </div>
      </div>
    </div>
  );
}

