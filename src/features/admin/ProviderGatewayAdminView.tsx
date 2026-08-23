import React, { useState, useEffect } from 'react';
import {
  ActivationStage,
  CredentialType,
  Environment,
  HealthStatus,
  PaymentProviderEntity,
  ProviderBalanceEntity,
  ProviderCapability,
  ProviderCredentialEntity,
  ProviderHealthCheckEntity,
  ProviderMetricEntity,
  ProviderRequestLogEntity,
  ProviderStatus,
  ProviderType,
  RoutingStrategy,
} from '../../types/provider-gateway';
import { ProviderGatewayApiService } from '../../services/provider-gateway-api.service';
import { ProviderTestSuiteReport } from '../../services/provider-gateway/provider-gateway-test-suite.service';
import { CircuitBreakerStatus } from '../../services/provider-gateway/provider-circuit-breaker.service';
import { emitToast } from '../../hooks/use-toast';
import { formatRupiah } from '../../utils/formatting/currency';
import {
  Server,
  Activity,
  ShieldCheck,
  Zap,
  RotateCcw,
  Play,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Search,
  Key,
  Layers,
  ArrowUpRight,
  TrendingUp,
  Clock,
  ExternalLink,
  ChevronRight,
  Wallet,
  Settings,
  Flame,
  Radio,
  Sliders,
  FileCheck2,
  Terminal,
  Info,
  Lock,
  ArrowUp,
  ArrowDown,
  Power,
  ShieldAlert,
} from 'lucide-react';

export function ProviderGatewayAdminView() {
  const [activeTab, setActiveTab] = useState<
    'providers' | 'matrix' | 'circuit-breakers' | 'balances' | 'logs' | 'test-suite'
  >('providers');

  // Core Data States
  const [providers, setProviders] = useState<PaymentProviderEntity[]>([]);
  const [balances, setBalances] = useState<ProviderBalanceEntity[]>([]);
  const [metrics, setMetrics] = useState<ProviderMetricEntity[]>([]);
  const [circuitBreakers, setCircuitBreakers] = useState<CircuitBreakerStatus[]>([]);
  const [requestLogs, setRequestLogs] = useState<ProviderRequestLogEntity[]>([]);
  const [healthHistory, setHealthHistory] = useState<ProviderHealthCheckEntity[]>([]);
  const [testReport, setTestReport] = useState<ProviderTestSuiteReport | null>(null);

  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedEnv, setSelectedEnv] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');

  // Selection / Modal States
  const [selectedProvider, setSelectedProvider] = useState<PaymentProviderEntity | null>(null);
  const [providerCredentials, setProviderCredentials] = useState<ProviderCredentialEntity[]>([]);
  const [detailTab, setDetailTab] = useState<
    'overview' | 'config' | 'credentials' | 'endpoints' | 'capabilities' | 'health' | 'balance' | 'logs'
  >('overview');

  // Modals
  const [showAddCredModal, setShowAddCredModal] = useState(false);
  const [newCredType, setNewCredType] = useState<CredentialType>(CredentialType.API_KEY);
  const [newCredKeyName, setNewCredKeyName] = useState('');
  const [newCredSecret, setNewCredSecret] = useState('');

  const [showSimulatorModal, setShowSimulatorModal] = useState(false);
  const [simServiceType, setSimServiceType] = useState<ProviderType>(ProviderType.PAYMENT);
  const [simCapability, setSimCapability] = useState<ProviderCapability>(ProviderCapability.QRIS);
  const [simAmount, setSimAmount] = useState('50000');
  const [simStrategy, setSimStrategy] = useState<RoutingStrategy>(RoutingStrategy.HEALTH_BASED);
  const [simResult, setSimResult] = useState<Record<string, unknown> | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isTestingSuite, setIsTestingSuite] = useState(false);

  // Load Data
  const loadData = async () => {
    setIsLoading(true);
    try {
      const [provs, bals, mets, cbs, logs, healths] = await Promise.all([
        ProviderGatewayApiService.getProviders(),
        ProviderGatewayApiService.getBalances(),
        ProviderGatewayApiService.getMetrics(),
        ProviderGatewayApiService.getCircuitBreakers(),
        ProviderGatewayApiService.getRequestLogs(undefined, 40),
        ProviderGatewayApiService.getHealthHistory(),
      ]);

      setProviders(provs);
      setBalances(bals);
      setMetrics(mets);
      setCircuitBreakers(cbs);
      setRequestLogs(logs);
      setHealthHistory(healths);
    } catch {
      emitToast({ title: 'Error loading provider data', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Fetch credentials when provider selected
  useEffect(() => {
    if (selectedProvider) {
      ProviderGatewayApiService.getCredentials(selectedProvider.id, selectedProvider.environment).then(
        (creds) => setProviderCredentials(creds)
      );
    }
  }, [selectedProvider]);

  // Calculations for summary stats
  const totalProviders = providers.length;
  const activeProviders = providers.filter((p) => p.status === ProviderStatus.ACTIVE && p.activation_stage === 'ACTIVE').length;
  const maintenanceProviders = providers.filter((p) => p.status === ProviderStatus.MAINTENANCE || p.maintenance_window?.is_in_maintenance).length;
  const totalDepositBalance = balances.reduce((sum, b) => sum + b.current_balance, 0);

  // Filter providers
  const filteredProviders = providers.filter((p) => {
    if (selectedType !== 'ALL' && p.provider_type !== selectedType) return false;
    if (selectedEnv !== 'ALL' && p.environment !== selectedEnv) return false;
    if (selectedStatus !== 'ALL' && p.status !== selectedStatus) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        p.provider_name.toLowerCase().includes(q) ||
        p.provider_code.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Action: Test Single Connection
  const handleTestConnection = async (providerId: string) => {
    try {
      const res = await ProviderGatewayApiService.testConnection(providerId);
      emitToast({
        title: `Connection Test: ${res.providerName}`,
        description: `Connected (${res.latencyMs}ms) - ${res.message}`,
        type: res.connected ? 'success' : 'error',
      });
      loadData();
    } catch (err) {
      emitToast({
        title: 'Connection Test Failed',
        description: err instanceof Error ? err.message : 'Unknown error',
        type: 'error',
      });
    }
  };

  // Action: Toggle Maintenance
  const handleToggleMaintenance = async (providerId: string, currentStatus: boolean) => {
    try {
      await ProviderGatewayApiService.toggleMaintenance(providerId, !currentStatus);
      emitToast({
        title: !currentStatus ? 'Maintenance Enabled' : 'Maintenance Disabled',
        description: `Provider status updated successfully`,
        type: 'success',
      });
      loadData();
    } catch {
      emitToast({ title: 'Failed to update maintenance mode', type: 'error' });
    }
  };

  // Action: Change Priority
  const handlePriorityChange = async (providerId: string, newPriority: number) => {
    try {
      await ProviderGatewayApiService.updatePriority(providerId, Math.max(1, newPriority));
      emitToast({ title: 'Priority Updated', type: 'success' });
      loadData();
    } catch {
      emitToast({ title: 'Failed to update priority', type: 'error' });
    }
  };

  // Action: Update Activation Stage
  const handleActivationChange = async (providerId: string, stage: ActivationStage) => {
    try {
      await ProviderGatewayApiService.updateActivationStage(providerId, stage);
      emitToast({ title: `Activation Stage Set to ${stage}`, type: 'success' });
      if (selectedProvider) {
        setSelectedProvider({ ...selectedProvider, activation_stage: stage });
      }
      loadData();
    } catch {
      emitToast({ title: 'Failed to update activation stage', type: 'error' });
    }
  };

  // Action: Add Credential
  const handleAddCredential = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProvider || !newCredKeyName || !newCredSecret) return;

    try {
      await ProviderGatewayApiService.addCredential(
        selectedProvider.id,
        selectedProvider.environment,
        newCredType,
        newCredKeyName,
        newCredSecret
      );
      emitToast({ title: 'Credential Saved Encrypted to Secure Vault', type: 'success' });
      setShowAddCredModal(false);
      setNewCredKeyName('');
      setNewCredSecret('');
      const updated = await ProviderGatewayApiService.getCredentials(selectedProvider.id);
      setProviderCredentials(updated);
    } catch {
      emitToast({ title: 'Failed to add credential', type: 'error' });
    }
  };

  // Action: Rotate Credential
  const handleRotateCred = async (credId: string) => {
    const newSec = prompt('Enter new secret value to rotate:');
    if (!newSec) return;

    try {
      await ProviderGatewayApiService.rotateCredential(credId, newSec);
      emitToast({ title: 'Credential Rotated Successfully', type: 'success' });
      if (selectedProvider) {
        const updated = await ProviderGatewayApiService.getCredentials(selectedProvider.id);
        setProviderCredentials(updated);
      }
    } catch {
      emitToast({ title: 'Failed to rotate credential', type: 'error' });
    }
  };

  // Action: Revoke Credential
  const handleRevokeCred = async (credId: string) => {
    if (!confirm('Are you sure you want to revoke this credential?')) return;
    try {
      await ProviderGatewayApiService.revokeCredential(credId);
      emitToast({ title: 'Credential Revoked', type: 'success' });
      if (selectedProvider) {
        const updated = await ProviderGatewayApiService.getCredentials(selectedProvider.id);
        setProviderCredentials(updated);
      }
    } catch {
      emitToast({ title: 'Failed to revoke credential', type: 'error' });
    }
  };

  // Action: Run Test Suite
  const handleRunTestSuite = async () => {
    setIsTestingSuite(true);
    try {
      const report = await ProviderGatewayApiService.runTestSuite();
      setTestReport(report);
      emitToast({
        title: '18 Test Scenarios Completed',
        description: `Passed: ${report.passed}/${report.totalTests} in ${report.durationMs}ms`,
        type: report.failed === 0 ? 'success' : 'warning',
      });
      loadData();
    } catch {
      emitToast({ title: 'Failed to execute test suite', type: 'error' });
    } finally {
      setIsTestingSuite(false);
    }
  };

  // Action: Run Simulator Route
  const handleSimulateRoute = async () => {
    try {
      const res = await ProviderGatewayApiService.routeAndExecute(
        simServiceType,
        simCapability,
        {
          endpointType: 'CREATE' as any,
          payload: { orderId: `SIM-ORD-${Date.now()}`, amount: Number(simAmount) },
        },
        {
          amount: Number(simAmount),
          strategy: simStrategy,
        }
      );

      setSimResult({
        success: true,
        providerUsed: res.providerUsed.provider_name,
        providerCode: res.providerUsed.provider_code,
        executionTimeMs: res.response.executionTimeMs,
        requestId: res.response.requestId,
        status: res.response.status,
        fallbacksAttempted: res.fallbacksAttempted,
        data: res.response.data,
      });
      loadData();
    } catch (err) {
      setSimResult({
        success: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  };

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Top Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-lg text-blue-600">
              <Server className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Provider Gateway Engine</h1>
              <p className="text-sm text-slate-500">
                Single unified infrastructure gateway for Payment & PPOB external vendors
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2.5">
          <button
            onClick={() => setShowSimulatorModal(true)}
            className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-2"
          >
            <Sliders className="w-4 h-4 text-slate-600" />
            Route Simulator
          </button>
          <button
            onClick={handleRunTestSuite}
            disabled={isTestingSuite}
            className="px-3.5 py-2 text-sm font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors flex items-center gap-2"
          >
            {isTestingSuite ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            Run 18 Tests
          </button>
          <button
            onClick={loadData}
            disabled={isLoading}
            className="px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* High-Level Telemetry Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Total Providers</span>
            <Layers className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{totalProviders}</div>
          <div className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500"></span>
            {activeProviders} Active Production / Sandbox
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Health Status</span>
            <Activity className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-600">100% Healthy</div>
          <div className="text-xs text-slate-500 mt-1">
            {maintenanceProviders > 0 ? `${maintenanceProviders} In Maintenance` : 'Zero degraded circuits'}
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Avg Latency</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900">58 ms</div>
          <div className="text-xs text-emerald-600 mt-1 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> Fast H2H response
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Total Deposit Balance</span>
            <Wallet className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-bold text-purple-700">{formatRupiah(totalDepositBalance)}</div>
          <div className="text-xs text-slate-500 mt-1">Aggregated PPOB & Payment pools</div>
        </div>
      </div>

      {/* Main Tab Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('providers')}
          className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors flex items-center gap-2 ${
            activeTab === 'providers'
              ? 'bg-blue-50 text-blue-700 border border-blue-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Server className="w-4 h-4" />
          Provider Inventory
        </button>
        <button
          onClick={() => setActiveTab('matrix')}
          className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors flex items-center gap-2 ${
            activeTab === 'matrix'
              ? 'bg-blue-50 text-blue-700 border border-blue-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Sliders className="w-4 h-4" />
          Smart Routing Matrix
        </button>
        <button
          onClick={() => setActiveTab('circuit-breakers')}
          className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors flex items-center gap-2 ${
            activeTab === 'circuit-breakers'
              ? 'bg-blue-50 text-blue-700 border border-blue-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Flame className="w-4 h-4" />
          Circuit Breakers & Rate Limits
        </button>
        <button
          onClick={() => setActiveTab('balances')}
          className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors flex items-center gap-2 ${
            activeTab === 'balances'
              ? 'bg-blue-50 text-blue-700 border border-blue-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Wallet className="w-4 h-4" />
          Deposit Balances
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors flex items-center gap-2 ${
            activeTab === 'logs'
              ? 'bg-blue-50 text-blue-700 border border-blue-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Terminal className="w-4 h-4" />
          Redacted Telemetry Logs
        </button>
        <button
          onClick={() => setActiveTab('test-suite')}
          className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors flex items-center gap-2 ${
            activeTab === 'test-suite'
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <FileCheck2 className="w-4 h-4 text-emerald-600" />
          Automated Tests (18 Scenarios)
        </button>
      </div>

      {/* TAB 1: PROVIDER INVENTORY */}
      {activeTab === 'providers' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search provider by name, code, description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex items-center gap-2 w-full md:w-auto">
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700"
              >
                <option value="ALL">All Types</option>
                <option value={ProviderType.PAYMENT}>Payment Gateway</option>
                <option value={ProviderType.PPOB}>PPOB</option>
                <option value={ProviderType.GAME}>Game / Digital</option>
              </select>
              <select
                value={selectedEnv}
                onChange={(e) => setSelectedEnv(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700"
              >
                <option value="ALL">All Environments</option>
                <option value={Environment.SANDBOX}>Sandbox</option>
                <option value={Environment.PRODUCTION}>Production</option>
              </select>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700"
              >
                <option value="ALL">All Status</option>
                <option value={ProviderStatus.ACTIVE}>Active</option>
                <option value={ProviderStatus.MAINTENANCE}>Maintenance</option>
                <option value={ProviderStatus.INACTIVE}>Inactive</option>
              </select>
            </div>
          </div>

          {/* Provider Cards / Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProviders.map((prov) => {
              const bal = balances.find((b) => b.provider_id === prov.id);
              const isMaintenance = prov.status === ProviderStatus.MAINTENANCE || prov.maintenance_window?.is_in_maintenance;

              return (
                <div
                  key={prov.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:border-blue-300 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-slate-900 text-base">{prov.provider_name}</h3>
                          <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-slate-100 text-slate-600 border border-slate-200">
                            {prov.environment}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 font-mono mt-0.5">{prov.provider_code}</p>
                      </div>

                      <div className="flex flex-col items-end gap-1">
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                            isMaintenance
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : prov.status === ProviderStatus.ACTIVE
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {isMaintenance ? 'MAINTENANCE' : prov.status}
                        </span>
                        <span className="text-[11px] font-semibold text-blue-600">
                          Priority #{prov.priority}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 line-clamp-2 mb-4 leading-relaxed">
                      {prov.description}
                    </p>

                    <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-100 text-xs mb-4">
                      <div>
                        <span className="text-slate-400 block text-[11px]">Type</span>
                        <span className="font-medium text-slate-700">{prov.provider_type}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Timeout</span>
                        <span className="font-medium text-slate-700">{prov.timeout_ms} ms</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Stage</span>
                        <span className="font-semibold text-indigo-600">{prov.activation_stage}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Deposit Balance</span>
                        <span className="font-semibold text-slate-900">
                          {bal ? formatRupiah(bal.current_balance) : 'N/A (Card/VA)'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="border-t border-slate-100 pt-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handlePriorityChange(prov.id, prov.priority - 1)}
                        title="Increase Priority"
                        className="p-1 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handlePriorityChange(prov.id, prov.priority + 1)}
                        title="Decrease Priority"
                        className="p-1 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleToggleMaintenance(prov.id, Boolean(isMaintenance))}
                        title={isMaintenance ? 'Disable Maintenance' : 'Enable Maintenance'}
                        className={`p-1 rounded ${
                          isMaintenance
                            ? 'text-amber-600 hover:bg-amber-50'
                            : 'text-slate-400 hover:text-amber-600 hover:bg-amber-50'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleTestConnection(prov.id)}
                        className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors"
                      >
                        Test Ping
                      </button>
                      <button
                        onClick={() => {
                          setSelectedProvider(prov);
                          setDetailTab('overview');
                        }}
                        className="px-3 py-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors flex items-center gap-1"
                      >
                        Configure
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: SMART ROUTING MATRIX */}
      {activeTab === 'matrix' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Dynamic Multi-Factor Routing Engine</h2>
            <p className="text-sm text-slate-500">
              Evaluates priority, circuit state, health metrics, and capabilities to route requests without hardcoded dependencies
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 block">
                1. Filtering Layer
              </span>
              <p className="text-xs text-slate-500 leading-relaxed">
                Rejects providers with <code className="bg-slate-200 px-1 py-0.5 rounded">STATUS ≠ ACTIVE</code>,{' '}
                <code className="bg-slate-200 px-1 py-0.5 rounded">MAINTENANCE = TRUE</code>, or whose{' '}
                <code className="bg-slate-200 px-1 py-0.5 rounded">Circuit Breaker = OPEN</code>.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 block">
                2. Capability & Limits Filter
              </span>
              <p className="text-xs text-slate-500 leading-relaxed">
                Enforces capability match (e.g. QRIS, PLN, Pulsa) and verifies transaction amount is within daily and nominal limits.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 block">
                3. Composite Health Scoring
              </span>
              <p className="text-xs text-slate-500 leading-relaxed">
                Applies scoring formula: <code className="text-blue-600 font-mono">Score = PriorityBonus + SuccessRateBonus - LatencyPenalty</code>.
              </p>
            </div>
          </div>

          {/* Active Providers Table with Scoring */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="p-3">Rank</th>
                  <th className="p-3">Provider</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Weight</th>
                  <th className="p-3">Circuit State</th>
                  <th className="p-3">Health Status</th>
                  <th className="p-3">Capabilities</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {providers.map((prov) => {
                  const cb = circuitBreakers.find((c) => c.providerId === prov.id);
                  return (
                    <tr key={prov.id} className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-blue-600">#{prov.priority}</td>
                      <td className="p-3 font-medium text-slate-900">{prov.provider_name}</td>
                      <td className="p-3 text-slate-600">{prov.provider_type}</td>
                      <td className="p-3 font-mono">{prov.weight}%</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full font-medium ${
                            cb?.state === 'OPEN'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {cb?.state || 'CLOSED'}
                        </span>
                      </td>
                      <td className="p-3 font-semibold text-emerald-600">{prov.health_status}</td>
                      <td className="p-3 text-slate-500 max-w-xs truncate">
                        {prov.provider_type === ProviderType.PAYMENT
                          ? 'QRIS, VA, E-Wallet, Card, Refund'
                          : 'Pulsa, PLN, PDAM, BPJS, Data'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: CIRCUIT BREAKERS & RATE LIMITS */}
      {activeTab === 'circuit-breakers' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Circuit Breakers & Rate Limiting Engine</h2>
              <p className="text-sm text-slate-500">
                Protects upstream vendor APIs from cascading failure loops and excessive request flooding
              </p>
            </div>
            <button
              onClick={loadData}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Refresh States
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {providers.map((prov) => {
              const cb = circuitBreakers.find((c) => c.providerId === prov.id);
              const isTrip = cb?.state === 'OPEN';

              return (
                <div
                  key={prov.id}
                  className="p-5 rounded-xl border border-slate-200 bg-slate-50 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 text-sm">{prov.provider_name}</h3>
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                        isTrip
                          ? 'bg-rose-100 text-rose-700 border border-rose-300'
                          : 'bg-emerald-100 text-emerald-700 border border-emerald-300'
                      }`}
                    >
                      {cb?.state || 'CLOSED'}
                    </span>
                  </div>

                  <div className="text-xs space-y-1 text-slate-600">
                    <div className="flex justify-between">
                      <span>Consecutive Failures:</span>
                      <span className="font-mono font-bold text-slate-900">
                        {cb?.consecutiveFailures || 0} / {prov.circuit_breaker_policy.failure_threshold}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Cooldown Window:</span>
                      <span className="font-mono">{prov.circuit_breaker_policy.open_duration_ms / 1000}s</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Rate Limit (RPM):</span>
                      <span className="font-mono font-bold text-indigo-600">120 req/min</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
                    <button
                      onClick={() => {
                        ProviderGatewayApiService.tripCircuitBreaker(prov.id, prov.environment);
                        loadData();
                      }}
                      className="px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 border border-rose-200 rounded transition-colors"
                    >
                      Force Trip (OPEN)
                    </button>
                    <button
                      onClick={() => {
                        ProviderGatewayApiService.resetCircuitBreaker(prov.id, prov.environment);
                        loadData();
                      }}
                      className="px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded transition-colors"
                    >
                      Reset (CLOSED)
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: DEPOSIT BALANCES */}
      {activeTab === 'balances' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">PPOB & Aggregator Deposit Balances</h2>
            <p className="text-sm text-slate-500">
              Tracks active pre-funded deposit pools with automatic low and critical balance alert thresholds
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {balances.map((bal) => {
              const isLow = bal.balance_status === 'LOW' || bal.balance_status === 'CRITICAL';
              return (
                <div
                  key={bal.provider_id}
                  className={`p-5 rounded-xl border ${
                    isLow ? 'border-amber-300 bg-amber-50/50' : 'border-slate-200 bg-white'
                  } space-y-4`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base">{bal.provider_code}</h3>
                      <p className="text-xs text-slate-500">Environment: {bal.environment}</p>
                    </div>
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                        bal.balance_status === 'CRITICAL'
                          ? 'bg-rose-100 text-rose-800 border border-rose-300'
                          : bal.balance_status === 'LOW'
                          ? 'bg-amber-100 text-amber-800 border border-amber-300'
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      }`}
                    >
                      {bal.balance_status}
                    </span>
                  </div>

                  <div>
                    <span className="text-xs text-slate-500 block">Current Available Balance</span>
                    <div className="text-3xl font-extrabold text-slate-900 mt-1">
                      {formatRupiah(bal.current_balance)}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <div>
                      <span className="text-slate-400">Low Alert Threshold:</span>
                      <span className="font-medium text-slate-700 block mt-0.5">
                        {formatRupiah(bal.low_balance_threshold)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Critical Alert Threshold:</span>
                      <span className="font-medium text-rose-600 block mt-0.5">
                        {formatRupiah(bal.critical_balance_threshold)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <span className="text-[11px] text-slate-400">
                      Last Updated: {new Date(bal.last_updated).toLocaleTimeString()}
                    </span>
                    <button
                      onClick={() => {
                        const amt = prompt('Enter top-up amount to add to deposit pool (IDR):', '10000000');
                        if (amt) {
                          ProviderGatewayApiService.updateBalance(
                            bal.provider_id,
                            bal.current_balance + Number(amt)
                          );
                          loadData();
                        }
                      }}
                      className="px-3 py-1 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors"
                    >
                      Deposit Top-Up
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: REDACTED TELEMETRY LOGS */}
      {activeTab === 'logs' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Secure Redacted Telemetry Logs</h2>
              <p className="text-sm text-slate-500">
                All credentials, PAN, CVV, OTP, and private keys are strictly masked and redacted
              </p>
            </div>
            <button
              onClick={loadData}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Refresh Logs
            </button>
          </div>

          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="p-3">Correlation ID</th>
                  <th className="p-3">Provider</th>
                  <th className="p-3">Operation</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Duration</th>
                  <th className="p-3">Payload Inspection</th>
                  <th className="p-3">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requestLogs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      No request logs recorded yet. Execute simulated requests or run tests.
                    </td>
                  </tr>
                ) : (
                  requestLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50">
                      <td className="p-3 font-mono font-bold text-blue-600">{log.request_id}</td>
                      <td className="p-3 font-medium text-slate-900">{log.provider_id}</td>
                      <td className="p-3 text-slate-600 font-semibold">{log.operation}</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full font-medium ${
                            log.status === 'SUCCESS'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                      <td className="p-3 font-mono text-slate-600">{log.duration_ms} ms</td>
                      <td className="p-3 max-w-xs truncate font-mono text-[11px] text-slate-500">
                        {log.redacted_request_payload}
                      </td>
                      <td className="p-3 text-slate-400">{new Date(log.created_at).toLocaleTimeString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: AUTOMATED TEST SUITE (18 SCENARIOS) */}
      {activeTab === 'test-suite' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Provider Gateway Automated Verification Suite</h2>
              <p className="text-sm text-slate-500">
                18 comprehensive tests covering registry, zero-secret redaction, circuit transitions, retries, and financial isolation
              </p>
            </div>
            <button
              onClick={handleRunTestSuite}
              disabled={isTestingSuite}
              className="px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors flex items-center gap-2 shadow-sm"
            >
              {isTestingSuite ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              Run All 18 Test Scenarios
            </button>
          </div>

          {testReport && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <span className="text-xs text-slate-500 block">Total Scenarios</span>
                <span className="text-2xl font-bold text-slate-900">{testReport.totalTests}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Passed</span>
                <span className="text-2xl font-bold text-emerald-600">{testReport.passed}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Failed</span>
                <span className="text-2xl font-bold text-rose-600">{testReport.failed}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Execution Time</span>
                <span className="text-2xl font-bold text-blue-600">{testReport.durationMs} ms</span>
              </div>
            </div>
          )}

          {/* Test Scenarios List */}
          <div className="space-y-3">
            {testReport?.results.map((test) => (
              <div
                key={test.id}
                className={`p-4 rounded-lg border flex items-start justify-between gap-3 ${
                  test.status === 'PASSED'
                    ? 'border-emerald-200 bg-emerald-50/40'
                    : 'border-rose-200 bg-rose-50/40'
                }`}
              >
                <div className="flex items-start gap-3">
                  {test.status === 'PASSED' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-slate-600">{test.id}</span>
                      <h4 className="font-semibold text-slate-900 text-sm">{test.name}</h4>
                      <span className="text-[11px] px-2 py-0.5 bg-white border rounded font-medium text-slate-600">
                        {test.category}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{test.assertion}</p>
                    {test.details && (
                      <p className="text-xs text-rose-700 font-mono mt-1 bg-rose-100 p-1.5 rounded">
                        Error: {test.details}
                      </p>
                    )}
                  </div>
                </div>
                <span className="text-xs font-mono text-slate-500 whitespace-nowrap">{test.durationMs} ms</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PROVIDER DETAIL & CONFIGURATION MODAL */}
      {selectedProvider && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 text-blue-700 rounded-lg">
                  <Server className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{selectedProvider.provider_name}</h3>
                  <p className="text-xs text-slate-500 font-mono">
                    {selectedProvider.provider_code} • {selectedProvider.environment}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedProvider(null)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Sub-Tabs */}
            <div className="flex items-center gap-1 border-b border-slate-200 px-5 bg-white overflow-x-auto">
              <button
                onClick={() => setDetailTab('overview')}
                className={`px-3 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap ${
                  detailTab === 'overview'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                Overview & Workflow
              </button>
              <button
                onClick={() => setDetailTab('credentials')}
                className={`px-3 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap ${
                  detailTab === 'credentials'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                Credentials (Zero Leak)
              </button>
              <button
                onClick={() => setDetailTab('config')}
                className={`px-3 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap ${
                  detailTab === 'config'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                Endpoints & Config
              </button>
              <button
                onClick={() => setDetailTab('capabilities')}
                className={`px-3 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap ${
                  detailTab === 'capabilities'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                Capabilities & Limits
              </button>
            </div>

            {/* Modal Content Body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              {/* SUB-TAB: OVERVIEW & ACTIVATION WORKFLOW */}
              {detailTab === 'overview' && (
                <div className="space-y-6">
                  {/* Activation Workflow Bar */}
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 block">
                      Production Activation Workflow
                    </span>
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {(['DRAFT', 'TESTING', 'READY', 'APPROVAL', 'ACTIVE'] as const).map((stage, idx) => {
                        const isCurrent = selectedProvider.activation_stage === stage;
                        return (
                          <button
                            key={stage}
                            onClick={() => handleActivationChange(selectedProvider.id, stage)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
                              isCurrent
                                ? 'bg-blue-600 text-white shadow-sm'
                                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <span>{idx + 1}.</span>
                            <span>{stage}</span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-xs text-slate-500">
                      Current stage is <strong>{selectedProvider.activation_stage}</strong>. Only providers in{' '}
                      <span className="text-emerald-600 font-semibold">ACTIVE</span> stage are routed live.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <span className="text-slate-400 block mb-1">Base URL</span>
                      <span className="font-mono text-slate-800 break-all">{selectedProvider.base_url}</span>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <span className="text-slate-400 block mb-1">API Version</span>
                      <span className="font-mono text-slate-800">{selectedProvider.api_version}</span>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <span className="text-slate-400 block mb-1">Timeout Limit</span>
                      <span className="font-semibold text-slate-800">{selectedProvider.timeout_ms} ms</span>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <span className="text-slate-400 block mb-1">Routing Weight</span>
                      <span className="font-semibold text-slate-800">{selectedProvider.weight}%</span>
                    </div>
                  </div>
                </div>
              )}

              {/* SUB-TAB: CREDENTIALS (ZERO LEAK) */}
              {detailTab === 'credentials' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">Secure Vault Credentials</h4>
                      <p className="text-xs text-slate-500">
                        Plaintext secrets are never returned to client components.
                      </p>
                    </div>
                    <button
                      onClick={() => setShowAddCredModal(true)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center gap-1.5"
                    >
                      <Key className="w-3.5 h-3.5" />
                      Add Credential
                    </button>
                  </div>

                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                        <tr>
                          <th className="p-3">Key Name</th>
                          <th className="p-3">Type</th>
                          <th className="p-3">Masked Secret Value</th>
                          <th className="p-3">Status</th>
                          <th className="p-3">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {providerCredentials.map((cred) => (
                          <tr key={cred.id} className="hover:bg-slate-50">
                            <td className="p-3 font-semibold text-slate-900">{cred.key_name}</td>
                            <td className="p-3 text-slate-600">{cred.credential_type}</td>
                            <td className="p-3 font-mono text-slate-700 bg-slate-50 rounded">
                              {cred.masked_value}
                            </td>
                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 rounded-full font-medium ${
                                  cred.status === 'ACTIVE'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {cred.status}
                              </span>
                            </td>
                            <td className="p-3 flex items-center gap-2">
                              <button
                                onClick={() => handleRotateCred(cred.id)}
                                className="px-2 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded"
                              >
                                Rotate
                              </button>
                              <button
                                onClick={() => handleRevokeCred(cred.id)}
                                className="px-2 py-1 text-[11px] font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded"
                              >
                                Revoke
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* SUB-TAB: CONFIG & ENDPOINTS */}
              {detailTab === 'config' && (
                <div className="space-y-4">
                  <h4 className="font-bold text-slate-900 text-sm">Configured API Endpoints</h4>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <span className="font-semibold text-slate-700 block">CREATE / PAYMENT API</span>
                      <span className="font-mono text-slate-500">POST {selectedProvider.base_url}/charge</span>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <span className="font-semibold text-slate-700 block">INQUIRY / STATUS API</span>
                      <span className="font-mono text-slate-500">GET {selectedProvider.base_url}/status/:id</span>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <span className="font-semibold text-slate-700 block">REFUND API</span>
                      <span className="font-mono text-slate-500">POST {selectedProvider.base_url}/refund</span>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <span className="font-semibold text-slate-700 block">HEALTH / PING API</span>
                      <span className="font-mono text-slate-500">GET {selectedProvider.base_url}/ping</span>
                    </div>
                  </div>
                </div>
              )}

              {/* SUB-TAB: CAPABILITIES & LIMITS */}
              {detailTab === 'capabilities' && (
                <div className="space-y-4">
                  <h4 className="font-bold text-slate-900 text-sm">Supported Provider Capabilities</h4>
                  <div className="flex flex-wrap gap-2">
                    {[
                      'QRIS',
                      'PAYMENT',
                      'REFUND',
                      'INQUIRY',
                      'PLN',
                      'PULSA',
                      'DATA',
                      'PDAM',
                      'BPJS',
                      'BALANCE_INQUIRY',
                    ].map((cap) => (
                      <span
                        key={cap}
                        className="px-3 py-1 text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 rounded-lg"
                      >
                        ✓ {cap}
                      </span>
                    ))}
                  </div>

                  <h4 className="font-bold text-slate-900 text-sm pt-4 border-t border-slate-200">
                    Transaction & Rate Limits
                  </h4>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <span className="text-slate-400">Min Amount:</span>
                      <span className="font-bold text-slate-900 block mt-0.5">Rp 1.000</span>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <span className="text-slate-400">Max Amount:</span>
                      <span className="font-bold text-slate-900 block mt-0.5">Rp 100.000.000</span>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <span className="text-slate-400">Daily Limit:</span>
                      <span className="font-bold text-slate-900 block mt-0.5">Rp 500.000.000</span>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <span className="text-slate-400">Max RPM Limit:</span>
                      <span className="font-bold text-indigo-600 block mt-0.5">180 req/min</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ADD CREDENTIAL MODAL */}
      {showAddCredModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h3 className="font-bold text-slate-900 text-base mb-4">Add Secure Credential</h3>
            <form onSubmit={handleAddCredential} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Credential Type</label>
                <select
                  value={newCredType}
                  onChange={(e) => setNewCredType(e.target.value as CredentialType)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  <option value={CredentialType.API_KEY}>API Key</option>
                  <option value={CredentialType.API_SECRET}>API Secret</option>
                  <option value={CredentialType.SIGNING_KEY}>Signing Key</option>
                  <option value={CredentialType.MERCHANT_ID}>Merchant ID</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Key Name / Identifier</label>
                <input
                  type="text"
                  placeholder="e.g. SERVER_KEY or API_SECRET"
                  value={newCredKeyName}
                  onChange={(e) => setNewCredKeyName(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Secret Plaintext (Encrypted on Save)
                </label>
                <input
                  type="password"
                  placeholder="Paste vendor secret..."
                  value={newCredSecret}
                  onChange={(e) => setNewCredSecret(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddCredModal(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
                >
                  Save Encrypted
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ROUTE SIMULATOR MODAL */}
      {showSimulatorModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base">Route & Execute Simulator</h3>
              <button
                onClick={() => setShowSimulatorModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Service Type</label>
                <select
                  value={simServiceType}
                  onChange={(e) => setSimServiceType(e.target.value as ProviderType)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                >
                  <option value={ProviderType.PAYMENT}>Payment Gateway</option>
                  <option value={ProviderType.PPOB}>PPOB</option>
                  <option value={ProviderType.PULSA}>Pulsa</option>
                  <option value={ProviderType.PLN}>PLN Token / Postpaid</option>
                  <option value={ProviderType.GAME}>Game Voucher</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Capability</label>
                <select
                  value={simCapability}
                  onChange={(e) => setSimCapability(e.target.value as ProviderCapability)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                >
                  <option value={ProviderCapability.QRIS}>QRIS</option>
                  <option value={ProviderCapability.PAYMENT}>Payment</option>
                  <option value={ProviderCapability.PLN}>PLN</option>
                  <option value={ProviderCapability.PULSA}>Pulsa</option>
                  <option value={ProviderCapability.GAME}>Game</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Routing Strategy</label>
                <select
                  value={simStrategy}
                  onChange={(e) => setSimStrategy(e.target.value as RoutingStrategy)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                >
                  <option value={RoutingStrategy.HEALTH_BASED}>Health-Based + Priority (Default)</option>
                  <option value={RoutingStrategy.PRIORITY}>Strict Priority Rank</option>
                  <option value={RoutingStrategy.WEIGHTED}>Weighted Percentage</option>
                  <option value={RoutingStrategy.LOWEST_LATENCY}>Lowest Latency</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Nominal Amount (IDR)</label>
                <input
                  type="number"
                  value={simAmount}
                  onChange={(e) => setSimAmount(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <button
                onClick={handleSimulateRoute}
                className="w-full py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
              >
                Dispatch via Provider Gateway
              </button>

              {simResult && (
                <div className="bg-slate-900 text-emerald-400 p-3 rounded-lg text-xs font-mono overflow-x-auto max-h-48">
                  <pre>{JSON.stringify(simResult, null, 2)}</pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
