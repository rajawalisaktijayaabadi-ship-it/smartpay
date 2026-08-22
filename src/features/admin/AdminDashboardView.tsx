import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, StatCard } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { DataTable, Column } from '../../components/ui/data-table';
import { AIInsightCard } from '../../components/ui/ai-insight-card';
import { AreaChart } from '../../components/charts';
import { Modal } from '../../components/ui/modal';
import { Switch } from '../../components/ui/switch';
import { formatRupiah } from '../../utils/formatting/currency';
import { Provider } from '../../types/provider';
import {
  Server,
  Activity,
  ShieldCheck,
  FileSpreadsheet,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Cpu,
  Database,
} from 'lucide-react';
import { emitToast } from '../../hooks/use-toast';

interface AdminDashboardViewProps {
  providers: Provider[];
}

export function AdminDashboardView({ providers: initialProviders }: AdminDashboardViewProps) {
  const [providers, setProviders] = useState(initialProviders);
  const [isSyncing, setIsSyncing] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null);

  const handleSync = () => {
    setIsSyncing(true);
    setTimeout(() => {
      setIsSyncing(false);
      emitToast({
        title: 'Status Provider Sinkron!',
        description: 'Semua aggregator H2H merespons dengan SLA latensi < 450ms.',
        type: 'success',
      });
    }, 1000);
  };

  const columns: Column<Provider>[] = [
    {
      key: 'code',
      header: 'Kode',
      render: (prv) => <span className="font-mono font-bold text-slate-900 dark:text-slate-100">{prv.code}</span>,
    },
    {
      key: 'name',
      header: 'Nama Aggregator',
      render: (prv) => (
        <div>
          <div className="font-semibold text-slate-900 dark:text-slate-100">{prv.name}</div>
          <div className="text-[11px] text-slate-400 font-mono">H2H Production Gateway</div>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Tipe Layanan',
      render: (prv) => (
        <Badge variant="outline" size="sm">
          {prv.type}
        </Badge>
      ),
    },
    {
      key: 'priority',
      header: 'Prioritas Routing',
      render: (prv) => (
        <span className="font-bold text-indigo-600 dark:text-indigo-400 text-xs">
          Level {prv.priority}
        </span>
      ),
    },
    {
      key: 'currentBalance',
      header: 'Sisa Saldo H2H',
      align: 'right',
      render: (prv) => (
        <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
          {prv.currentBalance ? formatRupiah(prv.currentBalance) : 'Direct Settlement'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status Provider',
      align: 'right',
      render: (prv) => (
        <Badge variant={prv.status === 'ACTIVE' ? 'success' : 'danger'} dot>
          {prv.status === 'ACTIVE' ? 'Online' : 'Degraded'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (prv) => (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setSelectedProvider(prv)}
        >
          Detail
        </Button>
      ),
    },
  ];

  const chartData = [
    { label: '00:00', value: 12000000 },
    { label: '04:00', value: 4500000 },
    { label: '08:00', value: 42000000 },
    { label: '12:00', value: 89000000 },
    { label: '16:00', value: 115000000 },
    { label: '20:00', value: 142000000 },
    { label: '23:59', value: 78000000 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Pusat Kontrol Sistem & H2H Routing
            </h1>
            <Badge variant="premium" dot>
              Super Admin Access
            </Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Audit keuangan, failover aggregator otomatis, dan monitoring integritas transaksi.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          leftIcon={<RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />}
          onClick={handleSync}
          disabled={isSyncing}
        >
          Sinkronisasi Provider
        </Button>
      </div>

      {/* System Health Indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="SLA Uptime 30 Hari"
          value="99.98%"
          trend="up"
          change="0 insiden"
          icon={<Cpu className="w-5 h-5 text-emerald-600" />}
        />
        <StatCard
          title="Volume Transaksi Harian"
          value="Rp 482.500.000"
          trend="up"
          change="3.410 Trx Sukses"
          icon={<Activity className="w-5 h-5 text-indigo-600" />}
        />
        <StatCard
          title="Deposit Aggregator H2H"
          value="Rp 127.300.000"
          trend="neutral"
          change="IAK & Digiflazz"
          icon={<Database className="w-5 h-5 text-amber-600" />}
        />
        <StatCard
          title="AI Fraud Guardian"
          value="0 Anomali"
          trend="up"
          change="Audit ledger 100% match"
          icon={<ShieldCheck className="w-5 h-5 text-emerald-600" />}
        />
      </div>

      {/* AI Anomaly & Traffic Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <AreaChart
            data={chartData}
            title="Realtime Throughput & Volume Transaksi (24 Jam)"
            subtitle="Distribusi beban transaksi di seluruh gateway & provider"
            valueFormatter={(v) => formatRupiah(v)}
            height={220}
          />
        </div>
        <div className="lg:col-span-1">
          <AIInsightCard
            title="AI Routing Optimization"
            insight="Aggregator IAK mengalami penurunan latensi rata-rata ke 210ms. Sistem otomatis menaikkan kuota alokasi ke 65% untuk efisiensi margin."
            category="optimization"
            confidenceScore={99}
            timestamp="Realtime AI Audit"
          />
        </div>
      </div>

      {/* Provider H2H Routing Monitor Table */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Aggregator H2H & Provider Routing Engine
            </h3>
            <p className="text-xs text-slate-500">
              Sistem otomatis mengalihkan (failover) transaksi jika latensi provider melebihi threshold.
            </p>
          </div>
        </div>
        <DataTable
          columns={columns}
          data={providers}
          keyExtractor={(row) => row.id}
        />
      </div>

      {/* Provider Details Modal */}
      {selectedProvider && (
        <Modal
          isOpen={Boolean(selectedProvider)}
          onClose={() => setSelectedProvider(null)}
          title={`Detail Konfigurasi: ${selectedProvider.name}`}
          description="Pengaturan koneksi API H2H, webhook callback, dan failover threshold."
          maxWidth="md"
          footer={
            <Button size="sm" onClick={() => setSelectedProvider(null)}>
              Tutup
            </Button>
          }
        >
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Nama Provider:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {selectedProvider.name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Prioritas Routing:</span>
                <span className="font-bold text-indigo-600">Tingkat {selectedProvider.priority}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Saldo Deposit Saat Ini:</span>
                <span className="font-mono font-bold text-emerald-600">
                  {selectedProvider.currentBalance
                    ? formatRupiah(selectedProvider.currentBalance)
                    : 'Direct Settlement'}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700">
              <div>
                <div className="font-semibold text-slate-900 dark:text-slate-100">Status Routing Aktif</div>
                <div className="text-[11px] text-slate-500">Izinkan provider ini menerima transaksi</div>
              </div>
              <Switch checked={selectedProvider.status === 'ACTIVE'} onChange={() => {}} />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
