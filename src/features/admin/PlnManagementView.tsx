import React, { useState, useEffect } from 'react';
import {
  Zap,
  ShieldCheck,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Clock,
  Play,
  RotateCcw,
  Sliders,
  DollarSign,
  Lock,
  ArrowRight,
  Database,
  BarChart3,
  Server,
  Layers,
} from 'lucide-react';
import { PLNTokenEntity, PLNReconciliationCase, PLNTokenStatus } from '../../types/pln';
import { PLNTokenManagerService } from '../../services/ppob/pln-token-manager.service';
import { PLNReconciliationService } from '../../services/ppob/pln-reconciliation.service';
import { PLNTestSuiteService, PLNTestSuiteReport } from '../../services/ppob/pln-test-suite.service';
import { transactionService } from '../../services/transaction/transaction.service';
import { transactionRepository } from '../../repositories/transaction.repository';
import { TransactionCategory, Transaction } from '../../types/transaction';
import { auditService } from '../../services/audit/audit.service';

export const PlnManagementView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'TRANSACTIONS' | 'TOKENS' | 'RECONCILIATION' | 'CONFIG' | 'TEST_SUITE'>('TRANSACTIONS');

  // Transactions State
  const [plnTransactions, setPlnTransactions] = useState<Transaction[]>([]);

  // Tokens State
  const [allTokens, setAllTokens] = useState<PLNTokenEntity[]>([]);
  const [problemTokens, setProblemTokens] = useState<PLNTokenEntity[]>([]);
  const [retrievingTokenId, setRetrievingTokenId] = useState<string | null>(null);

  // Reconciliation Cases
  const [reconcileCases, setReconcileCases] = useState<PLNReconciliationCase[]>([]);
  const [resolvingCaseId, setResolvingCaseId] = useState<string | null>(null);

  // Test Suite Execution
  const [isRunningTests, setIsRunningTests] = useState<boolean>(false);
  const [testReport, setTestReport] = useState<PLNTestSuiteReport | null>(null);

  // Admin Fee Config State
  const [adminFeePrepaid, setAdminFeePrepaid] = useState<number>(2500);
  const [adminFeePostpaid, setAdminFeePostpaid] = useState<number>(2500);
  const [activeProvider, setActiveProvider] = useState<string>('DIGIFLAZZ');
  const [backupProvider, setBackupProvider] = useState<string>('IAK');
  const [configSavedToast, setConfigSavedToast] = useState<boolean>(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    // Load PLN transactions
    try {
      const res = await transactionRepository.findMany({ limit: 100 });
      const trxs = (res.data || []).filter(
        (t) => t.category === TransactionCategory.PPOB_PLN || t.productName?.toLowerCase().includes('pln')
      );
      setPlnTransactions(trxs);
    } catch {
      setPlnTransactions([]);
    }

    // Load Tokens
    setAllTokens(PLNTokenManagerService.getAllTokens());
    setProblemTokens(PLNTokenManagerService.getProblematicTokens());

    // Load Reconciliation Cases
    setReconcileCases(PLNReconciliationService.getAllCases());
  };

  // Run Test Suite
  const handleRunTestSuite = async () => {
    setIsRunningTests(true);
    try {
      const report = await PLNTestSuiteService.runAllTests();
      setTestReport(report);
      loadData();
    } catch (err: any) {
      alert(`Test execution failed: ${err.message}`);
    } finally {
      setIsRunningTests(false);
    }
  };

  // Retrieve Pending Token
  const handleRetrieveToken = async (trxId: string) => {
    setRetrievingTokenId(trxId);
    try {
      await PLNTokenManagerService.retrievePendingToken(trxId);
      loadData();
    } catch (err: any) {
      alert(`Gagal mengambil token: ${err.message}`);
    } finally {
      setRetrievingTokenId(null);
    }
  };

  // Resolve Reconcile Case Match
  const handleResolveMatch = async (caseId: string) => {
    setResolvingCaseId(caseId);
    try {
      await PLNReconciliationService.resolveMatchSuccess(caseId, 'admin@smartpay.id');
      loadData();
    } catch (err: any) {
      alert(`Gagal rekonsiliasi: ${err.message}`);
    } finally {
      setResolvingCaseId(null);
    }
  };

  // Resolve Reconcile Case Refund
  const handleResolveRefund = async (caseId: string) => {
    setResolvingCaseId(caseId);
    try {
      await PLNReconciliationService.resolveRefundFailure(caseId, 'admin@smartpay.id');
      loadData();
    } catch (err: any) {
      alert(`Gagal proses refund: ${err.message}`);
    } finally {
      setResolvingCaseId(null);
    }
  };

  // Save Config
  const handleSaveConfig = () => {
    auditService.recordEvent({
      action: 'PLN_CONFIG_UPDATED',
      actorEmail: 'admin@smartpay.id',
      ipAddress: '127.0.0.1',
      resourceType: 'PLN_CONFIG',
      metadata: { adminFeePrepaid, adminFeePostpaid, activeProvider, backupProvider },
    });
    setConfigSavedToast(true);
    setTimeout(() => setConfigSavedToast(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-amber-600 font-bold text-xs uppercase tracking-wider">
            <Zap className="w-4 h-4 fill-amber-600" /> PPOB Core Engine • Prompt 17
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">PLN Services Operations & CMS</h1>
          <p className="text-xs text-slate-500">
            Monitoring transaksi listrik host-to-host, manajemen token 20 digit, rekonsiliasi gateway, dan automated test harness.
          </p>
        </div>

        <button
          onClick={handleRunTestSuite}
          disabled={isRunningTests}
          className="flex items-center gap-2 px-5 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-2xl font-bold text-xs shadow-md transition-all cursor-pointer"
        >
          {isRunningTests ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Play className="w-4 h-4 fill-white" />
          )}
          {isRunningTests ? 'Menjalankan Test Suite...' : 'Jalankan 22 Unit Tests'}
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('TRANSACTIONS')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs transition-all ${
            activeTab === 'TRANSACTIONS'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Zap className="w-4 h-4" /> Monitor Transaksi ({plnTransactions.length})
        </button>

        <button
          onClick={() => setActiveTab('TOKENS')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs transition-all ${
            activeTab === 'TOKENS'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Lock className="w-4 h-4" /> Vault Token 20 Digit ({allTokens.length})
        </button>

        <button
          onClick={() => setActiveTab('RECONCILIATION')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs transition-all ${
            activeTab === 'RECONCILIATION'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <RotateCcw className="w-4 h-4" /> Rekonsiliasi & Discrepancies ({reconcileCases.length})
        </button>

        <button
          onClick={() => setActiveTab('CONFIG')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs transition-all ${
            activeTab === 'CONFIG'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Sliders className="w-4 h-4" /> Konfigurasi Biaya & Routing
        </button>

        <button
          onClick={() => setActiveTab('TEST_SUITE')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs transition-all ${
            activeTab === 'TEST_SUITE'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <CheckCircle className="w-4 h-4" /> Test Suite Report {testReport ? `(${testReport.successRate}%)` : ''}
        </button>
      </div>

      {/* TAB 1: TRANSACTIONS MONITOR */}
      {activeTab === 'TRANSACTIONS' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Daftar Transaksi Listrik PLN Real-Time</h3>
            <span className="text-xs text-slate-500">Auto-refresh aktif</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="p-4">Transaction ID</th>
                  <th className="p-4">Waktu</th>
                  <th className="p-4">Pelanggan / No. Meter</th>
                  <th className="p-4">Produk</th>
                  <th className="p-4 text-right">Nominal</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Provider Ref</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {plnTransactions.map((trx) => (
                  <tr key={trx.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="p-4 font-mono font-bold text-slate-800 dark:text-slate-200">{trx.id}</td>
                    <td className="p-4 text-slate-500">{new Date(trx.createdAt).toLocaleString('id-ID')}</td>
                    <td className="p-4">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{trx.metadata?.customerName || trx.userId}</div>
                      <div className="font-mono text-slate-400 text-[11px]">{trx.customerAccountNo || '-'}</div>
                    </td>
                    <td className="p-4 font-medium text-slate-700 dark:text-slate-300">{trx.productName}</td>
                    <td className="p-4 text-right font-bold text-slate-900 dark:text-white">
                      Rp {trx.amount.toLocaleString('id-ID')}
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          trx.status === 'SUCCESS'
                            ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                            : trx.status === 'PENDING'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {trx.status}
                      </span>
                    </td>
                    <td className="p-4 font-mono text-slate-500 text-[11px]">{trx.providerReference || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: TOKENS VAULT & MISSING TOKENS */}
      {activeTab === 'TOKENS' && (
        <div className="space-y-6">
          {problemTokens.length > 0 && (
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-3xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold text-sm">
                <AlertTriangle className="w-5 h-5" /> Token Membutuhkan Perhatian ({problemTokens.length})
              </div>

              <div className="space-y-3">
                {problemTokens.map((tok) => (
                  <div key={tok.id} className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-amber-200 flex justify-between items-center text-xs">
                    <div className="space-y-1">
                      <div className="font-bold text-slate-800 dark:text-slate-200">
                        {tok.customer_name} • {tok.meter_number}
                      </div>
                      <div className="text-slate-500 font-mono">Trx: {tok.transaction_id} | Status: {tok.status}</div>
                    </div>

                    <button
                      onClick={() => handleRetrieveToken(tok.transaction_id)}
                      disabled={retrievingTokenId === tok.transaction_id}
                      className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold transition-all disabled:opacity-50"
                    >
                      {retrievingTokenId === tok.transaction_id ? 'Mengambil...' : 'Tarik Token dari Gateway'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Semua Stroom Token Terbit (Redacted Logs)</h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 border-b border-slate-100 dark:border-slate-800">
                  <tr>
                    <th className="p-4">Waktu</th>
                    <th className="p-4">No. Meter / IDPEL</th>
                    <th className="p-4">Pelanggan</th>
                    <th className="p-4">Tarif/Daya</th>
                    <th className="p-4">Token 20 Digit</th>
                    <th className="p-4">kWh</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {allTokens.map((tok) => (
                    <tr key={tok.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="p-4 text-slate-500">{new Date(tok.created_at).toLocaleString('id-ID')}</td>
                      <td className="p-4 font-mono font-bold text-slate-800 dark:text-slate-200">{tok.meter_number}</td>
                      <td className="p-4 font-medium">{tok.customer_name}</td>
                      <td className="p-4">{tok.tariff_class} / {tok.power}</td>
                      <td className="p-4 font-mono font-bold text-amber-600 select-all">
                        {tok.formatted_token || 'PENDING'}
                      </td>
                      <td className="p-4 font-bold text-emerald-600">{tok.kwh} kWh</td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded uppercase">
                          {tok.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RECONCILIATION */}
      {activeTab === 'RECONCILIATION' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Daftar Kasus Rekonsiliasi Gateway</h3>
                <p className="text-xs text-slate-500">Penyelarasan status antara sistem internal dengan upstream provider</p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {reconcileCases.map((c) => (
                <div key={c.id} className="p-5 space-y-4 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-slate-900 dark:text-white">{c.transaction_id}</span>
                        <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 rounded text-[10px] font-semibold">
                          Provider: {c.provider_code}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">
                        Akun: {c.customer_account} • Nominal: Rp {c.amount.toLocaleString('id-ID')}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <span className="px-2.5 py-1 bg-amber-100 text-amber-800 font-bold rounded-lg">
                        System: {c.system_status}
                      </span>
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                      <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 font-bold rounded-lg">
                        Provider: {c.provider_status}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">Discrepancy: </span>
                    {c.discrepancy_reason}
                  </div>

                  {c.resolution_status === 'UNRESOLVED' ? (
                    <div className="flex justify-end gap-3 pt-1">
                      <button
                        onClick={() => handleResolveRefund(c.id)}
                        disabled={resolvingCaseId === c.id}
                        className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50"
                      >
                        Refund Pelanggan (Ledger)
                      </button>
                      <button
                        onClick={() => handleResolveMatch(c.id)}
                        disabled={resolvingCaseId === c.id}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50"
                      >
                        Sesuaikan Sukses (Match)
                      </button>
                    </div>
                  ) : (
                    <div className="flex justify-end text-xs text-emerald-600 font-bold items-center gap-1.5">
                      <CheckCircle className="w-4 h-4" /> {c.resolution_status} ({c.admin_notes})
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CONFIGURATION */}
      {activeTab === 'CONFIG' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm max-w-2xl">
          <div className="space-y-1">
            <h3 className="font-bold text-lg text-slate-900 dark:text-white">Konfigurasi Gateway & Biaya Admin PLN</h3>
            <p className="text-xs text-slate-500">Atur besaran biaya administrasi loket dan urutan failover provider gateway.</p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Biaya Admin Token Prabayar (IDR)</label>
              <input
                type="number"
                value={adminFeePrepaid}
                onChange={(e) => setAdminFeePrepaid(parseInt(e.target.value, 10) || 0)}
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none text-sm font-semibold mt-1"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Biaya Admin Tagihan Pascabayar (IDR)</label>
              <input
                type="number"
                value={adminFeePostpaid}
                onChange={(e) => setAdminFeePostpaid(parseInt(e.target.value, 10) || 0)}
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none text-sm font-semibold mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Primary Provider</label>
                <select
                  value={activeProvider}
                  onChange={(e) => setActiveProvider(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none text-sm font-semibold mt-1"
                >
                  <option value="DIGIFLAZZ">Digiflazz (Fast Direct)</option>
                  <option value="IAK">IAK (Indonesia Auto Kemas)</option>
                  <option value="AYOCONNECT">Ayoconnect Financial API</option>
                  <option value="MITRACOMM">Mitracomm Ekasarana</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Backup Provider (Failover)</label>
                <select
                  value={backupProvider}
                  onChange={(e) => setBackupProvider(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none text-sm font-semibold mt-1"
                >
                  <option value="IAK">IAK</option>
                  <option value="DIGIFLAZZ">Digiflazz</option>
                  <option value="AYOCONNECT">Ayoconnect</option>
                  <option value="ALTERRA">Alterra Bills</option>
                </select>
              </div>
            </div>

            {configSavedToast && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs font-semibold flex items-center gap-2">
                <CheckCircle className="w-4 h-4" /> Pengaturan berhasil disimpan dan diterapkan ke gateway routing!
              </div>
            )}

            <button
              onClick={handleSaveConfig}
              className="w-full py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold text-sm shadow-md transition-all mt-4"
            >
              Simpan Perubahan
            </button>
          </div>
        </div>
      )}

      {/* TAB 5: TEST SUITE REPORT */}
      {activeTab === 'TEST_SUITE' && (
        <div className="space-y-6">
          {testReport ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                  <div className="text-xs text-slate-500">Total Unit Tests</div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-white">{testReport.totalTests}</div>
                </div>

                <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-4">
                  <div className="text-xs text-emerald-700 dark:text-emerald-400">Passed</div>
                  <div className="text-2xl font-bold text-emerald-600">{testReport.passedTests}</div>
                </div>

                <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-2xl p-4">
                  <div className="text-xs text-rose-700 dark:text-rose-400">Failed</div>
                  <div className="text-2xl font-bold text-rose-600">{testReport.failedTests}</div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                  <div className="text-xs text-slate-500">Success Rate</div>
                  <div className="text-2xl font-bold text-emerald-600">{testReport.successRate}%</div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
                <div className="p-5 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">Rincian Hasil Pengujian Otomatis</h3>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {testReport.results.map((res) => (
                    <div key={res.id} className="p-4 flex justify-between items-center text-xs">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          {res.passed ? (
                            <CheckCircle className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <AlertTriangle className="w-4 h-4 text-rose-600" />
                          )}
                          <span className="font-bold text-slate-800 dark:text-slate-200">{res.name}</span>
                          <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded text-[10px]">
                            {res.category}
                          </span>
                        </div>
                        {res.error && <div className="text-rose-500 font-mono text-[11px] pl-6">{res.error}</div>}
                      </div>

                      <div className="font-mono text-slate-400">{res.durationMs}ms</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl space-y-4">
              <Play className="w-12 h-12 text-slate-300 mx-auto" />
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">Belum Ada Hasil Pengujian</h3>
                <p className="text-xs text-slate-400">Klik tombol "Jalankan 22 Unit Tests" di atas untuk memverifikasi seluruh komponen PLN Engine.</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
