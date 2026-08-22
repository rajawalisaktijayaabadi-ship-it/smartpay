import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, StatCard } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { AreaChart, BarChart } from '../../components/charts';
import { ConfirmDialog } from '../../components/ui/confirm-dialog';
import { formatRupiah } from '../../utils/formatting/currency';
import { KeyRound, Webhook, CreditCard, DollarSign, TrendingUp, Copy, CheckCircle2, QrCode, ShieldCheck, Zap } from 'lucide-react';
import { emitToast } from '../../hooks/use-toast';

export function MerchantDashboardView() {
  const [isSettlementOpen, setIsSettlementOpen] = useState(false);
  const [isProcessingSettlement, setIsProcessingSettlement] = useState(false);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    emitToast({
      title: `${label} Disalin`,
      description: 'Key berhasil disalin ke papan klip.',
      type: 'success',
    });
  };

  const handleExecuteSettlement = () => {
    setIsProcessingSettlement(true);
    setTimeout(() => {
      setIsProcessingSettlement(false);
      setIsSettlementOpen(false);
      emitToast({
        title: 'Settlement Diajukan!',
        description: 'Dana Rp 45.850.000 sedang dikirimkan ke rekening BCA PT Berkah Digital.',
        type: 'success',
      });
    }, 1200);
  };

  const volumeChartData = [
    { label: 'Sen', value: 8400000 },
    { label: 'Sel', value: 12200000 },
    { label: 'Rab', value: 9800000 },
    { label: 'Kam', value: 15400000 },
    { label: 'Jum', value: 18900000 },
    { label: 'Sab', value: 24500000 },
    { label: 'Min', value: 14850000 },
  ];

  return (
    <div className="space-y-6">
      {/* Merchant Header & Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              PT Berkah Digital Nusantara
            </h1>
            <Badge variant="success" dot>
              Merchant Verified
            </Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            MID: <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">MER_IDN_99881100</span> • Settlement Bank: BCA (522-0988-123)
          </p>
        </div>
        <Button
          onClick={() => setIsSettlementOpen(true)}
          leftIcon={<DollarSign className="w-4 h-4" />}
          className="bg-indigo-600 hover:bg-indigo-500"
        >
          Tarik Dana (Settlement)
        </Button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Volume Transaksi Hari Ini"
          value="Rp 14.850.000"
          trend="up"
          change="+24% vs kemarin"
          icon={<QrCode className="w-5 h-5 text-indigo-600" />}
        />
        <StatCard
          title="Saldo Siap Tarik (Settled)"
          value="Rp 45.850.000"
          trend="up"
          change="Sedia di rekening"
          icon={<CreditCard className="w-5 h-5 text-emerald-600" />}
        />
        <StatCard
          title="Pending Settlement (H+1)"
          value="Rp 3.200.000"
          trend="neutral"
          change="Kliring BI Fast"
          icon={<Zap className="w-5 h-5 text-amber-600" />}
        />
      </div>

      {/* 7-Day Transaction Analytics Chart */}
      <AreaChart
        data={volumeChartData}
        title="Tren Volume Transaksi QRIS & Payment Gateway (7 Hari Terakhir)"
        subtitle="Analisis pergerakan omset harian merchant secara realtime"
        valueFormatter={(v) => formatRupiah(v)}
        height={220}
      />

      {/* Developer API Keys & Webhooks Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-indigo-600" />
              API Key Sandbox & Production
            </CardTitle>
            <CardDescription>Gunakan Header Authorization: Bearer &lt;API_KEY&gt;</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-0">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">
                Sandbox Secret Key
              </label>
              <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-100 dark:bg-slate-800/80 font-mono text-xs text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                <span className="truncate">smp_sbx_sec_77af9800e21a44c9b0e122</span>
                <button
                  type="button"
                  onClick={() => handleCopy('smp_sbx_sec_77af9800e21a44c9b0e122', 'Sandbox Secret Key')}
                  className="p-1 text-slate-500 hover:text-indigo-600 transition-colors cursor-pointer"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">
                Public Client Key
              </label>
              <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-100 dark:bg-slate-800/80 font-mono text-xs text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                <span className="truncate">smp_pub_client_9901e129845</span>
                <button
                  type="button"
                  onClick={() => handleCopy('smp_pub_client_9901e129845', 'Public Client Key')}
                  className="p-1 text-slate-500 hover:text-indigo-600 transition-colors cursor-pointer"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <Webhook className="w-4 h-4 text-indigo-600" />
              Webhook Callback Realtime
            </CardTitle>
            <CardDescription>Notifikasi instan status pembayaran QRIS & VA</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-0">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">
                Endpoint URL
              </label>
              <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/80 font-mono text-xs text-slate-800 dark:text-slate-200 truncate border border-slate-200 dark:border-slate-700">
                https://api.tokoberkah.com/v1/smartpay/webhook
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              <CheckCircle2 className="w-4 h-4" /> Webhook HMAC-SHA256 Signature Verification Aktif
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Confirmation Dialog for Settlement */}
      <ConfirmDialog
        isOpen={isSettlementOpen}
        onClose={() => setIsSettlementOpen(false)}
        onConfirm={handleExecuteSettlement}
        title="Konfirmasi Pencairan Dana Settlement"
        description="Dana akan ditransfer secara instan melalui kanal BI-FAST ke rekening merchant terdaftar."
        variant="primary"
        confirmText="Cairkan Sekarang"
        isLoading={isProcessingSettlement}
        highlightDetails={[
          { label: 'Total Nominal', value: 'Rp 45.850.000' },
          { label: 'Bank Tujuan', value: 'BCA (Rek: 522-0988-123)' },
          { label: 'Biaya Kliring', value: 'Rp 0 (Bebas Biaya)' },
        ]}
      />
    </div>
  );
}
