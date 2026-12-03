import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  Download,
  Printer,
  Calendar,
  Car,
  Users,
  DollarSign,
  Layers,
  Wrench,
  Receipt,
  Folders,
  KeyRound,
  Briefcase,
  FileSpreadsheet,
  FileText,
  Clock,
  Loader2
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import { exportToCsv } from '../../utils/exportCsv';
import { formatCurrency, formatDate, getCurrencySymbol } from '../../utils/formatters';
import Can from '../../auth/Can';
import { reportsApi } from '../../api';

const PRIMARY_TABS = [
  { id: 'overview', label: 'Executive Overview', icon: BarChart3 },
  { id: 'vehicles', label: 'Vehicles & Utilization', icon: Car },
  { id: 'financial', label: 'Financial Statements (P&L)', icon: DollarSign },
  { id: 'maintenance', label: 'Maintenance & Service', icon: Wrench },
  { id: 'more', label: 'Specialized Reports', icon: Layers },
];

const MORE_REPORT_TYPES = [
  { id: 'drivers', label: 'Driver Statements', icon: Users },
  { id: 'receivables_payables', label: 'Receivables & Payables (AR/AP)', icon: DollarSign },
  { id: 'tolls_tickets', label: 'Tolls & Violations Reconciliation', icon: Receipt },
  { id: 'document_expiry', label: 'Document Expiration Schedule', icon: Folders },
  { id: 'contract_expiry', label: 'Lease Contract Expiration', icon: KeyRound },
  { id: 'vendor_spending', label: 'Vendor & Supplier Spending', icon: Briefcase },
];

const EMPTY_REPORTS_STATE = {
  dateRangeLabel: '',
  vehicleOptions: [],
  summary: {
    totalVehicles: 0,
    activeRentals: 0,
    availableVehicles: 0,
    maintenanceVehicles: 0,
    utilizationRate: 0,
    totalRevenue: 0,
    rentalAndOtherRevenue: 0,
    tollRevenue: 0,
    totalExpenses: 0,
    maintenanceExpensesTotal: 0,
    operationsExpensesTotal: 0,
    netProfit: 0,
    operatingMargin: '0.0',
    realAR: 0,
    realAP: 0,
    fleetBookValue: 0,
    netCashOperating: 0,
    depositEscrowLiability: 0
  },
  monthlyReportData: [],
  profitabilityData: [],
  expenseDonutData: [],
  maintenanceReportData: [],
  arAgingData: [],
  driverStatementsData: [],
  tollsSummaryData: [],
  documentExpiryData: [],
  contractExpiryData: [],
  vendorSpendingData: []
};

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [moreReportType, setMoreReportType] = useState('drivers');

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonthLabel = now.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  const currentQuarterLabel = `Q${Math.floor(now.getMonth() / 3) + 1} ${currentYear}`;

  // Filters state
  const [dateFilter, setDateFilter] = useState('YTD');
  const [selectedVehicle, setSelectedVehicle] = useState('All');

  // Live Database Reports State
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [reportData, setReportData] = useState(EMPTY_REPORTS_STATE);
  const [, setCurrencyTick] = useState(0);

  useEffect(() => {
    const onCurChange = () => setCurrencyTick((t) => t + 1);
    window.addEventListener('primeroute_currency_changed', onCurChange);
    return () => window.removeEventListener('primeroute_currency_changed', onCurChange);
  }, []);

  useEffect(() => {
    let isMounted = true;
    async function loadReports() {
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const data = await reportsApi.getReportsData({
          dateRange: dateFilter,
          vehicleId: selectedVehicle
        });
        if (isMounted && data) {
          setReportData(data);
        }
      } catch (err) {
        console.error('Failed to load live reports from DB:', err);
        if (isMounted) setErrorMsg(err.message || 'Failed to load live database reports.');
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    loadReports();
    return () => {
      isMounted = false;
    };
  }, [dateFilter, selectedVehicle]);

  const currencySymbol = getCurrencySymbol();
  const summary = reportData.summary || EMPTY_REPORTS_STATE.summary;
  const vehicleOptions = reportData.vehicleOptions || [];
  const monthlyReportData = reportData.monthlyReportData || [];
  const profitabilityData = reportData.profitabilityData || [];
  const expenseDonutData = reportData.expenseDonutData || [];
  const maintenanceReportData = reportData.maintenanceReportData || [];
  const arAgingData = reportData.arAgingData || [];
  const driverStatementsData = reportData.driverStatementsData || [];
  const tollsSummaryData = reportData.tollsSummaryData || [];
  const documentExpiryData = reportData.documentExpiryData || [];
  const contractExpiryData = reportData.contractExpiryData || [];
  const vendorSpendingData = reportData.vendorSpendingData || [];

  const totalVehiclesCount = summary.totalVehicles || 0;
  const activeRentalsCount = summary.activeRentals || 0;
  const availableVehiclesCount = summary.availableVehicles || 0;
  const maintenanceVehiclesCount = summary.maintenanceVehicles || 0;
  const realUtilization = summary.utilizationRate || 0;
  const realRevenue = summary.totalRevenue || 0;
  const realExpenses = summary.totalExpenses || 0;
  const realNetProfit = summary.netProfit || 0;
  const operatingMargin = summary.operatingMargin || '0.0';
  const realAR = summary.realAR || 0;
  const realAP = summary.realAP || 0;
  const fleetBookValue = summary.fleetBookValue || 0;
  const netCashOperating = summary.netCashOperating || 0;
  const depositEscrowLiability = summary.depositEscrowLiability || 0;
  const totalAssets = fleetBookValue + netCashOperating + realAR;
  const totalLiabilities = depositEscrowLiability + realAP;
  const totalOwnerEquity = totalAssets - totalLiabilities;

  const getExportDataset = () => {
    let filename = `PrimeRoute_${activeTab}_Report`;
    let rows = [];

    if (activeTab === 'overview' || activeTab === 'financial') {
      filename = 'PrimeRoute_PnL_Financial_Statement';
      rows = monthlyReportData;
    } else if (activeTab === 'vehicles') {
      filename = 'PrimeRoute_Vehicle_Profitability_Report';
      rows = profitabilityData;
    } else if (activeTab === 'maintenance') {
      filename = 'PrimeRoute_Maintenance_Report';
      rows = maintenanceReportData;
    } else if (activeTab === 'more') {
      if (moreReportType === 'drivers') {
        filename = 'PrimeRoute_Driver_Statements';
        rows = driverStatementsData;
      } else if (moreReportType === 'receivables_payables') {
        filename = 'PrimeRoute_AR_AP_Aging_Report';
        rows = arAgingData;
      } else if (moreReportType === 'tolls_tickets') {
        filename = 'PrimeRoute_Tolls_Violations_Report';
        rows = tollsSummaryData;
      } else if (moreReportType === 'document_expiry') {
        filename = 'PrimeRoute_Document_Expiry_Schedule';
        rows = documentExpiryData;
      } else if (moreReportType === 'contract_expiry') {
        filename = 'PrimeRoute_Contract_Expiry_Pipeline';
        rows = contractExpiryData;
      } else if (moreReportType === 'vendor_spending') {
        filename = 'PrimeRoute_Vendor_Spending_Report';
        rows = vendorSpendingData;
      }
    }
    return { filename, rows };
  };

  // Export CSV Handler
  const handleExportCsv = () => {
    const { filename, rows } = getExportDataset();
    const exportRows = rows && rows.length > 0 ? rows : [{ Status: 'No data records found for selected filter' }];
    exportToCsv(filename, exportRows);
  };

  // Export Excel Spreadsheet (.xls format with UTF-8 BOM for Microsoft Excel)
  const handleExportExcel = () => {
    const { filename, rows } = getExportDataset();
    const exportRows = rows && rows.length > 0 ? rows : [{ Status: 'No records found for current filter' }];
    const separator = '\t';
    const keys = Object.keys(exportRows[0]);
    const tsvContent =
      '\uFEFF' +
      keys.join(separator) +
      '\r\n' +
      exportRows
        .map((r) =>
          keys
            .map((k) => (r[k] !== undefined && r[k] !== null ? String(r[k]).replace(/\t/g, ' ') : ''))
            .join(separator)
        )
        .join('\r\n');

    const blob = new Blob([tsvContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const link = document.createElement('a');
    const cleanFilename = filename.endsWith('.xls') ? filename : `${filename}.xls`;
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', cleanFilename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Export PDF Handler (Browser Print / Save As PDF with clean document title)
  const handleExportPdf = () => {
    const prevTitle = document.title;
    document.title = `PrimeRoute_${activeTab.toUpperCase()}_REPORT`;
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 1000);
  };

  const formatAxisCurrency = (v) => {
    if (v === 0) return `${currencySymbol}0`;
    if (Math.abs(v) >= 1000) return `${currencySymbol}${Math.round(v / 100) / 10}k`;
    return `${currencySymbol}${v}`;
  };

  return (
    <div className="space-y-6 animate-slide-up duration-300">
      {/* Print Specific CSS Rules */}
      <style>{`
        @media print {
          nav, aside, header, .no-print, button, input, select {
            display: none !important;
          }
          body {
            background: white !important;
            color: black !important;
          }
          .print-area {
            display: block !important;
            width: 100% !important;
          }
        }
      `}</style>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-black text-[#0A1E42] tracking-tight flex items-center gap-2.5">
            <BarChart3 className="w-7 h-7 text-[#075EE8]" />
            Executive Reports &amp; Financial Telemetry
            {isLoading && <Loader2 className="w-4 h-4 animate-spin text-[#075EE8]" />}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Audited P&amp;L, balance sheet, vehicle profitability, driver statements, and compliance analytics (Live Database)
          </p>
        </div>

        {/* Action Controls & Export Buttons */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs transition-all active:scale-95 cursor-pointer"
            title="Print Executive Report"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span>Print View</span>
          </button>

          <Can module="reports" do="export">
            <div className="flex items-center gap-1.5">
              <button
                onClick={handleExportCsv}
                className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs transition-all active:scale-95 cursor-pointer"
                title="Export to CSV"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>CSV</span>
              </button>

              <button
                onClick={handleExportExcel}
                className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-bold text-emerald-800 hover:bg-emerald-100 shadow-2xs transition-all active:scale-95 cursor-pointer"
                title="Export to Excel Spreadsheet"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                <span>Excel</span>
              </button>

              <button
                onClick={handleExportPdf}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all active:scale-95 cursor-pointer"
                title="Export / Print PDF"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Export PDF</span>
              </button>
            </div>
          </Can>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      {/* KPI Stats - Loaded from Live Database */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={TrendingUp}
          label={`Total Fleet Revenue (${reportData.dateRangeLabel || 'YTD'})`}
          value={formatCurrency(realRevenue)}
          change={activeRentalsCount > 0 ? `${activeRentalsCount} Active Contract${activeRentalsCount > 1 ? 's' : ''}` : 'No active contracts'}
          isPositive={realRevenue > 0}
          color="blue"
        />
        <StatCard
          icon={DollarSign}
          label="Operating Net Profit (EBITDA)"
          value={formatCurrency(realNetProfit)}
          change={`${operatingMargin}% Operating Margin`}
          isPositive={realNetProfit >= 0}
          color="emerald"
        />
        <StatCard
          icon={Car}
          label="Fleet Asset Utilization"
          value={`${realUtilization}%`}
          change={`${activeRentalsCount} Active / ${totalVehiclesCount} Fleet Assets`}
          isPositive={realUtilization > 50}
          color="indigo"
        />
        <StatCard
          icon={Clock}
          label="AR / AP Aging Balance"
          value={`${formatCurrency(realAR)} AR`}
          change={`${formatCurrency(realAP)} Vendor AP`}
          isPositive={realAR === 0}
          color="amber"
        />
      </div>

      {/* Primary Category Tabs & Filter Controls */}
      <div className="bg-white rounded-2xl p-1.5 border border-slate-200/80 shadow-2xs flex items-center justify-between gap-2 overflow-x-auto no-scrollbar no-print">
        <div className="flex items-center gap-1 shrink-0">
          {PRIMARY_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#075EE8] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Filter Controls: Vehicle & Date Selectors */}
        <div className="flex items-center gap-2 shrink-0 border-l border-slate-200/80 pl-2.5">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/70 px-2.5 py-1.5 rounded-xl hover:bg-slate-100/80 transition-colors">
            <Car className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={selectedVehicle}
              onChange={(e) => setSelectedVehicle(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
              title="Filter by Vehicle"
            >
              <option value="All">All Vehicles ({vehicleOptions.length} Fleet Assets)</option>
              {vehicleOptions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/70 px-2.5 py-1.5 rounded-xl hover:bg-slate-100/80 transition-colors">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
              title="Date Range"
            >
              <option value="YTD">Year to Date ({currentYear})</option>
              <option value="This-Month">This Month ({currentMonthLabel})</option>
              <option value="This-Quarter">Current Quarter ({currentQuarterLabel})</option>
              <option value="Last-30">Last 30 Days</option>
              <option value="Last-Year">Full Year {currentYear - 1}</option>
              <option value="All-Time">All Time</option>
            </select>
          </div>
        </div>
      </div>

      {/* =========================================================================
          TAB 1: OVERVIEW TAB
         ========================================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Monthly Trend Chart */}
            <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)]">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-extrabold text-[#0A1E42]">
                    Monthly Revenue, Expenses &amp; Net Profit (Jan–Dec)
                  </h3>
                  <p className="text-xs text-slate-500">Consolidated SQL monthly aggregation from ledger charges and expenses</p>
                </div>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                  realNetProfit > 0 ? 'text-emerald-600 bg-emerald-50' : realNetProfit < 0 ? 'text-rose-600 bg-rose-50' : 'text-slate-600 bg-slate-100'
                }`}>
                  {operatingMargin}% Margin
                </span>
              </div>

              <div className="w-full h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyReportData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 11 }} />
                    <YAxis
                      domain={['auto', 'auto']}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#64748B', fontSize: 11 }}
                      tickFormatter={formatAxisCurrency}
                    />
                    <Tooltip
                      formatter={(val, name) => [formatCurrency(val), name]}
                      contentStyle={{
                        backgroundColor: '#071D49',
                        borderRadius: '10px',
                        border: 'none',
                        color: '#fff',
                        fontSize: '11px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                    <Bar dataKey="revenue" fill="#075EE8" radius={[4, 4, 0, 0]} name="Gross Revenue" />
                    <Bar dataKey="expense" fill="#EF4444" radius={[4, 4, 0, 0]} name="Operating Expenses" />
                    <Bar dataKey="profit" fill="#10B981" radius={[4, 4, 0, 0]} name="Net Operating Profit" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Utilization Gauge */}
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)] flex flex-col justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[#0A1E42]">
                  Fleet Utilization Gauge
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Active deployment ratio vs. idle assets</p>

                <div className="py-6 flex flex-col items-center justify-center">
                  <div className="relative w-44 h-44 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="40" stroke="#F1F5F9" strokeWidth="12" fill="transparent" />
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        stroke="#075EE8"
                        strokeWidth="12"
                        strokeDasharray="251.2"
                        strokeDashoffset={251.2 * (1 - Math.min(1, Math.max(0, realUtilization / 100)))}
                        strokeLinecap="round"
                        fill="transparent"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-3xl font-black text-[#0A1E42] font-mono tracking-tight">
                        {realUtilization}%
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
                        Active Utilization
                      </span>
                    </div>
                  </div>

                  <div className="w-full space-y-2 mt-4 text-xs">
                    <div className="flex items-center justify-between p-2 rounded-xl bg-blue-50 text-blue-900 font-bold">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#075EE8]" />
                        Active on Lease ({activeRentalsCount} units)
                      </span>
                      <span>{realUtilization}%</span>
                    </div>
                    <div className="flex items-center justify-between p-2 rounded-xl bg-emerald-50 text-emerald-900 font-bold">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                        Available for Dispatch ({availableVehiclesCount} units)
                      </span>
                      <span>{totalVehiclesCount > 0 ? Math.round((availableVehiclesCount / totalVehiclesCount) * 100) : 0}%</span>
                    </div>
                    <div className="flex items-center justify-between p-2 rounded-xl bg-rose-50 text-rose-900 font-bold">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                        Maintenance Downtime ({maintenanceVehiclesCount} units)
                      </span>
                      <span>{totalVehiclesCount > 0 ? Math.round((maintenanceVehiclesCount / totalVehiclesCount) * 100) : 0}%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: VEHICLES & UTILIZATION TAB
         ========================================================================= */}
      {activeTab === 'vehicles' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)]">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-extrabold text-[#0A1E42]">
                  Live Vehicle Operating Yield
                </h3>
                <p className="text-xs text-slate-500">Actual ledger revenue vs net profit per registered vehicle in database</p>
              </div>
              <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg">
                {profitabilityData.length} Fleet Vehicles
              </span>
            </div>

            <div className="w-full h-[280px]">
              {profitabilityData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-400 text-sm">
                  No vehicles recorded in fleet database yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={profitabilityData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 11 }} />
                    <YAxis domain={['auto', 'auto']} axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 11 }} tickFormatter={formatAxisCurrency} />
                    <Tooltip
                      formatter={(val, name) => [formatCurrency(val), name]}
                      contentStyle={{
                        backgroundColor: '#071D49',
                        borderRadius: '10px',
                        border: 'none',
                        color: '#fff',
                        fontSize: '11px',
                      }}
                    />
                    <Bar dataKey="netProfit" fill="#10B981" radius={[6, 6, 0, 0]} name="Net Profit" />
                    <Bar dataKey="revenue" fill="#075EE8" radius={[6, 6, 0, 0]} name="Gross Revenue" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)] overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-[#0A1E42] text-sm">
                  Vehicle-by-Vehicle Lifecycle Profitability &amp; Cost Ledger
                </h3>
                <p className="text-xs text-slate-500">Actual rental ledger yield, maintenance costs, and rental days per vehicle</p>
              </div>
              <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                Showing {profitabilityData.length} Units
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-3">Vehicle</th>
                    <th className="py-3 px-3">Revenue</th>
                    <th className="py-3 px-3">Maintenance / Costs</th>
                    <th className="py-3 px-3">Net Profit</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">RevPAC ({currencySymbol}/day)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {profitabilityData.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="py-8 text-center text-slate-400 font-medium">
                        No vehicles recorded in fleet database yet.
                      </td>
                    </tr>
                  ) : (
                    profitabilityData.map((row) => (
                      <tr key={row.id} className="hover:bg-blue-50/20 transition-colors">
                        <td className="py-3 px-3">
                          <span className="font-bold text-[#0A1E42] block">{row.name}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{row.plate}</span>
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-slate-800">{formatCurrency(row.revenue)}</td>
                        <td className="py-3 px-3 font-mono text-rose-600">
                          {row.totalExpenses > 0 ? `-${formatCurrency(row.totalExpenses)}` : formatCurrency(0)}
                        </td>
                        <td className={`py-3 px-3 font-mono font-extrabold ${row.netProfit < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {formatCurrency(row.netProfit)}
                        </td>
                        <td className="py-3 px-3">
                          <StatusBadge status={row.status} />
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-[#075EE8]">{currencySymbol}{row.revPac}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: FINANCIAL STATEMENTS TAB
         ========================================================================= */}
      {activeTab === 'financial' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)]">
              <h3 className="text-base font-extrabold text-[#0A1E42]">
                Operating Expenses Breakdown (Donut)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Actual expenses grouped by DB category ({formatCurrency(realExpenses)} Total)</p>

              <div className="w-full h-[260px] flex items-center justify-center">
                {expenseDonutData.length === 0 ? (
                  <div className="text-xs text-slate-400 font-medium">
                    No expenses recorded for selected period.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={expenseDonutData}
                        cx="50%"
                        cy="50%"
                        innerRadius={65}
                        outerRadius={95}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {expenseDonutData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => formatCurrency(value)} />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)] space-y-4">
              <h3 className="text-base font-extrabold text-[#0A1E42]">
                Key Financial Telemetry
              </h3>
              <div className="space-y-2 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl flex justify-between items-center">
                  <span className="text-slate-600">Gross Fleet Yield:</span>
                  <span className="font-mono font-bold text-slate-900">{formatCurrency(realRevenue)}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl flex justify-between items-center">
                  <span className="text-slate-600">Fleet Opex Deductions:</span>
                  <span className="font-mono font-bold text-rose-600">({formatCurrency(realExpenses)})</span>
                </div>
                <div className="p-3 bg-emerald-50 rounded-xl flex justify-between items-center">
                  <span className="font-bold text-emerald-900">EBITDA Net Profit:</span>
                  <span className={`font-mono font-black text-sm ${realNetProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {realNetProfit > 0 ? '+' : ''}{formatCurrency(realNetProfit)}
                  </span>
                </div>
                <div className="p-3 bg-blue-50 rounded-xl flex justify-between items-center">
                  <span className="font-bold text-blue-900">Total Fleet Book Value:</span>
                  <span className="font-mono font-black text-blue-700 text-sm">
                    {formatCurrency(fleetBookValue)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Formal Profit and Loss (P&L) Statement */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)] overflow-hidden p-6 space-y-6">
            <div>
              <h3 className="font-extrabold text-[#0A1E42] text-base">Formal Profit &amp; Loss (P&amp;L) Statement</h3>
              <p className="text-xs text-slate-500">Live Operating Performance • Standard Commercial Fleet Accounting</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
              <div className="space-y-3">
                <h4 className="font-extrabold text-[#075EE8] uppercase tracking-wider text-xs border-b border-blue-100 pb-1.5">
                  Operating Fleet Revenue
                </h4>
                <div className="divide-y divide-slate-100 space-y-1.5">
                  <div className="flex justify-between py-1 pt-2">
                    <span className="text-slate-600">Rental Leases &amp; Other Operational Charges:</span>
                    <span className="font-mono font-bold text-slate-800">{formatCurrency(summary.rentalAndOtherRevenue)}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-600">Tolls &amp; Violation Re-Charges:</span>
                    <span className="font-mono font-bold text-slate-800">{formatCurrency(summary.tollRevenue)}</span>
                  </div>
                  <div className="flex justify-between py-2 font-bold text-sm text-[#075EE8] bg-blue-50/50 px-2.5 rounded-xl">
                    <span>Gross Operating Income:</span>
                    <span className="font-mono">{formatCurrency(realRevenue)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-extrabold text-rose-600 uppercase tracking-wider text-xs border-b border-rose-100 pb-1.5">
                  Operating &amp; Direct Fleet Expenses
                </h4>
                <div className="divide-y divide-slate-100 space-y-1.5">
                  <div className="flex justify-between py-1 pt-2">
                    <span className="text-slate-600">Fleet Maintenance &amp; Repair Payables:</span>
                    <span className="font-mono font-bold text-slate-800">
                      ({formatCurrency(summary.maintenanceExpensesTotal)})
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-600">Fleet Fuel, Insurance &amp; Operations:</span>
                    <span className="font-mono font-bold text-slate-800">
                      ({formatCurrency(summary.operationsExpensesTotal)})
                    </span>
                  </div>
                  <div className="flex justify-between py-2 font-bold text-sm text-rose-600 bg-rose-50/50 px-2.5 rounded-xl">
                    <span>Total Operating Deductions:</span>
                    <span className="font-mono">({formatCurrency(realExpenses)})</span>
                  </div>
                </div>
              </div>
            </div>

            <div className={`p-4 rounded-2xl flex items-center justify-between border ${
              realNetProfit >= 0
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}>
              <div>
                <p className="text-sm font-extrabold">Net Operating Profit (EBITDA)</p>
                <p className={`text-xs ${realNetProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {operatingMargin}% operating margin across {totalVehiclesCount} fleet assets
                </p>
              </div>
              <span className={`text-2xl font-black font-mono ${realNetProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {realNetProfit > 0 ? '+' : ''}{formatCurrency(realNetProfit)}
              </span>
            </div>
          </div>

          {/* Balance Sheet (Summary) */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)] overflow-hidden p-6 space-y-6">
            <div>
              <h3 className="font-extrabold text-[#0A1E42] text-base">Corporate Balance Sheet (Summary)</h3>
              <p className="text-xs text-slate-500">Live Snapshot • Actual Asset Purchase Cost, Cash Flow, AR/AP &amp; Deposit Escrow</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-2">
                <h4 className="font-bold text-[#0A1E42] uppercase text-xs border-b pb-1">Assets</h4>
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span>Fleet Vehicles Book Value ({totalVehiclesCount} Units):</span>
                  <span className="font-mono font-bold text-slate-800">{formatCurrency(fleetBookValue)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span>Net Operating Cash Flow (Collections - Paid Opex):</span>
                  <span className={`font-mono font-bold ${netCashOperating < 0 ? 'text-rose-600' : 'text-slate-800'}`}>
                    {formatCurrency(netCashOperating)}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span>Accounts Receivable (Open Balances):</span>
                  <span className="font-mono font-bold text-slate-800">{formatCurrency(realAR)}</span>
                </div>
                <div className="flex justify-between py-2 font-bold text-sm text-[#075EE8]">
                  <span>Total Corporate Assets:</span>
                  <span className="font-mono">{formatCurrency(totalAssets)}</span>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-2">
                <h4 className="font-bold text-[#0A1E42] uppercase text-xs border-b pb-1">Liabilities &amp; Equity</h4>
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span>Driver Refundable Security Deposit Escrow:</span>
                  <span className="font-mono font-bold text-blue-600">{formatCurrency(depositEscrowLiability)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span>Accounts Payable (Unpaid Vendor Invoices):</span>
                  <span className="font-mono font-bold text-slate-800">{formatCurrency(realAP)}</span>
                </div>
                <div className="flex justify-between py-2 font-bold text-sm text-slate-800">
                  <span>Total Liabilities:</span>
                  <span className="font-mono">{formatCurrency(totalLiabilities)}</span>
                </div>
                <div className={`flex justify-between py-2 font-extrabold text-sm border-t border-slate-300 ${totalOwnerEquity >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  <span>Total Owner Equity:</span>
                  <span className="font-mono">{formatCurrency(totalOwnerEquity)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: MAINTENANCE & SERVICE TAB
         ========================================================================= */}
      {activeTab === 'maintenance' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)] overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-[#0A1E42] text-sm">
                  Maintenance &amp; Workshop Repair Telemetry
                </h3>
                <p className="text-xs text-slate-500">Live service records directly from maintenance_records table</p>
              </div>
              <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg">
                Records: {maintenanceReportData.length} Orders
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Order ID &amp; Date</th>
                    <th className="py-3 px-4">Vehicle</th>
                    <th className="py-3 px-4">Service Description</th>
                    <th className="py-3 px-4">Odometer</th>
                    <th className="py-3 px-4">Workshop Facility</th>
                    <th className="py-3 px-4">Actual Cost</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {maintenanceReportData.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-8 text-center text-slate-400 font-medium">
                        No maintenance service records recorded in database yet.
                      </td>
                    </tr>
                  ) : (
                    maintenanceReportData.map((m) => (
                      <tr key={m.id} className="hover:bg-blue-50/20 transition-colors">
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-blue-700 block">{m.id}</span>
                          <span className="text-[10px] text-slate-400">{m.completedDate ? formatDate(m.completedDate) : '—'}</span>
                        </td>
                        <td className="py-3 px-4 font-bold text-[#0A1E42]">{m.vehicle}</td>
                        <td className="py-3 px-4 text-slate-700 font-medium">{m.type}</td>
                        <td className="py-3 px-4 font-mono text-slate-600">
                          {m.odometer ? `${m.odometer.toLocaleString()} mi` : '—'}
                        </td>
                        <td className="py-3 px-4 text-slate-600">{m.shop}</td>
                        <td className="py-3 px-4 font-mono font-extrabold text-[#0A1E42]">{formatCurrency(m.total)}</td>
                        <td className="py-3 px-4">
                          <StatusBadge status={m.status} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 5: SPECIALIZED REPORTS (MORE)
         ========================================================================= */}
      {activeTab === 'more' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-3 border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)] flex items-center gap-2 flex-wrap w-full no-print">
            {MORE_REPORT_TYPES.map((sub) => {
              const Icon = sub.icon;
              const isSelected = moreReportType === sub.id;

              return (
                <button
                  key={sub.id}
                  onClick={() => setMoreReportType(sub.id)}
                  className={`flex-1 min-w-fit px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="whitespace-nowrap">{sub.label}</span>
                </button>
              );
            })}
          </div>

          {/* Sub-Report 1: Driver Statements */}
          {moreReportType === 'drivers' && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)] overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-[#0A1E42] text-sm">Driver Earnings, Charges &amp; Statements</h3>
                  <p className="text-xs text-slate-500">Live driver balances, lease rates, and actual security escrow from database</p>
                </div>
                <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                  {driverStatementsData.length} Drivers in Database
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Driver Name &amp; ID</th>
                      <th className="py-3 px-4">Assigned Vehicle</th>
                      <th className="py-3 px-4">Weekly Lease Rate</th>
                      <th className="py-3 px-4">Outstanding Balance</th>
                      <th className="py-3 px-4">Security Escrow</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {driverStatementsData.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="py-8 text-center text-slate-400 font-medium">
                          No drivers registered in database yet.
                        </td>
                      </tr>
                    ) : (
                      driverStatementsData.map((d) => (
                        <tr key={d.id} className="hover:bg-blue-50/20 transition-colors">
                          <td className="py-3 px-4">
                            <span className="font-bold text-[#0A1E42] block">{d.name}</span>
                            <span className="text-[10px] text-slate-400 font-mono">{d.id} • {d.contract}</span>
                          </td>
                          <td className="py-3 px-4 text-slate-700">{d.vehicle}</td>
                          <td className="py-3 px-4 font-mono text-slate-700">{formatCurrency(d.weeklyRate)}/wk</td>
                          <td className={`py-3 px-4 font-mono font-extrabold ${d.outstandingBalance > 0 ? 'text-rose-600' : 'text-slate-800'}`}>
                            {formatCurrency(d.outstandingBalance)}
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-blue-700">{formatCurrency(d.depositBalance)}</td>
                          <td className="py-3 px-4">
                            <StatusBadge status={d.status} />
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => window.print()}
                              className="px-2.5 py-1 text-xs font-bold text-blue-600 hover:bg-blue-50 border border-blue-200 rounded-lg transition-colors cursor-pointer"
                            >
                              Print Statement
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Sub-Report 2: Receivables / Payables (AR/AP) Due-Date Aging */}
          {moreReportType === 'receivables_payables' && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)] overflow-hidden p-6 space-y-6">
              <div>
                <h3 className="font-extrabold text-[#0A1E42] text-base">Receivables &amp; Payables Aging Summary (AR / AP)</h3>
                <p className="text-xs text-slate-500">Computed from actual invoice / balance dates and vendor payable due-dates</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Aging Period</th>
                      <th className="py-3 px-4">Accounts Receivable (Customer AR)</th>
                      <th className="py-3 px-4">Accounts Payable (Vendor AP)</th>
                      <th className="py-3 px-4">Net Liquidity Spread</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {arAgingData.map((row) => {
                      const spread = row.receivables - row.payables;
                      return (
                        <tr key={row.period} className="hover:bg-blue-50/20">
                          <td className="py-3 px-4 font-bold text-[#0A1E42]">{row.period}</td>
                          <td className="py-3 px-4 font-mono font-bold text-blue-700">{formatCurrency(row.receivables)}</td>
                          <td className="py-3 px-4 font-mono font-bold text-rose-600">{formatCurrency(row.payables)}</td>
                          <td className={`py-3 px-4 font-mono font-extrabold ${spread >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {spread > 0 ? '+' : ''}{formatCurrency(spread)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Sub-Report 3: Tolls & Tickets Reconciliation */}
          {moreReportType === 'tolls_tickets' && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)] overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-[#0A1E42] text-sm">Tolls &amp; Violations Reconciliation Ledger</h3>
                  <p className="text-xs text-slate-500">Live toll citations and violations grouped by authority from tolls_tickets table</p>
                </div>
                <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                  {tollsSummaryData.length} Authorities
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Issuing Authority</th>
                      <th className="py-3 px-4">Citations</th>
                      <th className="py-3 px-4">Incurred Amount</th>
                      <th className="py-3 px-4">Recovered from Drivers</th>
                      <th className="py-3 px-4">Admin Fees</th>
                      <th className="py-3 px-4">Balance Due</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tollsSummaryData.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="py-8 text-center text-slate-400 font-medium">
                          No tolls or violation records recorded in database yet.
                        </td>
                      </tr>
                    ) : (
                      tollsSummaryData.map((t, idx) => (
                        <tr key={idx} className="hover:bg-blue-50/20">
                          <td className="py-3 px-4 font-bold text-[#0A1E42]">{t.authority}</td>
                          <td className="py-3 px-4 font-mono">{t.citations} Ticket{t.citations === 1 ? '' : 's'}</td>
                          <td className="py-3 px-4 font-mono font-bold text-slate-800">{formatCurrency(t.incurredAmount)}</td>
                          <td className="py-3 px-4 font-mono font-bold text-emerald-600">{formatCurrency(t.recoveredFromDrivers)}</td>
                          <td className="py-3 px-4 font-mono font-bold text-blue-700">+{formatCurrency(t.adminFeesCollected)}</td>
                          <td className="py-3 px-4 font-mono font-bold text-rose-600">{formatCurrency(t.outstandingBalance)}</td>
                          <td className="py-3 px-4">
                            <StatusBadge status={t.status} />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Sub-Report 4: Document Expiry Schedule */}
          {moreReportType === 'document_expiry' && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)] overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-[#0A1E42] text-sm">Regulatory Document Expiration Schedule</h3>
                  <p className="text-xs text-slate-500">Live regulatory documents from Documents Vault</p>
                </div>
                <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg">
                  {documentExpiryData.length} Vault Documents
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Title &amp; Identifier</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Entity Subject</th>
                      <th className="py-3 px-4">Expiration Date</th>
                      <th className="py-3 px-4">Countdown Term</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {documentExpiryData.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="py-8 text-center text-slate-400 font-medium">
                          No regulatory documents uploaded in database yet.
                        </td>
                      </tr>
                    ) : (
                      documentExpiryData.map((c) => (
                        <tr key={c.id} className="hover:bg-blue-50/20">
                          <td className="py-3 px-4">
                            <span className="font-bold text-[#0A1E42] block">{c.title}</span>
                            <span className="font-mono text-[10px] text-slate-400">{c.identifier}</span>
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-700">{c.category}</td>
                          <td className="py-3 px-4 text-slate-800">{c.entityName}</td>
                          <td className="py-3 px-4 font-mono font-bold text-slate-800">
                            {c.expiryDate === 'Permanent' ? 'Permanent' : formatDate(c.expiryDate)}
                          </td>
                          <td className="py-3 px-4">
                            {c.expiryDate === 'Permanent' ? (
                              <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-700">
                                Permanent
                              </span>
                            ) : (
                              <span
                                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                                  c.daysRemaining <= 7
                                    ? 'bg-rose-100 text-rose-700 font-black animate-pulse'
                                    : c.daysRemaining <= 14
                                    ? 'bg-amber-100 text-amber-800 font-bold'
                                    : c.daysRemaining <= 30
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {c.daysRemaining} days remaining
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
          )}

          {/* Sub-Report 5: Contract Expiry Pipeline */}
          {moreReportType === 'contract_expiry' && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)] overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-[#0A1E42] text-sm">Commercial Lease Contract Expiration Pipeline</h3>
                  <p className="text-xs text-slate-500">Live lease contracts from rentals table</p>
                </div>
                <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg">
                  {contractExpiryData.length} Contracts
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Contract #</th>
                      <th className="py-3 px-4">Customer / Lessee</th>
                      <th className="py-3 px-4">Vehicle</th>
                      <th className="py-3 px-4">Weekly Rate</th>
                      <th className="py-3 px-4">Expiry Date</th>
                      <th className="py-3 px-4">Days Remaining</th>
                      <th className="py-3 px-4">Deposit Held</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {contractExpiryData.length === 0 ? (
                      <tr>
                        <td colSpan="8" className="py-8 text-center text-slate-400 font-medium">
                          No lease contracts recorded in database yet.
                        </td>
                      </tr>
                    ) : (
                      contractExpiryData.map((c) => (
                        <tr key={c.contractId} className="hover:bg-blue-50/20">
                          <td className="py-3 px-4 font-mono font-bold text-blue-700">{c.contractId}</td>
                          <td className="py-3 px-4 font-bold text-[#0A1E42]">{c.customer}</td>
                          <td className="py-3 px-4 text-slate-700">{c.vehicle}</td>
                          <td className="py-3 px-4 font-mono font-bold text-slate-800">{formatCurrency(c.weeklyRate)}/wk</td>
                          <td className="py-3 px-4 font-mono text-slate-800">{c.expiryDate ? formatDate(c.expiryDate) : '—'}</td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                                c.daysRemaining <= 7
                                  ? 'bg-rose-100 text-rose-700 font-black'
                                  : c.daysRemaining <= 14
                                  ? 'bg-amber-100 text-amber-800 font-bold'
                                  : 'bg-blue-100 text-blue-800'
                              }`}
                            >
                              {c.daysRemaining} days
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-700">{formatCurrency(c.depositHeld)}</td>
                          <td className="py-3 px-4 font-semibold text-slate-700">{c.renewalStatus}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Sub-Report 6: Vendor Spending */}
          {moreReportType === 'vendor_spending' && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(7,29,73,0.04)] overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-[#0A1E42] text-sm">Vendor &amp; Supplier Expenditure Ledger</h3>
                  <p className="text-xs text-slate-500">Live vendor spending aggregated from expenses table</p>
                </div>
                <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                  {vendorSpendingData.length} Registered Vendors
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Vendor &amp; Partner</th>
                      <th className="py-3 px-4">Supply Category</th>
                      <th className="py-3 px-4">Cumulative Spend</th>
                      <th className="py-3 px-4">Invoices Billed</th>
                      <th className="py-3 px-4">Payment Terms</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {vendorSpendingData.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="py-8 text-center text-slate-400 font-medium">
                          No vendors recorded in database yet.
                        </td>
                      </tr>
                    ) : (
                      vendorSpendingData.map((v) => (
                        <tr key={v.vendor} className="hover:bg-blue-50/20">
                          <td className="py-3 px-4 font-bold text-[#0A1E42]">{v.vendor}</td>
                          <td className="py-3 px-4 font-semibold text-slate-700">{v.category}</td>
                          <td className="py-3 px-4 font-mono font-extrabold text-[#0A1E42]">{formatCurrency(v.ytdSpend)}</td>
                          <td className="py-3 px-4 font-mono text-slate-600">{v.invoiceCount} invoice{v.invoiceCount === 1 ? '' : 's'}</td>
                          <td className="py-3 px-4 font-medium text-slate-700">{v.paymentTerms}</td>
                          <td className="py-3 px-4">
                            <StatusBadge status={v.status} />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
