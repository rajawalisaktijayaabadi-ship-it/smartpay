import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, StatCard } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { DataTable, Column } from '../../components/ui/data-table';
import { Modal } from '../../components/ui/modal';
import { Input, PhoneInput } from '../../components/ui/input';
import { BarChart, DonutChart } from '../../components/charts';
import { formatRupiah } from '../../utils/formatting/currency';
import { Users, Award, DollarSign, Settings, TrendingUp, UserPlus, ShieldCheck, Store } from 'lucide-react';
import { emitToast } from '../../hooks/use-toast';

interface AgentItem {
  id: string;
  name: string;
  location: string;
  salesMonth: number;
  commission: number;
  status: string;
}

export function ResellerDashboardView() {
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [newAgentName, setNewAgentName] = useState('');
  const [newAgentPhone, setNewAgentPhone] = useState('');
  const [newAgentLocation, setNewAgentLocation] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [agents, setAgents] = useState<AgentItem[]>([
    { id: 'AG-01', name: 'Kios Pulsa Sejahtera', location: 'Depok', salesMonth: 18500000, commission: 925000, status: 'ACTIVE' },
    { id: 'AG-02', name: 'Barokah Cell', location: 'Bandung', salesMonth: 12400000, commission: 620000, status: 'ACTIVE' },
    { id: 'AG-03', name: 'Warung Digital Prima', location: 'Bekasi', salesMonth: 8900000, commission: 445000, status: 'ACTIVE' },
    { id: 'AG-04', name: 'Sinar Mandiri PPOB', location: 'Jakarta Timur', salesMonth: 14200000, commission: 710000, status: 'ACTIVE' },
    { id: 'AG-05', name: 'Surya Abadi Pay', location: 'Tangerang', salesMonth: 6500000, commission: 325000, status: 'ACTIVE' },
  ]);

  const handleRegisterAgent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAgentName || !newAgentPhone) return;

    const newAgent: AgentItem = {
      id: `AG-0${agents.length + 1}`,
      name: newAgentName,
      location: newAgentLocation || 'Jabodetabek',
      salesMonth: 0,
      commission: 0,
      status: 'ACTIVE',
    };

    setAgents([newAgent, ...agents]);
    setIsRegisterModalOpen(false);
    setNewAgentName('');
    setNewAgentPhone('');
    setNewAgentLocation('');

    emitToast({
      title: 'Agen Berhasil Didaftarkan!',
      description: `${newAgentName} telah terdaftar dan siap bertransaksi.`,
      type: 'success',
    });
  };

  const columns: Column<AgentItem>[] = [
    {
      key: 'id',
      header: 'ID Agen',
      render: (ag) => <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{ag.id}</span>,
    },
    {
      key: 'name',
      header: 'Nama Gerai Agen',
      render: (ag) => (
        <div>
          <div className="font-semibold text-slate-900 dark:text-slate-100">{ag.name}</div>
          <div className="text-[11px] text-slate-400">{ag.location}</div>
        </div>
      ),
    },
    {
      key: 'salesMonth',
      header: 'Omzet Bulan Ini',
      align: 'right',
      render: (ag) => <span className="font-mono font-medium">{formatRupiah(ag.salesMonth)}</span>,
    },
    {
      key: 'commission',
      header: 'Komisi Anda',
      align: 'right',
      render: (ag) => (
        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
          {formatRupiah(ag.commission)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'right',
      render: (ag) => <Badge variant="success">{ag.status}</Badge>,
    },
  ];

  const chartData = [
    { label: 'PLN', value: 45, color: '#4f46e5' },
    { label: 'Pulsa', value: 30, color: '#06b6d4' },
    { label: 'BPJS/PDAM', value: 15, color: '#10b981' },
    { label: 'E-Money', value: 10, color: '#f59e0b' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              CV Media Jaya Pulsa
            </h1>
            <Badge variant="premium" dot>
              Platinum Tier Reseller
            </Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Total Agen Terdaftar: <span className="font-bold text-slate-700 dark:text-slate-300">48 Agen Aktif</span> • Markup Global: <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">+Rp 250 / trx</span>
          </p>
        </div>
        <Button
          onClick={() => setIsRegisterModalOpen(true)}
          leftIcon={<UserPlus className="w-4 h-4" />}
          className="bg-indigo-600 hover:bg-indigo-500"
        >
          Daftarkan Agen Baru
        </Button>
      </div>

      {/* Reseller Performance Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Total Komisi Bulan Ini"
          value="Rp 4.250.000"
          trend="up"
          change="+18% YoY"
          icon={<DollarSign className="w-5 h-5 text-emerald-600" />}
        />
        <StatCard
          title="Total Transaksi Jaringan"
          value="17.420 Trx"
          trend="up"
          change="Volume: Rp 185.4M"
          icon={<TrendingUp className="w-5 h-5 text-indigo-600" />}
        />
        <StatCard
          title="Saldo Induk Master"
          value="Rp 12.400.000"
          trend="neutral"
          change="Auto-cut downline"
          icon={<Store className="w-5 h-5 text-amber-600" />}
        />
      </div>

      {/* Distribution Chart & Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <DonutChart
            data={chartData}
            title="Distribusi Omzet per Kategori"
            subtitle="Persentase kontribusi lini produk jaringan agen"
            valueFormatter={(v) => `${v}%`}
          />
        </div>
        <div className="lg:col-span-2">
          {/* Agent Performance Table */}
          <DataTable
            columns={columns}
            data={agents.filter((a) => a.name.toLowerCase().includes(searchQuery.toLowerCase()))}
            keyExtractor={(row) => row.id}
            searchable
            searchPlaceholder="Cari agen berdasarkan nama..."
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
          />
        </div>
      </div>

      {/* Register Agent Modal */}
      <Modal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        title="Daftarkan Mitra Agen Baru"
        description="Agen yang didaftarkan akan otomatis terhubung ke sistem komisi markup Anda."
        maxWidth="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsRegisterModalOpen(false)}>
              Batal
            </Button>
            <Button size="sm" onClick={handleRegisterAgent}>
              Simpan & Daftarkan
            </Button>
          </>
        }
      >
        <form onSubmit={handleRegisterAgent} className="space-y-4">
          <Input
            label="Nama Gerai / Konter Agen"
            placeholder="Contoh: Berkah Cell Utama"
            value={newAgentName}
            onChange={(e) => setNewAgentName(e.target.value)}
            required
          />
          <PhoneInput
            label="Nomor WhatsApp Agen"
            value={newAgentPhone}
            onChange={setNewAgentPhone}
            required
          />
          <Input
            label="Kota / Lokasi Gerai"
            placeholder="Contoh: Bandung, Jawa Barat"
            value={newAgentLocation}
            onChange={(e) => setNewAgentLocation(e.target.value)}
          />
        </form>
      </Modal>
    </div>
  );
}
