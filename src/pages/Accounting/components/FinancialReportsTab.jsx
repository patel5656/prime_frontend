import React, { useState, useMemo } from 'react';
import {
  Download,
  Building2,
  TrendingUp,
  Scale,
  Printer
} from 'lucide-react';
import { formatCurrency } from '../../../utils/formatters';
import { exportToCsv } from '../../../utils/exportCsv';

export default function FinancialReportsTab({
  charges = [],
  payables = [],
  invoices = [],
  deposits = [],
  balanceSheetStats = null,
  pendingAR = 0,
  escrowLiability = 0
}) {
  const [reportType, setReportType] = useState('pnl'); // 'pnl' | 'balance_sheet'
  const now = new Date();
  const currentYear = now.getUTCFullYear();
  const currentMonthName = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

  const [dateRange, setDateRange] = useState('All-Time');

  const dateRanges = [
    { value: 'All-Time', label: 'All Active DB Records' },
    { value: 'YTD', label: `Year to Date (${currentYear})` },
    { value: 'This-Month', label: `This Month (${currentMonthName})` },
    { value: 'This-Quarter', label: `Current Quarter (Q${Math.floor(now.getUTCMonth() / 3) + 1} ${currentYear})` },
    { value: 'Last-Year', label: `Fiscal Year ${currentYear - 1}` }
  ];

  const isInDateScope = (dateStr) => {
    if (dateRange === 'All-Time') return true;
    if (!dateStr) return false;
    const t = new Date(dateStr).getTime();
    if (isNaN(t)) return false;

    const y = now.getUTCFullYear();
    const m = now.getUTCMonth();

    if (dateRange === 'This-Month') {
      const start = Date.UTC(y, m, 1, 0, 0, 0, 0);
      const end = Date.UTC(y, m + 1, 0, 23, 59, 59, 999);
      return t >= start && t <= end;
    }
    if (dateRange === 'This-Quarter') {
      const qIdx = Math.floor(m / 3);
      const start = Date.UTC(y, qIdx * 3, 1, 0, 0, 0, 0);
      const end = Date.UTC(y, qIdx * 3 + 3, 0, 23, 59, 59, 999);
      return t >= start && t <= end;
    }
    if (dateRange === 'Last-Year') {
      const start = Date.UTC(y - 1, 0, 1, 0, 0, 0, 0);
      const end = Date.UTC(y - 1, 11, 31, 23, 59, 59, 999);
      return t >= start && t <= end;
    }
    // YTD
    const start = Date.UTC(y, 0, 1, 0, 0, 0, 0);
    const end = Date.UTC(y, 11, 31, 23, 59, 59, 999);
    return t >= start && t <= end;
  };

  const filteredCharges = useMemo(
    () => charges.filter((c) => isInDateScope(c.date) && c.status !== 'Reversed' && c.status !== 'Reversed & Offset'),
    [charges, dateRange]
  );

  const filteredPayables = useMemo(
    () => payables.filter((p) => isInDateScope(p.billDate) && p.status !== 'Rejected'),
    [payables, dateRange]
  );

  // Dynamic Live P&L Breakdown from filtered DB records
  const leaseRevenue = useMemo(
    () => filteredCharges.filter((c) => c.category === 'Weekly Lease').reduce((s, c) => s + Number(c.amount || 0), 0),
    [filteredCharges]
  );

  const mileageRevenue = useMemo(
    () => filteredCharges.filter((c) => c.category === 'Excess Mileage Fee').reduce((s, c) => s + Number(c.amount || 0), 0),
    [filteredCharges]
  );

  const tollRevenue = useMemo(
    () => filteredCharges
      .filter((c) => c.category === 'Toll Charges' || c.category === 'Toll & Fine Re-charge' || (c.category || '').toLowerCase().includes('toll') || (c.category || '').toLowerCase().includes('violation'))
      .reduce((s, c) => s + Number(c.amount || 0), 0),
    [filteredCharges]
  );

  const otherRevenue = useMemo(
    () => filteredCharges
      .filter((c) => {
        const cat = (c.category || '').toLowerCase();
        return c.category !== 'Weekly Lease' && c.category !== 'Excess Mileage Fee' && !cat.includes('toll') && !cat.includes('violation');
      })
      .reduce((s, c) => s + Number(c.amount || 0), 0),
    [filteredCharges]
  );

  const liveTotalRevenue = leaseRevenue + mileageRevenue + tollRevenue + otherRevenue;

  // Direct Fleet CoGS from Database
  const costFuel = useMemo(
    () => filteredPayables
      .filter((p) => (p.category?.toLowerCase().includes('fuel') || p.category?.toLowerCase().includes('parking')))
      .reduce((s, p) => s + Number(p.amount || 0), 0),
    [filteredPayables]
  );

  const costMaintenance = useMemo(
    () => filteredPayables
      .filter((p) => (p.category?.toLowerCase().includes('maint') || p.category?.toLowerCase().includes('repair') || p.category?.toLowerCase().includes('tire') || p.category?.toLowerCase().includes('oil') || p.category?.toLowerCase().includes('tow')))
      .reduce((s, p) => s + Number(p.amount || 0), 0),
    [filteredPayables]
  );

  const costInsurance = useMemo(
    () => filteredPayables
      .filter((p) => p.category?.toLowerCase().includes('insur') || p.category?.toLowerCase().includes('registr'))
      .reduce((s, p) => s + Number(p.amount || 0), 0),
    [filteredPayables]
  );

  const costTolls = useMemo(
    () => filteredPayables
      .filter((p) => p.category?.toLowerCase().includes('toll') || p.category?.toLowerCase().includes('ticket'))
      .reduce((s, p) => s + Number(p.amount || 0), 0),
    [filteredPayables]
  );

  const totalCostOfFleet = costFuel + costMaintenance + costInsurance + costTolls;
  const grossProfit = liveTotalRevenue - totalCostOfFleet;

  // General & Administrative (OpEx)
  const opexSoftware = useMemo(
    () => filteredPayables
      .filter((p) => p.category?.toLowerCase().includes('software') || p.category?.toLowerCase().includes('marketing'))
      .reduce((s, p) => s + Number(p.amount || 0), 0),
    [filteredPayables]
  );

  const opexCleaning = useMemo(
    () => filteredPayables
      .filter((p) => p.category?.toLowerCase().includes('clean'))
      .reduce((s, p) => s + Number(p.amount || 0), 0),
    [filteredPayables]
  );

  const opexOfficeAndOther = useMemo(
    () => filteredPayables
      .filter((p) => {
        const c = (p.category || '').toLowerCase();
        return !c.includes('fuel') && !c.includes('parking') && !c.includes('maint') && !c.includes('repair') && !c.includes('tire') && !c.includes('oil') && !c.includes('tow') && !c.includes('insur') && !c.includes('registr') && !c.includes('toll') && !c.includes('ticket') && !c.includes('software') && !c.includes('marketing') && !c.includes('clean');
      })
      .reduce((s, p) => s + Number(p.amount || 0), 0),
    [filteredPayables]
  );

  const totalOpEx = opexSoftware + opexCleaning + opexOfficeAndOther;
  const liveNetOperatingIncome = liveTotalRevenue - (totalCostOfFleet + totalOpEx);

  // Real Balance Sheet from MySQL stats (zero fabricated fixed offsets)
  const liveOpenAP = useMemo(
    () => payables
      .filter((p) => p.status !== 'Paid' && p.status !== 'Rejected')
      .reduce((s, p) => s + Number(p.amount || 0), 0),
    [payables]
  );

  const netCashOperating = balanceSheetStats?.netCashOperating ?? 0;
  const fleetBookValue = balanceSheetStats?.fleetBookValue ?? 0;
  const vehicleLoanTotal = balanceSheetStats?.vehicleLoanTotal ?? 0;
  const totalCurrentAssets = netCashOperating + pendingAR + escrowLiability;
  const totalAssets = totalCurrentAssets + fleetBookValue;
  const totalCurrentLiabilities = liveOpenAP + escrowLiability;
  const totalLiabilities = totalCurrentLiabilities + vehicleLoanTotal;
  const totalEquity = totalAssets - totalLiabilities;

  const selectedPeriodLabel = dateRanges.find((r) => r.value === dateRange)?.label || dateRange;

  const handleExport = () => {
    if (reportType === 'pnl') {
      exportToCsv('PrimeRoute_Profit_and_Loss_Live', [
        { Section: 'Revenue', LineItem: 'Commercial Fleet Lease Income', Amount: leaseRevenue },
        { Section: 'Revenue', LineItem: 'Excess Mileage Surcharges', Amount: mileageRevenue },
        { Section: 'Revenue', LineItem: 'Toll Administration & Recovery', Amount: tollRevenue },
        { Section: 'Revenue', LineItem: 'Miscellaneous & Accident Re-Charges', Amount: otherRevenue },
        { Section: 'Revenue', LineItem: 'TOTAL OPERATING REVENUE', Amount: liveTotalRevenue },
        { Section: 'Cost of Fleet', LineItem: 'Fleet Fuel & Parking', Amount: costFuel },
        { Section: 'Cost of Fleet', LineItem: 'Maintenance, Repairs & Tires', Amount: costMaintenance },
        { Section: 'Cost of Fleet', LineItem: 'Commercial Insurance & Registration', Amount: costInsurance },
        { Section: 'Cost of Fleet', LineItem: 'Tolls & Violations Direct', Amount: costTolls },
        { Section: 'Cost of Fleet', LineItem: 'TOTAL COST OF FLEET', Amount: totalCostOfFleet },
        { Section: 'Summary', LineItem: 'GROSS PROFIT', Amount: grossProfit },
        { Section: 'OpEx', LineItem: 'Software & Marketing', Amount: opexSoftware },
        { Section: 'OpEx', LineItem: 'Sanitization & Fleet Cleaning', Amount: opexCleaning },
        { Section: 'OpEx', LineItem: 'Office, Bank & General Overhead', Amount: opexOfficeAndOther },
        { Section: 'Summary', LineItem: 'NET OPERATING INCOME (EBITDA)', Amount: liveNetOperatingIncome }
      ]);
    } else {
      exportToCsv('PrimeRoute_Balance_Sheet_Live', [
        { Section: 'Current Assets', LineItem: 'Net Operating Cash Flow (Collections - Paid Opex)', Amount: netCashOperating },
        { Section: 'Current Assets', LineItem: 'Accounts Receivable (Open Invoices AR)', Amount: pendingAR },
        { Section: 'Current Assets', LineItem: 'Customer Deposits Escrow Held', Amount: escrowLiability },
        { Section: 'Fixed Assets', LineItem: 'Vehicle Fleet Purchase Book Value', Amount: fleetBookValue },
        { Section: 'Assets Summary', LineItem: 'TOTAL ASSETS', Amount: totalAssets },
        { Section: 'Current Liabilities', LineItem: 'Accounts Payable (Unpaid Vendor AP)', Amount: liveOpenAP },
        { Section: 'Current Liabilities', LineItem: 'Refundable Security Deposits Held (Account 2100)', Amount: escrowLiability },
        { Section: 'Long-term Liabilities', LineItem: 'Fleet Vehicle Financing Loans (DB)', Amount: vehicleLoanTotal },
        { Section: 'Liabilities Summary', LineItem: 'TOTAL LIABILITIES', Amount: totalLiabilities },
        { Section: 'Equity', LineItem: 'Total Owner / Fleet Equity', Amount: totalEquity }
      ]);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)] overflow-hidden space-y-5 p-5">
      {/* 1. Honest Ledger Source Banner */}
      <div className="p-3.5 bg-blue-50/80 border border-blue-200/90 rounded-xl flex items-center justify-between gap-3 text-xs text-blue-900">
        <div className="flex items-center gap-2.5">
          <Building2 className="w-4 h-4 text-[#075EE8] shrink-0" />
          <span className="font-semibold">
            Real-time operational P&amp;L and Balance Sheet computed directly from your MySQL database (Ledger Entries, Expenses, Invoices, Vehicles).
          </span>
        </div>
        <span className="font-mono text-[11px] font-bold text-[#075EE8] shrink-0 bg-white px-2 py-0.5 rounded-md border border-blue-200">
          Live MySQL Ledger
        </span>
      </div>

      {/* 2. Controls Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-b border-slate-100 pb-3">
        <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1 shadow-2xs">
          <button
            onClick={() => setReportType('pnl')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              reportType === 'pnl'
                ? 'bg-white text-[#075EE8] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" /> Profit &amp; Loss (Income Statement)
          </button>
          <button
            onClick={() => setReportType('balance_sheet')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              reportType === 'balance_sheet'
                ? 'bg-white text-[#075EE8] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Scale className="w-3.5 h-3.5" /> Balance Sheet Summary
          </button>
        </div>

        <div className="flex items-center gap-2">
          {reportType === 'pnl' && (
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#075EE8]/20 focus:border-[#075EE8] font-semibold text-slate-700"
            >
              {dateRanges.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          )}

          <button
            onClick={handleExport}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all cursor-pointer shadow-2xs"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" /> Export CSV
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
      </div>

      {/* 3. REPORT CONTENT: Profit and Loss View */}
      {reportType === 'pnl' && (
        <div className="space-y-6 printable-area">
          <div className="border-b pb-3">
            <h3 className="text-base font-black text-[#071D49]">
              Statement of Operations &amp; Profitability (P&amp;L)
            </h3>
            <p className="text-xs text-slate-500">
              Period: {selectedPeriodLabel} • Basis: Live Database Charges &amp; Payables
            </p>
          </div>

          <div className="space-y-5 text-xs">
            {/* 1. Operating Revenue */}
            <div className="space-y-1.5">
              <div className="flex justify-between font-bold uppercase tracking-wider text-slate-500 border-b pb-1 text-[11px]">
                <span>1. Operating Rental Revenue</span>
                <span>Amount</span>
              </div>
              <div className="space-y-1 pl-3 divide-y divide-slate-100">
                <div className="flex justify-between py-1 text-slate-700">
                  <span>Commercial Fleet Vehicle Lease Income</span>
                  <span className="font-semibold font-mono">{formatCurrency(leaseRevenue)}</span>
                </div>
                <div className="flex justify-between py-1 text-slate-700">
                  <span>Excess Mileage Surcharges</span>
                  <span className="font-semibold font-mono">{formatCurrency(mileageRevenue)}</span>
                </div>
                <div className="flex justify-between py-1 text-slate-700">
                  <span>Toll Administration &amp; Fine Recovery</span>
                  <span className="font-semibold font-mono">{formatCurrency(tollRevenue)}</span>
                </div>
                <div className="flex justify-between py-1 text-slate-700">
                  <span>Accident, Cleaning &amp; Other Charges</span>
                  <span className="font-semibold font-mono">{formatCurrency(otherRevenue)}</span>
                </div>
              </div>
              <div className="flex justify-between font-extrabold text-sm text-[#071D49] bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                <span>Total Operating Revenue</span>
                <span className="font-mono text-[#075EE8]">{formatCurrency(liveTotalRevenue)}</span>
              </div>
            </div>

            {/* 2. Cost of Fleet Operations */}
            <div className="space-y-1.5">
              <div className="flex justify-between font-bold uppercase tracking-wider text-slate-500 border-b pb-1 text-[11px]">
                <span>2. Cost of Fleet Operations (Direct CoGS)</span>
                <span>Amount</span>
              </div>
              <div className="space-y-1 pl-3 divide-y divide-slate-100">
                <div className="flex justify-between py-1 text-slate-700">
                  <span>Fleet Fuel &amp; Parking</span>
                  <span className="font-semibold font-mono">{formatCurrency(costFuel)}</span>
                </div>
                <div className="flex justify-between py-1 text-slate-700">
                  <span>Maintenance, Repairs, Oil &amp; Tires</span>
                  <span className="font-semibold font-mono">{formatCurrency(costMaintenance)}</span>
                </div>
                <div className="flex justify-between py-1 text-slate-700">
                  <span>Commercial Fleet Insurance &amp; Registration</span>
                  <span className="font-semibold font-mono">{formatCurrency(costInsurance)}</span>
                </div>
                <div className="flex justify-between py-1 text-slate-700">
                  <span>Direct Tolls &amp; Citations</span>
                  <span className="font-semibold font-mono">{formatCurrency(costTolls)}</span>
                </div>
              </div>
              <div className="flex justify-between font-extrabold text-sm text-slate-800 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                <span>Total Cost of Fleet Operations</span>
                <span className="font-mono text-rose-600">-{formatCurrency(totalCostOfFleet)}</span>
              </div>
            </div>

            {/* 3. Gross Profit */}
            <div className="flex justify-between font-black text-sm text-[#071D49] bg-blue-50/70 p-3 rounded-xl border border-blue-200">
              <span>Gross Operational Margin</span>
              <span className={`font-mono ${grossProfit < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>{formatCurrency(grossProfit)}</span>
            </div>

            {/* 4. Operating Expenses (OpEx) */}
            <div className="space-y-1.5">
              <div className="flex justify-between font-bold uppercase tracking-wider text-slate-500 border-b pb-1 text-[11px]">
                <span>3. General &amp; Administrative (G&amp;A OpEx)</span>
                <span>Amount</span>
              </div>
              <div className="space-y-1 pl-3 divide-y divide-slate-100">
                <div className="flex justify-between py-1 text-slate-700">
                  <span>Telematics, Software &amp; Marketing</span>
                  <span className="font-semibold font-mono">{formatCurrency(opexSoftware)}</span>
                </div>
                <div className="flex justify-between py-1 text-slate-700">
                  <span>Fleet Cleaning &amp; Sanitization Services</span>
                  <span className="font-semibold font-mono">{formatCurrency(opexCleaning)}</span>
                </div>
                <div className="flex justify-between py-1 text-slate-700">
                  <span>Office, Legal, Bank Fees &amp; Other Overhead</span>
                  <span className="font-semibold font-mono">{formatCurrency(opexOfficeAndOther)}</span>
                </div>
              </div>
              <div className="flex justify-between font-extrabold text-sm text-slate-800 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                <span>Total Operating Expenses</span>
                <span className="font-mono text-rose-600">-{formatCurrency(totalOpEx)}</span>
              </div>
            </div>

            {/* 5. Net Operating Income */}
            <div className={`flex justify-between font-black text-base text-[#071D49] p-4 rounded-2xl border-2 shadow-xs ${
              liveNetOperatingIncome >= 0
                ? 'bg-gradient-to-r from-emerald-50 to-blue-50 border-emerald-300'
                : 'bg-gradient-to-r from-rose-50 to-amber-50 border-rose-200'
            }`}>
              <div>
                <span>Net Operating Income (EBITDA)</span>
                <span className="block text-xs font-normal text-slate-600 font-sans mt-0.5">
                  Computed directly from filtered MySQL records
                </span>
              </div>
              <span className={`font-mono text-lg font-black ${liveNetOperatingIncome < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                {formatCurrency(liveNetOperatingIncome)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 4. REPORT CONTENT: Balance Sheet Summary View */}
      {reportType === 'balance_sheet' && (
        <div className="space-y-6 printable-area">
          <div className="border-b pb-3">
            <h3 className="text-base font-black text-[#071D49]">
              Balance Sheet Statement of Financial Position
            </h3>
            <p className="text-xs text-slate-500">
              As of: {currentMonthName} • Live DB Asset Cost, Cash Flow, AR/AP &amp; Escrow
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            {/* ASSETS COLUMN */}
            <div className="space-y-4">
              <h4 className="font-black uppercase tracking-wider text-[#075EE8] text-sm border-b-2 border-blue-200 pb-1 flex items-center justify-between">
                <span>Assets</span>
                <span>Amount</span>
              </h4>

              <div className="space-y-2">
                <span className="font-bold text-slate-600 uppercase text-[10px] block">Current Assets</span>
                <div className="space-y-1 pl-2 divide-y divide-slate-100">
                  <div className="flex justify-between py-1 text-slate-700">
                    <span>Net Operating Cash Flow (Collections - Paid Opex)</span>
                    <span className={`font-mono font-semibold ${netCashOperating < 0 ? 'text-rose-600' : ''}`}>
                      {formatCurrency(netCashOperating)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 text-slate-700">
                    <span>Accounts Receivable (Open Invoices AR)</span>
                    <span className="font-mono font-semibold">{formatCurrency(pendingAR)}</span>
                  </div>
                  <div className="flex justify-between py-1 text-slate-700">
                    <span>Customer Escrow Security Deposit Funds Held</span>
                    <span className="font-mono font-semibold">{formatCurrency(escrowLiability)}</span>
                  </div>
                </div>
                <div className="flex justify-between font-bold text-slate-800 bg-slate-50 p-2 rounded-lg">
                  <span>Total Current Assets</span>
                  <span className="font-mono">{formatCurrency(totalCurrentAssets)}</span>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <span className="font-bold text-slate-600 uppercase text-[10px] block">Property &amp; Equipment (Fleet DB)</span>
                <div className="space-y-1 pl-2 divide-y divide-slate-100">
                  <div className="flex justify-between py-1 text-slate-700">
                    <span>Commercial Vehicle Fleet (Actual Purchase Basis)</span>
                    <span className="font-mono font-semibold">{formatCurrency(fleetBookValue)}</span>
                  </div>
                </div>
                <div className="flex justify-between font-bold text-slate-800 bg-slate-50 p-2 rounded-lg">
                  <span>Total Fleet Fixed Assets</span>
                  <span className="font-mono">{formatCurrency(fleetBookValue)}</span>
                </div>
              </div>

              <div className="flex justify-between font-black text-sm text-[#071D49] bg-blue-50 p-3 rounded-xl border border-blue-200 mt-4">
                <span>TOTAL ASSETS</span>
                <span className="font-mono text-[#075EE8]">{formatCurrency(totalAssets)}</span>
              </div>
            </div>

            {/* LIABILITIES & EQUITY COLUMN */}
            <div className="space-y-4">
              <h4 className="font-black uppercase tracking-wider text-[#071D49] text-sm border-b-2 border-slate-300 pb-1 flex items-center justify-between">
                <span>Liabilities &amp; Equity</span>
                <span>Amount</span>
              </h4>

              <div className="space-y-2">
                <span className="font-bold text-slate-600 uppercase text-[10px] block">Current Liabilities</span>
                <div className="space-y-1 pl-2 divide-y divide-slate-100">
                  <div className="flex justify-between py-1 text-slate-700">
                    <span>Accounts Payable (Unpaid Vendor AP)</span>
                    <span className="font-mono font-semibold">{formatCurrency(liveOpenAP)}</span>
                  </div>
                  <div className="flex justify-between py-1 text-slate-700 font-semibold bg-amber-50/60 px-1 rounded">
                    <div>
                      <span>Customer Escrow Security Deposits (Account 2100)</span>
                      <span className="block text-[10px] text-amber-800 font-normal">
                        *Excluded from operating revenue
                      </span>
                    </div>
                    <span className="font-mono text-amber-900">{formatCurrency(escrowLiability)}</span>
                  </div>
                </div>
                <div className="flex justify-between font-bold text-slate-800 bg-slate-50 p-2 rounded-lg">
                  <span>Total Current Liabilities</span>
                  <span className="font-mono">{formatCurrency(totalCurrentLiabilities)}</span>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <span className="font-bold text-slate-600 uppercase text-[10px] block">Long-term Debt (Vehicle Financing DB)</span>
                <div className="space-y-1 pl-2 divide-y divide-slate-100">
                  <div className="flex justify-between py-1 text-slate-700">
                    <span>Recorded Vehicle Financing Loans</span>
                    <span className="font-mono font-semibold">{formatCurrency(vehicleLoanTotal)}</span>
                  </div>
                </div>
                <div className="flex justify-between font-bold text-slate-800 bg-slate-50 p-2 rounded-lg">
                  <span>Total Long-term Liabilities</span>
                  <span className="font-mono">{formatCurrency(vehicleLoanTotal)}</span>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <span className="font-bold text-slate-600 uppercase text-[10px] block">Owner&apos;s Equity</span>
                <div className="space-y-1 pl-2 divide-y divide-slate-100">
                  <div className="flex justify-between py-1 text-slate-700">
                    <span>Net Owner / Fleet Equity (Assets - Liabilities)</span>
                    <span className={`font-mono font-semibold ${totalEquity < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {formatCurrency(totalEquity)}
                    </span>
                  </div>
                </div>
                <div className="flex justify-between font-bold text-slate-800 bg-slate-50 p-2 rounded-lg">
                  <span>Total Equity</span>
                  <span className="font-mono">{formatCurrency(totalEquity)}</span>
                </div>
              </div>

              <div className="flex justify-between font-black text-sm text-[#071D49] bg-slate-100 p-3 rounded-xl border border-slate-300 mt-4">
                <span>TOTAL LIABILITIES &amp; EQUITY</span>
                <span className="font-mono text-[#071D49]">{formatCurrency(totalLiabilities + totalEquity)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
