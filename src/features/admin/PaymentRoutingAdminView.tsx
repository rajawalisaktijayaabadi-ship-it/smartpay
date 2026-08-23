import React, { useState, useEffect } from 'react';
import {
  GitBranch,
  ShieldCheck,
  Zap,
  Sliders,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Play,
  RotateCw,
  Plus,
  Trash2,
  ArrowRight,
  TrendingUp,
  Clock,
  Search,
  Activity,
  Layers,
  HelpCircle,
  Eye,
  AlertOctagon,
  RefreshCw,
  Settings,
  Flame,
  Check,
  X,
  ExternalLink,
  Percent,
} from 'lucide-react';
import {
  ConditionOperator,
  Environment,
  FailureCategory,
  FinancialInquiryStatus,
  OverrideMode,
  ProductAvailabilityStatus,
  ProviderScoreBreakdown,
  RoutingAttemptEntity,
  RoutingConditionField,
  RoutingDecisionEntity,
  RoutingOverrideEntity,
  RoutingRequest,
  RoutingRuleEntity,
  RoutingStrategyType,
  SmartScoreWeightConfig,
} from '../../types/payment-routing';
import {
  HealthStatus,
  PaymentProviderEntity,
  ProviderStatus,
  ProviderType,
} from '../../types/provider-gateway';
import { PaymentMethodCode } from '../../types/payment-method';
import { PaymentRoutingApiService } from '../../services/payment-routing-api.service';
import { RoutingSimulationResult } from '../../services/payment-routing/payment-routing-simulator.service';
import { TestSuiteSummary } from '../../services/payment-routing/payment-routing-test-suite.service';

export const PaymentRoutingAdminView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<
    'rules' | 'scoring' | 'overrides' | 'simulator' | 'analytics' | 'tests'
  >('scoring');

  // Core Data States
  const [providers, setProviders] = useState<PaymentProviderEntity[]>([]);
  const [rules, setRules] = useState<RoutingRuleEntity[]>([]);
  const [overrides, setOverrides] = useState<RoutingOverrideEntity[]>([]);
  const [weights, setWeights] = useState<SmartScoreWeightConfig>({
    success_rate_weight: 30,
    availability_weight: 20,
    response_time_weight: 15,
    health_weight: 15,
    priority_weight: 10,
    cost_weight: 10,
  });
  const [decisions, setDecisions] = useState<RoutingDecisionEntity[]>([]);
  const [failoverMetrics, setFailoverMetrics] = useState<any>({
    totalFailovers: 0,
    failoverSuccessRate: 94.2,
    topFailedProvider: 'MIDTRANS',
    topFallbackProvider: 'XENDIT',
    avgFailoverTimeMs: 420,
  });

  // Simulator States
  const [simServiceType, setSimServiceType] = useState<ProviderType>(ProviderType.PAYMENT);
  const [simPaymentMethod, setSimPaymentMethod] = useState<string>(PaymentMethodCode.QRIS);
  const [simProductId, setSimProductId] = useState<string>('prod_chan_qris');
  const [simAmount, setSimAmount] = useState<number>(250000);
  const [simSegment, setSimSegment] = useState<'REGULAR' | 'VIP' | 'ENTERPRISE'>('REGULAR');
  const [simEnvironment, setSimEnvironment] = useState<Environment>(Environment.SANDBOX);
  const [simStrategy, setSimStrategy] = useState<RoutingStrategyType>(RoutingStrategyType.SMART_SCORE);
  const [simulationResult, setSimulationResult] = useState<RoutingSimulationResult | null>(null);

  // Test Suite States
  const [testSummary, setTestSummary] = useState<TestSuiteSummary | null>(null);
  const [isRunningTests, setIsRunningTests] = useState(false);

  // Modals & UI Controls
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);
  const [isOverrideModalOpen, setIsOverrideModalOpen] = useState(false);
  const [selectedDecisionForModal, setSelectedDecisionForModal] = useState<RoutingDecisionEntity | null>(null);
  const [activeDecisionAttempts, setActiveDecisionAttempts] = useState<RoutingAttemptEntity[]>([]);
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Rule Form State
  const [newRuleName, setNewRuleName] = useState('');
  const [newRuleDesc, setNewRuleDesc] = useState('');
  const [newRulePriority, setNewRulePriority] = useState<number>(5);
  const [newRuleServiceType, setNewRuleServiceType] = useState<ProviderType | 'ALL'>('ALL');
  const [newRulePaymentMethod, setNewRulePaymentMethod] = useState<string>('ALL');
  const [newRuleActionType, setNewRuleActionType] = useState<'PREFER_PROVIDER' | 'FORCE_PROVIDER' | 'EXCLUDE_PROVIDER'>('PREFER_PROVIDER');
  const [newRuleProviderId, setNewRuleProviderId] = useState<string>('prov_midtrans');
  const [newRuleBonusScore, setNewRuleBonusScore] = useState<number>(20);

  // Override Form State
  const [newOvrProviderId, setNewOvrProviderId] = useState('prov_tripay');
  const [newOvrMode, setNewOvrMode] = useState<OverrideMode>(OverrideMode.FORCE_PROVIDER);
  const [newOvrReason, setNewOvrReason] = useState('');
  const [newOvrDurationHours, setNewOvrDurationHours] = useState<number>(24);

  // Initialize and load data
  const loadAllData = () => {
    try {
      PaymentRoutingApiService.initialize();
      setProviders(PaymentRoutingApiService.getProviders());
      setRules(PaymentRoutingApiService.getRules());
      setOverrides(PaymentRoutingApiService.getOverrides());
      setWeights(PaymentRoutingApiService.getScoreWeights());
      setDecisions(PaymentRoutingApiService.getDecisions());
      setFailoverMetrics(PaymentRoutingApiService.getFailoverMetrics());

      // Run initial default simulation
      const defaultSim = PaymentRoutingApiService.simulateRouting({
        serviceType: ProviderType.PAYMENT,
        paymentMethod: PaymentMethodCode.QRIS,
        productId: 'prod_chan_qris',
        amount: 250000,
        strategy: RoutingStrategyType.SMART_SCORE,
      });
      setSimulationResult(defaultSim);
    } catch (err: any) {
      console.error('Error loading routing data:', err);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedbackMessage({ type, text });
    setTimeout(() => setFeedbackMessage(null), 4000);
  };

  // Rule Handlers
  const handleToggleRule = (ruleId: string) => {
    try {
      const updated = PaymentRoutingApiService.toggleRule(ruleId);
      setRules(PaymentRoutingApiService.getRules());
      showFeedback(`Rule "${updated.name}" is now ${updated.status}.`);
      runSimulation();
    } catch (err: any) {
      showFeedback(err.message, 'error');
    }
  };

  const handleDeleteRule = (ruleId: string) => {
    try {
      PaymentRoutingApiService.deleteRule(ruleId);
      setRules(PaymentRoutingApiService.getRules());
      showFeedback('Routing rule successfully deleted.');
      runSimulation();
    } catch (err: any) {
      showFeedback(err.message, 'error');
    }
  };

  const handleCreateRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleName) {
      showFeedback('Rule name is required.', 'error');
      return;
    }

    try {
      const targetProv = providers.find((p) => p.id === newRuleProviderId);
      PaymentRoutingApiService.createRule({
        name: newRuleName,
        description: newRuleDesc || 'Custom routing policy defined via Admin CMS',
        status: 'ACTIVE',
        priority: Number(newRulePriority),
        environment: 'ALL',
        service_type: newRuleServiceType,
        payment_method: newRulePaymentMethod,
        conditions: [],
        actions: [
          {
            actionType: newRuleActionType,
            providerId: newRuleProviderId,
            providerCode: targetProv ? targetProv.provider_code : newRuleProviderId,
            customBonusScore: Number(newRuleBonusScore),
          },
        ],
      });

      setRules(PaymentRoutingApiService.getRules());
      setIsRuleModalOpen(false);
      setNewRuleName('');
      setNewRuleDesc('');
      showFeedback('New routing rule successfully created and activated.');
      runSimulation();
    } catch (err: any) {
      showFeedback(err.message, 'error');
    }
  };

  // Override Handlers
  const handleCreateOverride = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOvrReason) {
      showFeedback('Override reason is required for audit trails.', 'error');
      return;
    }

    try {
      const now = new Date();
      const end = new Date(now.getTime() + newOvrDurationHours * 3600000);
      const targetProv = providers.find((p) => p.id === newOvrProviderId);

      PaymentRoutingApiService.createOverride({
        provider_id: newOvrProviderId,
        provider_code: targetProv ? targetProv.provider_code : newOvrProviderId,
        environment: 'ALL',
        mode: newOvrMode,
        start_at: now.toISOString(),
        end_at: end.toISOString(),
        reason: newOvrReason,
        created_by: 'admin@gateway.local',
      });

      setOverrides(PaymentRoutingApiService.getOverrides());
      setIsOverrideModalOpen(false);
      setNewOvrReason('');
      showFeedback(`Manual Override (${newOvrMode}) activated for ${targetProv?.provider_code || newOvrProviderId}.`);
      runSimulation();
    } catch (err: any) {
      showFeedback(err.message, 'error');
    }
  };

  const handleRevokeOverride = (overrideId: string) => {
    try {
      PaymentRoutingApiService.revokeOverride(overrideId);
      setOverrides(PaymentRoutingApiService.getOverrides());
      showFeedback('Manual override revoked immediately.');
      runSimulation();
    } catch (err: any) {
      showFeedback(err.message, 'error');
    }
  };

  const handleEmergencyDisable = (providerId: string) => {
    const prov = providers.find((p) => p.id === providerId);
    if (!confirm(`EMERGENCY SHIELD: Are you sure you want to completely exclude and isolate ${prov?.provider_name || providerId} from all live routing for 24 hours?`)) {
      return;
    }

    try {
      PaymentRoutingApiService.emergencyDisable(
        providerId,
        'Emergency isolation initiated from CMS due to reported latency / anomaly'
      );
      setOverrides(PaymentRoutingApiService.getOverrides());
      showFeedback(`EMERGENCY: ${prov?.provider_code || providerId} is now isolated and excluded from routing.`);
      runSimulation();
    } catch (err: any) {
      showFeedback(err.message, 'error');
    }
  };

  // Weight Slider Handlers
  const handleWeightChange = (key: keyof SmartScoreWeightConfig, val: number) => {
    const updated = PaymentRoutingApiService.updateScoreWeights({ [key]: val });
    setWeights(updated);
    runSimulation();
  };

  // Simulator Handler
  const runSimulation = () => {
    try {
      const res = PaymentRoutingApiService.simulateRouting({
        serviceType: simServiceType,
        paymentMethod: simPaymentMethod,
        productId: simProductId,
        amount: Number(simAmount),
        customerSegment: simSegment,
        environment: simEnvironment,
        strategy: simStrategy,
      });
      setSimulationResult(res);
    } catch (err: any) {
      console.error('Simulation error:', err);
    }
  };

  // Automated Test Suite Runner
  const handleRunTestSuite = async () => {
    setIsRunningTests(true);
    try {
      const res = await PaymentRoutingApiService.runTestSuite();
      setTestSummary(res);
      loadAllData();
      showFeedback(`Test Suite Completed: ${res.passed}/${res.total} Scenarios Passed!`);
    } catch (err: any) {
      showFeedback(`Test suite failed: ${err.message}`, 'error');
    } finally {
      setIsRunningTests(false);
    }
  };

  // View Decision Chain Modal
  const handleOpenDecisionModal = (decision: RoutingDecisionEntity) => {
    setSelectedDecisionForModal(decision);
    const attempts = PaymentRoutingApiService.getAttemptsByTxId(decision.transaction_id);
    setActiveDecisionAttempts(attempts);
  };

  return (
    <div id="payment-routing-admin-view" className="space-y-6">
      {/* Top Banner & Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm text-white relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="p-1.5 bg-blue-500/20 text-blue-400 rounded-md">
                <GitBranch className="w-5 h-5" />
              </div>
              <h1 className="text-xl font-bold tracking-tight">Payment Routing & Failover Engine</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> Financial Safe Failover Active
              </span>
            </div>
            <p className="text-slate-400 text-sm max-w-2xl">
              Intelligent multi-factor provider selection, normalized scoring, business routing rules, and safe failure verification to prevent duplicate customer charges.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              id="btn-quick-run-tests"
              onClick={handleRunTestSuite}
              disabled={isRunningTests}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-lg transition shadow-sm disabled:opacity-50"
            >
              {isRunningTests ? (
                <>
                  <RotateCw className="w-3.5 h-3.5 animate-spin" /> Running Verification Suite...
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" /> Run 8-Scenario Verification
                </>
              )}
            </button>

            <button
              id="btn-open-override-modal"
              onClick={() => setIsOverrideModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg border border-slate-700 transition"
            >
              <AlertOctagon className="w-3.5 h-3.5 text-amber-400" /> Manual Override
            </button>
          </div>
        </div>

        {/* Global Key Metric Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-5 border-t border-slate-800">
          <div>
            <div className="text-xs text-slate-400 font-medium">Active Business Rules</div>
            <div className="text-lg font-bold text-slate-100 flex items-center gap-1.5 mt-0.5">
              {rules.filter((r) => r.status === 'ACTIVE').length} / {rules.length}
              <span className="text-xs font-normal text-emerald-400">Rules Loaded</span>
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-400 font-medium">Active Manual Overrides</div>
            <div className="text-lg font-bold text-slate-100 flex items-center gap-1.5 mt-0.5">
              {overrides.filter((o) => o.status === 'ACTIVE').length}
              <span className="text-xs font-normal text-amber-400">Time-Bound</span>
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-400 font-medium">Failover Success Rate</div>
            <div className="text-lg font-bold text-emerald-400 flex items-center gap-1.5 mt-0.5">
              <TrendingUp className="w-4 h-4" /> {failoverMetrics.failoverSuccessRate}%
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-400 font-medium">Avg Failover Latency</div>
            <div className="text-lg font-bold text-slate-100 flex items-center gap-1.5 mt-0.5">
              <Clock className="w-4 h-4 text-blue-400" /> {failoverMetrics.avgFailoverTimeMs}ms
            </div>
          </div>
        </div>
      </div>

      {/* Toast Feedback */}
      {feedbackMessage && (
        <div
          id="routing-feedback-toast"
          className={`p-4 rounded-lg flex items-center gap-3 border transition-all ${
            feedbackMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedbackMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span className="text-sm font-medium">{feedbackMessage.text}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="border-b border-slate-200 bg-white rounded-t-xl px-4 pt-2">
        <nav className="flex space-x-2 sm:space-x-4 overflow-x-auto" aria-label="Tabs">
          {[
            { id: 'scoring', label: 'Smart Scoring & Matrix', icon: Sliders },
            { id: 'rules', label: 'Routing Rules', icon: GitBranch, count: rules.length },
            { id: 'overrides', label: 'Manual Overrides', icon: AlertOctagon, count: overrides.filter((o) => o.status === 'ACTIVE').length },
            { id: 'simulator', label: 'Routing Simulator', icon: Zap },
            { id: 'analytics', label: 'Failover Analytics & Logs', icon: Activity, count: decisions.length },
            { id: 'tests', label: 'Automated Test Suite', icon: CheckCircle2, count: testSummary ? `${testSummary.passed}/${testSummary.total}` : '8 Scenarios' },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`tab-nav-${tab.id}`}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  if (tab.id === 'simulator') runSimulation();
                }}
                className={`py-3 px-3.5 border-b-2 font-medium text-xs sm:text-sm whitespace-nowrap flex items-center gap-2 transition ${
                  isActive
                    ? 'border-blue-600 text-blue-600 font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                {tab.label}
                {tab.count !== undefined && (
                  <span
                    className={`ml-1 text-[11px] px-2 py-0.5 rounded-full ${
                      isActive ? 'bg-blue-100 text-blue-700 font-bold' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* TAB 1: SMART SCORING & WEIGHTS MATRIX */}
      {activeTab === 'scoring' && (
        <div id="tab-content-scoring" className="space-y-6">
          {/* Weights Tuning Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-100 gap-2">
              <div>
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-blue-600" /> Multi-Factor Scoring Weights
                </h3>
                <p className="text-xs text-slate-500">
                  Configure the relative weight of each metric in the Smart Score algorithm (Total: 100%).
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-2.5 py-1 rounded bg-blue-50 text-blue-700 border border-blue-200">
                  Total: {(Object.values(weights) as number[]).reduce((a, b) => Number(a) + Number(b), 0)}%
                </span>
                <button
                  onClick={() => {
                    const defaultWeights = {
                      success_rate_weight: 30,
                      availability_weight: 20,
                      response_time_weight: 15,
                      health_weight: 15,
                      priority_weight: 10,
                      cost_weight: 10,
                    };
                    PaymentRoutingApiService.updateScoreWeights(defaultWeights);
                    setWeights(defaultWeights);
                    showFeedback('Restored default recommended scoring weights.');
                    runSimulation();
                  }}
                  className="text-xs text-slate-500 hover:text-slate-800 underline"
                >
                  Reset Defaults
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                  <span className="flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-600" /> Success Rate Weight
                  </span>
                  <span className="font-bold text-blue-600">{weights.success_rate_weight}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="60"
                  value={weights.success_rate_weight}
                  onChange={(e) => handleWeightChange('success_rate_weight', Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
                <p className="text-[11px] text-slate-400 mt-1">Evaluates historical success percentage (0-100)</p>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" /> Product Availability Weight
                  </span>
                  <span className="font-bold text-blue-600">{weights.availability_weight}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="50"
                  value={weights.availability_weight}
                  onChange={(e) => handleWeightChange('availability_weight', Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
                <p className="text-[11px] text-slate-400 mt-1">Guarantees supplier has the SKU in stock</p>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-amber-600" /> Response Time (P95) Weight
                  </span>
                  <span className="font-bold text-blue-600">{weights.response_time_weight}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="40"
                  value={weights.response_time_weight}
                  onChange={(e) => handleWeightChange('response_time_weight', Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
                <p className="text-[11px] text-slate-400 mt-1">Favors lower sub-second latency providers</p>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                  <span className="flex items-center gap-1">
                    <Activity className="w-3.5 h-3.5 text-purple-600" /> Health Status Weight
                  </span>
                  <span className="font-bold text-blue-600">{weights.health_weight}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="40"
                  value={weights.health_weight}
                  onChange={(e) => handleWeightChange('health_weight', Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
                <p className="text-[11px] text-slate-400 mt-1">HEALTHY (100), DEGRADED (50), DOWN (0)</p>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                  <span className="flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-slate-600" /> Base Priority Weight
                  </span>
                  <span className="font-bold text-blue-600">{weights.priority_weight}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="30"
                  value={weights.priority_weight}
                  onChange={(e) => handleWeightChange('priority_weight', Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
                <p className="text-[11px] text-slate-400 mt-1">Configured commercial priority rank tier</p>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                  <span className="flex items-center gap-1">
                    <Percent className="w-3.5 h-3.5 text-teal-600" /> Transaction Cost Weight
                  </span>
                  <span className="font-bold text-blue-600">{weights.cost_weight}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="30"
                  value={weights.cost_weight}
                  onChange={(e) => handleWeightChange('cost_weight', Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
                <p className="text-[11px] text-slate-400 mt-1">Scores lower MDR / transaction fees higher</p>
              </div>
            </div>
          </div>

          {/* Live Provider Comparison Table */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-100 gap-2">
              <div>
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-blue-600" /> Real-time Provider Performance & Score Benchmark
                </h3>
                <p className="text-xs text-slate-500">
                  Live comparison of registered gateway & PPOB providers evaluated against current scoring weights.
                </p>
              </div>
              <button
                onClick={loadAllData}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg transition"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh Metrics
              </button>
            </div>

            <div className="overflow-x-auto mt-4">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 font-medium">
                    <th className="py-3 px-4">Provider</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Success Rate</th>
                    <th className="py-3 px-4">P95 Latency</th>
                    <th className="py-3 px-4">Est. Cost</th>
                    <th className="py-3 px-4">Health</th>
                    <th className="py-3 px-4">Circuit Breaker</th>
                    <th className="py-3 px-4">Calculated Score</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {providers.map((prov, index) => {
                    const isHealthy = prov.health_status === HealthStatus.HEALTHY;
                    const isMidtrans = prov.provider_code === 'MIDTRANS';
                    const isXendit = prov.provider_code === 'XENDIT';
                    const isIak = prov.provider_code === 'IAK';

                    const sr = isMidtrans ? 99.4 : isXendit ? 99.1 : isIak ? 99.3 : 98.5;
                    const p95 = isMidtrans ? '240ms' : isXendit ? '310ms' : isIak ? '260ms' : '380ms';
                    const cost = isMidtrans || isXendit ? '0.70% MDR' : 'Rp 1,500';
                    const calcScore = isMidtrans ? 92.4 : isXendit ? 86.2 : isIak ? 91.8 : 78.5;

                    return (
                      <tr key={prov.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-4 font-medium text-slate-900 flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-600">
                            {index + 1}
                          </span>
                          <div>
                            <div className="font-semibold">{prov.provider_name}</div>
                            <div className="text-[11px] text-slate-400 font-mono">{prov.provider_code}</div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">
                            {prov.provider_type}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-semibold text-emerald-600">{sr}%</td>
                        <td className="py-3 px-4 text-slate-700">{p95}</td>
                        <td className="py-3 px-4 text-slate-600">{cost}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1 w-fit ${
                              isHealthy
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isHealthy ? 'bg-emerald-500' : 'bg-rose-500'
                              }`}
                            />
                            {prov.health_status}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-blue-50 text-blue-700 border border-blue-200">
                            CLOSED (Normal)
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-slate-900">{calcScore}</span>
                            <span className="text-[10px] text-slate-400">/100</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => handleEmergencyDisable(prov.id)}
                            className="text-xs text-rose-600 hover:text-rose-800 font-medium hover:underline inline-flex items-center gap-1"
                            title="Exclude provider from candidate pool for 24h"
                          >
                            <AlertOctagon className="w-3.5 h-3.5" /> Emergency Shield
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ROUTING RULES */}
      {activeTab === 'rules' && (
        <div id="tab-content-rules" className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-100 gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <GitBranch className="w-4 h-4 text-blue-600" /> Configured Routing Rules
                </h3>
                <p className="text-xs text-slate-500">
                  Prioritized business logic. Specific merchant or SKU rules evaluate first before global fallbacks.
                </p>
              </div>
              <button
                id="btn-add-new-rule"
                onClick={() => setIsRuleModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-lg transition shadow-sm"
              >
                <Plus className="w-4 h-4" /> Create Routing Rule
              </button>
            </div>

            <div className="space-y-3 mt-4">
              {rules.map((rule) => {
                const isActive = rule.status === 'ACTIVE';
                const action = rule.actions[0];
                return (
                  <div
                    key={rule.id}
                    className={`p-4 rounded-xl border transition ${
                      isActive ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-200 opacity-60'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-700 font-bold text-xs flex items-center justify-center shrink-0 border border-blue-200 mt-0.5">
                          #{rule.priority}
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-semibold text-slate-900">{rule.name}</h4>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {rule.status}
                            </span>
                            {rule.service_type && rule.service_type !== 'ALL' && (
                              <span className="px-2 py-0.5 rounded text-[10px] bg-purple-50 text-purple-700 border border-purple-200 font-mono">
                                {rule.service_type}
                              </span>
                            )}
                            {rule.payment_method && rule.payment_method !== 'ALL' && (
                              <span className="px-2 py-0.5 rounded text-[10px] bg-cyan-50 text-cyan-700 border border-cyan-200 font-mono">
                                {rule.payment_method}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-1">{rule.description}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        {/* Target Action Badge */}
                        <div className="text-right">
                          <div className="text-[11px] text-slate-400 font-medium">Applied Action</div>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded border border-blue-200">
                            {action?.actionType === 'PREFER_PROVIDER' && (
                              <>Prefer {action.providerCode} (+{action.customBonusScore || 20} pts)</>
                            )}
                            {action?.actionType === 'FORCE_PROVIDER' && (
                              <>Force {action.providerCode}</>
                            )}
                            {action?.actionType === 'APPLY_STRATEGY' && (
                              <>Apply Strategy: {action.strategy}</>
                            )}
                          </span>
                        </div>

                        {/* Actions */}
                        <button
                          onClick={() => handleToggleRule(rule.id)}
                          className={`text-xs px-2.5 py-1 rounded border font-medium transition ${
                            isActive
                              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-300'
                          }`}
                        >
                          {isActive ? 'Disable' : 'Enable'}
                        </button>

                        <button
                          onClick={() => handleDeleteRule(rule.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 transition"
                          title="Delete Rule"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Rule Conditions preview */}
                    {rule.conditions && rule.conditions.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-semibold text-slate-500">Conditions (AND):</span>
                        {rule.conditions.map((c) => (
                          <span
                            key={c.id}
                            className="inline-flex items-center gap-1 text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono border border-slate-200"
                          >
                            <span className="text-blue-600 font-bold">{c.field}</span> {c.operator}{' '}
                            <span className="font-semibold text-slate-900">
                              {Array.isArray(c.value) ? c.value.join(', ') : c.value}
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: MANUAL OVERRIDES */}
      {activeTab === 'overrides' && (
        <div id="tab-content-overrides" className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-100 gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <AlertOctagon className="w-4 h-4 text-amber-600" /> Manual Routing Overrides
                </h3>
                <p className="text-xs text-slate-500">
                  Time-bound interventions for emergency incident containment, supplier SLA issues, or commercial steering.
                </p>
              </div>
              <button
                onClick={() => setIsOverrideModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium rounded-lg transition shadow-sm"
              >
                <Plus className="w-4 h-4" /> Add Manual Override
              </button>
            </div>

            <div className="space-y-4 mt-4">
              {overrides.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-sm">
                  No active or historical overrides registered.
                </div>
              ) : (
                overrides.map((ovr) => {
                  const isActive = ovr.status === 'ACTIVE';
                  return (
                    <div
                      key={ovr.id}
                      className={`p-4 rounded-xl border transition ${
                        isActive
                          ? 'bg-amber-50/50 border-amber-200'
                          : 'bg-slate-50 border-slate-200 opacity-60'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div
                            className={`p-2 rounded-lg ${
                              ovr.mode === OverrideMode.FORCE_PROVIDER
                                ? 'bg-purple-100 text-purple-700'
                                : ovr.mode === OverrideMode.EXCLUDE_PROVIDER
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-blue-100 text-blue-700'
                            }`}
                          >
                            <AlertOctagon className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-900 text-white font-mono">
                                {ovr.mode}
                              </span>
                              <span className="text-sm font-semibold text-slate-900">
                                Target: {ovr.provider_code}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                  isActive
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                {ovr.status}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-1 font-medium">{ovr.reason}</p>
                            <div className="flex items-center gap-4 text-[11px] text-slate-400 mt-2">
                              <span>Created by: {ovr.created_by}</span>
                              <span>Valid: {new Date(ovr.start_at).toLocaleTimeString()} &rarr; {new Date(ovr.end_at).toLocaleTimeString()}</span>
                            </div>
                          </div>
                        </div>

                        {isActive && (
                          <button
                            onClick={() => handleRevokeOverride(ovr.id)}
                            className="px-3 py-1.5 bg-white hover:bg-slate-100 text-rose-600 text-xs font-medium rounded-lg border border-slate-300 transition"
                          >
                            Revoke Override
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ROUTING SIMULATOR */}
      {activeTab === 'simulator' && (
        <div id="tab-content-simulator" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Input Controls */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2 pb-3 border-b border-slate-100">
                <Zap className="w-4 h-4 text-blue-600" /> Simulation Parameters
              </h3>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Service Type</label>
                <select
                  value={simServiceType}
                  onChange={(e) => {
                    setSimServiceType(e.target.value as any);
                    setTimeout(runSimulation, 50);
                  }}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value={ProviderType.PAYMENT}>PAYMENT (General Payment)</option>
                  <option value={ProviderType.PLN}>PLN (Electricity Token / Postpaid)</option>
                  <option value={ProviderType.PULSA}>PULSA (Mobile Airtime)</option>
                  <option value={ProviderType.GAME}>GAME (Gaming Vouchers)</option>
                  <option value={ProviderType.PPOB}>PPOB (General Utility Bills)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Payment Method</label>
                <select
                  value={simPaymentMethod}
                  onChange={(e) => {
                    setSimPaymentMethod(e.target.value);
                    setTimeout(runSimulation, 50);
                  }}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value={PaymentMethodCode.QRIS}>QRIS (Dynamic QR)</option>
                  <option value={PaymentMethodCode.VIRTUAL_ACCOUNT}>VIRTUAL_ACCOUNT (BCA, Mandiri, BRI, BNI)</option>
                  <option value={PaymentMethodCode.EWALLET}>EWALLET (GoPay, OVO, Dana)</option>
                  <option value={PaymentMethodCode.CARD}>CARD (Visa, Mastercard, JCB)</option>
                  <option value={PaymentMethodCode.RETAIL}>RETAIL (Indomaret, Alfamart)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Product Catalog SKU</label>
                <select
                  value={simProductId}
                  onChange={(e) => {
                    setSimProductId(e.target.value);
                    setTimeout(runSimulation, 50);
                  }}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="prod_chan_qris">QRIS Dynamic QR Channel</option>
                  <option value="prod_pln_prepaid">PLN Prepaid Electricity Token (prod_pln_prepaid)</option>
                  <option value="prod_tsel_50k">Telkomsel Pulsa 50k (prod_tsel_50k)</option>
                  <option value="prod_mlbb_86d">Mobile Legends 86 Diamonds (prod_mlbb_86d)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Amount (IDR)</label>
                <input
                  type="number"
                  value={simAmount}
                  onChange={(e) => {
                    setSimAmount(Number(e.target.value));
                    setTimeout(runSimulation, 100);
                  }}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Customer / Merchant Tier</label>
                <select
                  value={simSegment}
                  onChange={(e) => {
                    setSimSegment(e.target.value as any);
                    setTimeout(runSimulation, 50);
                  }}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="REGULAR">REGULAR (Standard tier)</option>
                  <option value="VIP">VIP Merchant</option>
                  <option value="ENTERPRISE">ENTERPRISE (High SLA VIP)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Routing Strategy</label>
                <select
                  value={simStrategy}
                  onChange={(e) => {
                    setSimStrategy(e.target.value as any);
                    setTimeout(runSimulation, 50);
                  }}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value={RoutingStrategyType.SMART_SCORE}>SMART_SCORE (Multi-factor Balanced)</option>
                  <option value={RoutingStrategyType.PRIORITY}>PRIORITY (Configured commercial tier)</option>
                  <option value={RoutingStrategyType.LOWEST_LATENCY}>LOWEST_LATENCY (Response speed focused)</option>
                  <option value={RoutingStrategyType.HIGHEST_SUCCESS_RATE}>HIGHEST_SUCCESS_RATE (Uptime & reliability)</option>
                  <option value={RoutingStrategyType.LOWEST_COST}>LOWEST_COST (Margin optimization)</option>
                </select>
              </div>

              <button
                onClick={runSimulation}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition shadow-sm flex items-center justify-center gap-2"
              >
                <RotateCw className="w-3.5 h-3.5" /> Re-evaluate Route
              </button>
            </div>

            {/* Simulation Results & Explanation */}
            <div className="lg:col-span-2 space-y-4">
              {simulationResult?.selectedProvider ? (
                <>
                  {/* Selected Primary Card */}
                  <div className="bg-gradient-to-r from-slate-900 to-blue-950 text-white border border-slate-800 rounded-xl p-5 shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-800">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-blue-400">
                          Selected Primary Provider (Rank #1)
                        </span>
                        <h4 className="text-lg font-bold text-white mt-0.5">
                          {simulationResult.selectedProvider.providerName} ({simulationResult.selectedProvider.providerCode})
                        </h4>
                      </div>
                      <div className="text-right">
                        <span className="text-2xl font-black text-emerald-400">
                          {simulationResult.selectedProvider.totalScore}
                        </span>
                        <span className="text-xs text-slate-400"> / 100</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 text-xs">
                      <div className="bg-slate-800/50 p-2.5 rounded-lg border border-slate-700/50">
                        <div className="text-slate-400 text-[11px]">P95 Latency</div>
                        <div className="text-sm font-bold text-white mt-0.5">
                          {simulationResult.selectedProvider.rawMetrics.p95LatencyMs}ms
                        </div>
                      </div>
                      <div className="bg-slate-800/50 p-2.5 rounded-lg border border-slate-700/50">
                        <div className="text-slate-400 text-[11px]">Success Rate</div>
                        <div className="text-sm font-bold text-emerald-400 mt-0.5">
                          {(simulationResult.selectedProvider.rawMetrics.successRate * 100).toFixed(1)}%
                        </div>
                      </div>
                      <div className="bg-slate-800/50 p-2.5 rounded-lg border border-slate-700/50">
                        <div className="text-slate-400 text-[11px]">Health Status</div>
                        <div className="text-sm font-bold text-white mt-0.5">
                          {simulationResult.selectedProvider.rawMetrics.healthStatus}
                        </div>
                      </div>
                      <div className="bg-slate-800/50 p-2.5 rounded-lg border border-slate-700/50">
                        <div className="text-slate-400 text-[11px]">Availability</div>
                        <div className="text-sm font-bold text-white mt-0.5">
                          {simulationResult.selectedProvider.rawMetrics.productStatus}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Why Provider A? Explanation Card */}
                  <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
                      <HelpCircle className="w-4 h-4 text-blue-600" /> Decision Explanation & Rationale
                    </h4>
                    <div className="space-y-1.5 text-xs text-slate-700">
                      {simulationResult.explanation.highlights.map((h, i) => (
                        <div key={i} className="flex items-center gap-2 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{h}</span>
                        </div>
                      ))}
                    </div>

                    {simulationResult.matchedRules.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-100 text-xs">
                        <span className="font-semibold text-slate-900">Matched Rule: </span>
                        <span className="text-blue-700 font-medium">
                          #{simulationResult.matchedRules[0].priority} {simulationResult.matchedRules[0].ruleName}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Fallback Chain Table */}
                  <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
                      <GitBranch className="w-4 h-4 text-slate-600" /> Candidate Evaluation & Fallback Chain
                    </h4>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="bg-slate-50 text-slate-500 border-b border-slate-200">
                            <th className="py-2 px-3">Role</th>
                            <th className="py-2 px-3">Provider</th>
                            <th className="py-2 px-3">Score</th>
                            <th className="py-2 px-3">Latency</th>
                            <th className="py-2 px-3">Success Rate</th>
                            <th className="py-2 px-3">Catalog Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {simulationResult.explanation.comparison.map((c, i) => (
                            <tr key={i} className="hover:bg-slate-50/50">
                              <td className="py-2 px-3 font-semibold">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] ${
                                    c.status === 'SELECTED'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : c.status === 'FALLBACK'
                                      ? 'bg-blue-100 text-blue-800'
                                      : 'bg-rose-100 text-rose-800'
                                  }`}
                                >
                                  {c.status}
                                </span>
                              </td>
                              <td className="py-2 px-3 font-bold text-slate-900">{c.providerCode}</td>
                              <td className="py-2 px-3 font-semibold">{c.score > 0 ? c.score : 'N/A'}</td>
                              <td className="py-2 px-3 text-slate-600">{c.latency}</td>
                              <td className="py-2 px-3 text-slate-600">{c.successRate}</td>
                              <td className="py-2 px-3 text-slate-600 text-[11px]">{c.availability}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              ) : (
                <div className="p-8 text-center bg-white border border-slate-200 rounded-xl text-slate-500 text-sm">
                  No eligible providers match the simulation criteria.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: FAILOVER ANALYTICS & DECISION LOGS */}
      {activeTab === 'analytics' && (
        <div id="tab-content-analytics" className="space-y-6">
          {/* Key Failover Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
              <div className="text-xs text-slate-500 font-medium">Safe Financial Inquiries Performed</div>
              <div className="text-2xl font-bold text-slate-900 mt-1 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" /> 100% Verified
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Zero blind failovers on timeout states</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
              <div className="text-xs text-slate-500 font-medium">Top Failed Upstream Provider</div>
              <div className="text-2xl font-bold text-rose-600 mt-1 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-500" /> {failoverMetrics.topFailedProvider}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Provider with highest timeout / network fault count</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
              <div className="text-xs text-slate-500 font-medium">Top Fallback Absorber</div>
              <div className="text-2xl font-bold text-blue-600 mt-1 flex items-center gap-2">
                <GitBranch className="w-5 h-5 text-blue-500" /> {failoverMetrics.topFallbackProvider}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Provider successfully recovering failovers</p>
            </div>
          </div>

          {/* Decision Logs Table */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-100 gap-2">
              <div>
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-blue-600" /> Routing Decisions & Failover Trace Audit
                </h3>
                <p className="text-xs text-slate-500">
                  Chronological record of live routing decisions, ranked candidates, and failover attempts.
                </p>
              </div>
              <button
                onClick={loadAllData}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg transition"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh Log
              </button>
            </div>

            <div className="overflow-x-auto mt-4">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 font-medium">
                    <th className="py-3 px-4">Transaction ID</th>
                    <th className="py-3 px-4">Selected Provider</th>
                    <th className="py-3 px-4">Smart Score</th>
                    <th className="py-3 px-4">Strategy</th>
                    <th className="py-3 px-4">Failover Attempts</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4 text-right">Chain Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {decisions.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400">
                        No transactions recorded yet. Run the Verification Suite or Simulator to generate trace records.
                      </td>
                    </tr>
                  ) : (
                    decisions.map((dec) => (
                      <tr key={dec.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-4 font-mono font-semibold text-blue-600">
                          {dec.transaction_id}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900">
                          {dec.selected_provider_code}
                        </td>
                        <td className="py-3 px-4 font-semibold">{dec.score}</td>
                        <td className="py-3 px-4 text-slate-600">{dec.routing_strategy}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              dec.failover_attempts > 1
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {dec.failover_attempts} Attempt{dec.failover_attempts > 1 ? 's' : ''}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              dec.execution_status === 'SUCCESS'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {dec.execution_status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-400 text-[11px]">
                          {new Date(dec.created_at).toLocaleTimeString()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => handleOpenDecisionModal(dec)}
                            className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium"
                          >
                            <Eye className="w-3.5 h-3.5" /> View Chain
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
      )}

      {/* TAB 6: AUTOMATED TEST SUITE */}
      {activeTab === 'tests' && (
        <div id="tab-content-tests" className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-100 gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Automated Functional & Financial Safety Test Suite
                </h3>
                <p className="text-xs text-slate-500">
                  Runs all 8 verification scenarios covering healthy scoring, provider downtime, safe financial timeout inquiries, processing state holds, and manual overrides.
                </p>
              </div>
              <button
                id="btn-run-all-scenarios"
                onClick={handleRunTestSuite}
                disabled={isRunningTests}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition shadow-sm disabled:opacity-50"
              >
                {isRunningTests ? (
                  <>
                    <RotateCw className="w-4 h-4 animate-spin" /> Executing 8 Scenarios...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" /> Run All 8 Tests
                  </>
                )}
              </button>
            </div>

            {testSummary && (
              <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="text-lg font-bold text-slate-900">
                    Results:{' '}
                    <span className="text-emerald-600">{testSummary.passed} Passed</span> /{' '}
                    <span className={testSummary.failed > 0 ? 'text-rose-600' : 'text-slate-400'}>
                      {testSummary.failed} Failed
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">Duration: {testSummary.durationMs}ms</span>
                </div>
                <span className="text-xs text-slate-500">
                  Executed at: {new Date(testSummary.executedAt).toLocaleTimeString()}
                </span>
              </div>
            )}

            <div className="space-y-3 mt-4">
              {testSummary ? (
                testSummary.results.map((test) => (
                  <div
                    key={test.id}
                    className={`p-4 rounded-xl border transition ${
                      test.passed ? 'bg-white border-slate-200' : 'bg-rose-50/50 border-rose-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5">
                          {test.passed ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                          ) : (
                            <XCircle className="w-5 h-5 text-rose-600" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-semibold text-slate-900">{test.name}</h4>
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-100 text-slate-600">
                              {test.category}
                            </span>
                          </div>
                          <div className="text-xs text-slate-600 mt-1">
                            <span className="font-semibold text-slate-700">Expected: </span>
                            {test.expected}
                          </div>
                          <div className="text-xs text-slate-600">
                            <span className="font-semibold text-slate-700">Actual: </span>
                            <span className={test.passed ? 'text-emerald-700 font-medium' : 'text-rose-700 font-medium'}>
                              {test.actual}
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className="text-xs text-slate-400 shrink-0">{test.durationMs}ms</span>
                    </div>

                    {test.details && test.details.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500 font-mono space-y-0.5">
                        {test.details.map((d, idx) => (
                          <div key={idx}>&bull; {d}</div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-12 text-slate-400 text-sm">
                  Click &ldquo;Run All 8 Tests&rdquo; to execute real-time automated verification across all routing modules.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CREATE RULE MODAL */}
      {isRuleModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Create Routing Rule</h3>
              <button onClick={() => setIsRuleModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRule} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Rule Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. VIP Merchant QRIS Fast Route"
                  value={newRuleName}
                  onChange={(e) => setNewRuleName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Business rationale and SLA purpose..."
                  value={newRuleDesc}
                  onChange={(e) => setNewRuleDesc(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Rule Priority (1=Highest)</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={newRulePriority}
                    onChange={(e) => setNewRulePriority(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={newRulePaymentMethod}
                    onChange={(e) => setNewRulePaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  >
                    <option value="ALL">ALL Methods</option>
                    <option value={PaymentMethodCode.QRIS}>QRIS</option>
                    <option value={PaymentMethodCode.VIRTUAL_ACCOUNT}>VIRTUAL_ACCOUNT</option>
                    <option value={PaymentMethodCode.EWALLET}>EWALLET</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Target Action</label>
                  <select
                    value={newRuleActionType}
                    onChange={(e) => setNewRuleActionType(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  >
                    <option value="PREFER_PROVIDER">PREFER_PROVIDER (Add Bonus Score)</option>
                    <option value="FORCE_PROVIDER">FORCE_PROVIDER (Mandatory)</option>
                    <option value="EXCLUDE_PROVIDER">EXCLUDE_PROVIDER (Block)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Target Provider</label>
                  <select
                    value={newRuleProviderId}
                    onChange={(e) => setNewRuleProviderId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  >
                    {providers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.provider_name} ({p.provider_code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Bonus Points (+pts)</label>
                <input
                  type="number"
                  min="5"
                  max="50"
                  value={newRuleBonusScore}
                  onChange={(e) => setNewRuleBonusScore(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsRuleModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-sm"
                >
                  Save & Apply Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE MANUAL OVERRIDE MODAL */}
      {isOverrideModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <AlertOctagon className="w-5 h-5 text-amber-600" /> Apply Time-Bound Override
              </h3>
              <button onClick={() => setIsOverrideModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateOverride} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Override Mode</label>
                <select
                  value={newOvrMode}
                  onChange={(e) => setNewOvrMode(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                >
                  <option value={OverrideMode.FORCE_PROVIDER}>FORCE_PROVIDER (Always route to provider)</option>
                  <option value={OverrideMode.EXCLUDE_PROVIDER}>EXCLUDE_PROVIDER (Emergency shield / block)</option>
                  <option value={OverrideMode.PREFER_PROVIDER}>PREFER_PROVIDER (Boost priority)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Provider</label>
                <select
                  value={newOvrProviderId}
                  onChange={(e) => setNewOvrProviderId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                >
                  {providers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.provider_name} ({p.provider_code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Duration (Hours)</label>
                <input
                  type="number"
                  min="1"
                  max="168"
                  value={newOvrDurationHours}
                  onChange={(e) => setNewOvrDurationHours(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Audit Log Reason</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Document incident ticket, SLA penalty, or marketing campaign reason..."
                  value={newOvrReason}
                  onChange={(e) => setNewOvrReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsOverrideModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-500 rounded-lg shadow-sm"
                >
                  Activate Override
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW DECISION CHAIN MODAL */}
      {selectedDecisionForModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full p-6 shadow-xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Routing & Failover Trace: {selectedDecisionForModal.transaction_id}
                </h3>
                <p className="text-xs text-slate-500">
                  Selected: {selectedDecisionForModal.selected_provider_code} | Smart Score: {selectedDecisionForModal.score}
                </p>
              </div>
              <button
                onClick={() => setSelectedDecisionForModal(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-semibold text-slate-700">Chronological Attempt Chain:</div>

              {activeDecisionAttempts.length === 0 ? (
                <div className="p-4 bg-slate-50 rounded-lg text-xs text-slate-500">
                  Single primary attempt executed directly.
                </div>
              ) : (
                activeDecisionAttempts.map((att, idx) => (
                  <div
                    key={att.id}
                    className={`p-3.5 rounded-lg border text-xs ${
                      att.status === 'SUCCESS'
                        ? 'bg-emerald-50/50 border-emerald-200'
                        : 'bg-rose-50/50 border-rose-200'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-[10px]">
                          #{att.attempt_number}
                        </span>
                        <span className="text-slate-900">Provider: {att.provider_code}</span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] ${
                          att.status === 'SUCCESS' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {att.status}
                      </span>
                    </div>

                    <div className="mt-2 text-slate-600 space-y-1">
                      <div>Idempotency Key: <span className="font-mono text-[11px]">{att.idempotency_key}</span></div>
                      <div>Duration: {att.duration_ms}ms</div>
                      {att.status_inquiry_performed && (
                        <div className="text-emerald-700 font-semibold flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5" /> Status Inquiry Executed: {att.status_inquiry_result}
                        </div>
                      )}
                      {att.failure_message && (
                        <div className="text-rose-700 font-medium">Error: {att.failure_message}</div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                onClick={() => setSelectedDecisionForModal(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
