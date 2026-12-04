import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import RevenueOverviewChart from '../../components/charts/RevenueOverviewChart';
import FleetStatusChart from '../../components/charts/FleetStatusChart';
import FinancialBarChart from '../../components/charts/FinancialBarChart';
import DashboardFilters from './components/DashboardFilters';
import DashboardKpis from './components/DashboardKpis';
import DashboardQuickActions from './components/DashboardQuickActions';
import FleetUtilizationGauge from './components/FleetUtilizationGauge';
import UpcomingRemindersCard from './components/UpcomingRemindersCard';
import ImportantAlertsCard from './components/ImportantAlertsCard';
import TopVehiclesCard from './components/TopVehiclesCard';
import { dashboardApi } from '../../api';
import { accountingApi } from '../../api/accountingApi';
import { maintenanceApi } from '../../api/maintenanceApi';

// Quick action modals
import RentalModal from '../Rentals/RentalModal';
import ExpenseIncomeModals from '../Accounting/components/ExpenseIncomeModals';
import MaintenanceModal from '../Maintenance/MaintenanceModal';

import { useFleet } from '../../context/FleetContext';
import { usePermission } from '../../auth/usePermission';

export default function DashboardPage({ onNavigate, onViewVehicle }) {
  const { vehicles = [], drivers = [], rentals = [], saveRental } = useFleet();

  // Role permissions
  const canVehicles = usePermission('vehicles', 'view').can;
  const canAccounting = usePermission('accounting', 'view').can;
  const canRentals = usePermission('rentals', 'view').can;
  const canMaintenance = usePermission('maintenance', 'view').can;
  const canDocuments = usePermission('documents', 'view').can;

  // Filter States
  const [dateRange, setDateRange] = useState('This Month');
  const [selectedVehicleFilter, setSelectedVehicleFilter] = useState('All Vehicles');
  const [selectedDriverFilter, setSelectedDriverFilter] = useState('All Drivers');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('All Categories');

  // Live Database State
  const [dbDashboardData, setDbDashboardData] = useState(null);
  const [isDbLoading, setIsDbLoading] = useState(false);
  const [, setCurrencyKey] = useState(0);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (text, type = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const loadLiveDashboardFromDB = useCallback(async () => {
    try {
      setIsDbLoading(true);
      const liveData = await dashboardApi.getDashboardData({
        dateRange,
        vehicleFilter: selectedVehicleFilter,
        driverFilter: selectedDriverFilter,
        categoryFilter: selectedCategoryFilter
      });
      if (liveData) {
        setDbDashboardData(liveData);
        window.dispatchEvent(new Event('primeroute_alerts_updated'));
      }
    } catch (err) {
      console.error('Error fetching live database metrics:', err);
    } finally {
      setIsDbLoading(false);
    }
  }, [dateRange, selectedVehicleFilter, selectedDriverFilter, selectedCategoryFilter]);

  useEffect(() => {
    const handleCurrencyChange = () => setCurrencyKey((k) => k + 1);
    window.addEventListener('primeroute_currency_changed', handleCurrencyChange);
    return () => window.removeEventListener('primeroute_currency_changed', handleCurrencyChange);
  }, []);

  useEffect(() => {
    loadLiveDashboardFromDB();
  }, [loadLiveDashboardFromDB]);

  // Quick Action Modal States
  const [isRentalModalOpen, setIsRentalModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isMaintenanceModalOpen, setIsMaintenanceModalOpen] = useState(false);

  // Quick Action Form States
  const [newExpense, setNewExpense] = useState({
    category: 'Fleet Fuel',
    description: '',
    vehicle: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    vendor: '',
    status: 'Paid',
  });

  const [newIncome, setNewIncome] = useState({
    source: 'Vehicle Rental Lease',
    customer: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    paymentMethod: 'Corporate ACH',
    status: 'Completed',
  });

  const isVehicleFiltered = selectedVehicleFilter && !selectedVehicleFilter.startsWith('All');
  const isDriverFiltered = selectedDriverFilter && !selectedDriverFilter.startsWith('All');
  const isCategoryFiltered = selectedCategoryFilter && !selectedCategoryFilter.startsWith('All');
  const isDateFiltered = dateRange && !dateRange.startsWith('This Month');

  const isFiltered = isDateFiltered || isVehicleFiltered || isDriverFiltered || isCategoryFiltered;

  const handleResetFilters = () => {
    setDateRange('This Month');
    setSelectedVehicleFilter('All Vehicles');
    setSelectedDriverFilter('All Drivers');
    setSelectedCategoryFilter('All Categories');
  };

  // Form Handlers with Real API Wiring
  const handleAddExpense = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    try {
      const amountVal = parseFloat(newExpense.amount) || 0;
      await accountingApi.createPayable({
        vendor_name: newExpense.vendor || 'Fleet Supplier',
        category: newExpense.category || 'Fleet Fuel',
        amount: amountVal,
        invoice_date: newExpense.date || new Date().toISOString().split('T')[0],
        description: newExpense.description || `${newExpense.category} for ${newExpense.vehicle || 'Fleet'}`,
        status: 'pending'
      });
      setIsExpenseModalOpen(false);
      setNewExpense({
        category: 'Fleet Fuel',
        description: '',
        vehicle: '',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        vendor: '',
        status: 'Paid',
      });
      showToast(`Expense of $${amountVal.toLocaleString()} logged successfully!`, 'success');
      loadLiveDashboardFromDB();
    } catch (err) {
      console.error('Failed to log expense:', err);
      showToast(`Failed to log expense: ${err.message}`, 'error');
    }
  };

  const handleAddIncome = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    try {
      const amountVal = parseFloat(newIncome.amount) || 0;
      await accountingApi.createPayment({
        category: newIncome.source || 'Vehicle Rental Lease',
        amount: amountVal,
        payment_date: newIncome.date || new Date().toISOString().split('T')[0],
        payment_method: newIncome.paymentMethod || 'Corporate ACH',
        status: newIncome.status || 'Completed',
        notes: `Recorded from Dashboard: ${newIncome.customer || 'General Fleet Income'}`
      });
      setIsPaymentModalOpen(false);
      setNewIncome({
        source: 'Vehicle Rental Lease',
        customer: '',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        paymentMethod: 'Corporate ACH',
        status: 'Completed',
      });
      showToast(`Payment of $${amountVal.toLocaleString()} recorded successfully!`, 'success');
      loadLiveDashboardFromDB();
    } catch (err) {
      console.error('Failed to record payment:', err);
      showToast(`Failed to record payment: ${err.message}`, 'error');
    }
  };

  const handleSaveRentalAgreement = async (rental) => {
    try {
      await saveRental(rental);
      setIsRentalModalOpen(false);
      showToast('Rental agreement saved successfully!', 'success');
      loadLiveDashboardFromDB();
    } catch (err) {
      console.error('Failed to save rental:', err);
      showToast(`Failed to save rental: ${err.message}`, 'error');
    }
  };

  const handleSaveMaintenanceRecord = async (record) => {
    try {
      await maintenanceApi.createMaintenanceRecord(record);
      setIsMaintenanceModalOpen(false);
      showToast('Maintenance service scheduled successfully!', 'success');
      loadLiveDashboardFromDB();
    } catch (err) {
      console.error('Failed to schedule maintenance:', err);
      showToast(`Failed to schedule maintenance: ${err.message}`, 'error');
    }
  };

  const emptyStats = useMemo(() => ({
    totalVehicles: 0,
    vehiclesChange: isDbLoading ? 'Loading...' : '0 added',
    isVehiclesPositive: true,
    activeRentals: 0,
    rentalsChange: '0% leased',
    isRentalsPositive: false,
    activeDrivers: 0,
    driversChange: '0 active drivers',
    monthlyRevenue: 0,
    revLabel: 'Monthly Revenue',
    revenueChange: isDbLoading ? 'Loading...' : '0% MoM',
    isRevenuePositive: true,
    monthlyExpenses: 0,
    expLabel: 'Monthly Expenses',
    expensesChange: isDbLoading ? 'Loading...' : '0% MoM',
    isExpensesPositive: true,
    netProfit: 0,
    profitChange: isDbLoading ? 'Loading...' : '0% MoM',
    isProfitPositive: true,
    outstandingBalances: 0,
    balancesChange: 'All clear',
    isBalancesPositive: true,
    utilizationRate: 0,
    utilizationChange: '0% MoM',
    isUtilizationPositive: true,
    inServiceCount: 0,
    benchmarkTarget: null
  }), [isDbLoading]);

  const liveStats = dbDashboardData?.kpis || emptyStats;

  const liveFleetStatus = useMemo(() => {
    if (dbDashboardData?.fleetStatus && dbDashboardData.fleetStatus.length > 0) {
      return dbDashboardData.fleetStatus;
    }
    return [
      { name: 'Available', value: 0, color: '#10B981' },
      { name: 'Reserved', value: 0, color: '#6366F1' },
      { name: 'Rented', value: 0, color: '#075EE8' },
      { name: 'Maintenance', value: 0, color: '#F97316' },
      { name: 'Unavailable', value: 0, color: '#EF4444' },
      { name: 'Sold/Retired', value: 0, color: '#94A3B8' }
    ];
  }, [dbDashboardData]);

  const liveTopVehicles = dbDashboardData?.topVehicles || [];

  const liveReminders = dbDashboardData?.reminders || [];

  const liveFinancialSummary = dbDashboardData?.financialSummary || {
    monthlyBars: [],
    totalRevenue: 0,
    totalExpenses: 0,
    netProfit: 0,
    profitMarginChange: '0% MoM'
  };

  const liveRevenueOverview = dbDashboardData?.revenueOverview || {
    'This Month': [],
    'Last 6 Months': [],
    'This Year': []
  };

  return (
    <div className="space-y-4 sm:space-y-5 animate-slide-up duration-300">
      {/* Toast Notification */}
      {toastMessage && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl shadow-xl border flex items-center gap-3 text-xs font-bold transition-all animate-slide-up ${
          toastMessage.type === 'error'
            ? 'bg-rose-600 text-white border-rose-700'
            : 'bg-[#0A1E42] text-white border-slate-800'
        }`}>
          {toastMessage.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Global Dashboard Multi-Parameter Filters */}
      <DashboardFilters
        dateRange={dateRange}
        setDateRange={setDateRange}
        selectedVehicleFilter={selectedVehicleFilter}
        setSelectedVehicleFilter={setSelectedVehicleFilter}
        selectedDriverFilter={selectedDriverFilter}
        setSelectedDriverFilter={setSelectedDriverFilter}
        selectedCategoryFilter={selectedCategoryFilter}
        setSelectedCategoryFilter={setSelectedCategoryFilter}
        isFiltered={isFiltered}
        onResetFilters={handleResetFilters}
        vehicles={vehicles}
        drivers={drivers}
      />

      {/* Quick Action Buttons (Opens Modals) */}
      <DashboardQuickActions
        onOpenRentalModal={() => setIsRentalModalOpen(true)}
        onOpenPaymentModal={() => setIsPaymentModalOpen(true)}
        onOpenExpenseModal={() => setIsExpenseModalOpen(true)}
        onOpenMaintenanceModal={() => setIsMaintenanceModalOpen(true)}
      />

      {/* 6 KPI Cards with Trend Indicators */}
      <DashboardKpis
        filteredStats={liveStats}
        onNavigate={onNavigate}
      />

      {/* Row 1: Line Chart (Revenue vs Expenses), Donut Chart (Fleet Status 6 Statuses), Utilization Gauge */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 xl:gap-5">
        {/* Revenue vs Expenses Line Chart */}
        {canAccounting && (
          <div className="lg:col-span-6 h-[340px] transition-all duration-300 hover:shadow-card-hover rounded-2xl">
            <RevenueOverviewChart data={liveRevenueOverview} />
          </div>
        )}

        {/* Fleet Status Donut (Available, Reserved, Rented, Maintenance, Unavailable, Sold/Retired) */}
        {canVehicles && (
          <div
            className={`${
              canAccounting ? 'lg:col-span-3' : 'lg:col-span-6'
            } h-[340px] transition-all duration-300 hover:shadow-card-hover rounded-2xl`}
          >
            <FleetStatusChart data={liveFleetStatus} />
          </div>
        )}

        {/* Fleet Utilization Gauge */}
        {(canVehicles || canRentals) && (
          <div
            className={`${
              canAccounting ? 'lg:col-span-3' : 'lg:col-span-6'
            } h-[340px] transition-all duration-300 hover:shadow-card-hover rounded-2xl`}
          >
            <FleetUtilizationGauge
              utilizationRate={liveStats.utilizationRate ?? 0}
              utilizationChange={liveStats.utilizationChange ?? '0% MoM'}
              isPositive={liveStats.isUtilizationPositive !== false}
              activeCount={liveStats.activeRentals ?? 0}
              totalCount={liveStats.totalVehicles ?? 0}
              targetRate={liveStats.benchmarkTarget ?? null}
            />
          </div>
        )}
      </div>

      {/* Row 2: Important Alerts, Upcoming Reminders, Top Performing Vehicles */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 xl:gap-5">
        {/* Important Alerts Card */}
        <div className="lg:col-span-4">
          <ImportantAlertsCard onNavigate={onNavigate} alerts={dbDashboardData?.alerts} />
        </div>

        {/* Upcoming Reminders (Oil changes, Insurance renewal, Contract expiry) */}
        {(canMaintenance || canDocuments || canRentals) && (
          <div className="lg:col-span-4">
            <UpcomingRemindersCard onNavigate={onNavigate} reminders={liveReminders} />
          </div>
        )}

        {/* Top Performing Vehicles Table */}
        {(canVehicles || canAccounting) && (
          <div className="lg:col-span-4">
            <TopVehiclesCard
              displayedTopVehicles={liveTopVehicles}
              onNavigate={onNavigate}
              onViewVehicle={onViewVehicle}
            />
          </div>
        )}
      </div>

      {/* Row 3: Financial Summary Bar Chart & Statistics */}
      {canAccounting && (
        <div className="transition-all duration-300 hover:shadow-card-hover rounded-2xl">
          <FinancialBarChart data={liveFinancialSummary} />
        </div>
      )}

      {/* Quick Action Modals */}
      <RentalModal
        isOpen={isRentalModalOpen}
        onClose={() => setIsRentalModalOpen(false)}
        onSave={handleSaveRentalAgreement}
      />

      <ExpenseIncomeModals
        isExpenseModalOpen={isExpenseModalOpen}
        onCloseExpenseModal={() => setIsExpenseModalOpen(false)}
        newExpense={newExpense}
        setNewExpense={setNewExpense}
        onAddExpense={handleAddExpense}
        isIncomeModalOpen={isPaymentModalOpen}
        onCloseIncomeModal={() => setIsPaymentModalOpen(false)}
        newIncome={newIncome}
        setNewIncome={setNewIncome}
        onAddIncome={handleAddIncome}
      />

      <MaintenanceModal
        isOpen={isMaintenanceModalOpen}
        onClose={() => setIsMaintenanceModalOpen(false)}
        onSave={handleSaveMaintenanceRecord}
      />
    </div>
  );
}
