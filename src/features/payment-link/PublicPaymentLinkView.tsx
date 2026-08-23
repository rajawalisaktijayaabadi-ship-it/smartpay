import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Lock,
  Clock,
  QrCode,
  Building2,
  Copy,
  CheckCircle,
  ExternalLink,
  Store,
  CreditCard,
  Smartphone,
  ChevronRight,
  AlertCircle,
  RefreshCw,
  ArrowLeft,
} from 'lucide-react';
import { PaymentMethodSelector } from '../../components/payment/PaymentMethodSelector';
import {
  PaymentLinkRecord,
  PaymentMethodCode,
  PaymentMethodEntity,
  PaymentMethodResult,
} from '../../types/payment-method';

export const PublicPaymentLinkView: React.FC = () => {
  // Extract token from URL pathname e.g. /pay/pay_tok_xxx or fallback query param
  const [token, setToken] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [linkData, setLinkData] = useState<PaymentLinkRecord | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodEntity | null>(null);
  const [selectedChannel, setSelectedChannel] = useState<string>('BCA');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [processing, setProcessing] = useState(false);
  const [paymentResult, setPaymentResult] = useState<PaymentMethodResult | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<'PENDING' | 'PAID' | 'EXPIRED' | 'FAILED'>('PENDING');
  const [polling, setPolling] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState<string>('');

  useEffect(() => {
    // Determine token from window.location.pathname e.g. /pay/pay_tok_...
    const pathParts = window.location.pathname.split('/');
    const pathToken = pathParts[pathParts.length - 1];
    const urlParams = new URLSearchParams(window.location.search);
    const searchToken = urlParams.get('token');

    const effectiveToken = (pathToken && pathToken !== 'pay' ? pathToken : searchToken) || 'pay_tok_demomerchant98124';
    setToken(effectiveToken);
    fetchPaymentLink(effectiveToken);
  }, []);

  useEffect(() => {
    if (!linkData?.expiresAt) return;
    const interval = setInterval(() => {
      const remaining = new Date(linkData.expiresAt).getTime() - Date.now();
      if (remaining <= 0) {
        setTimeLeft('Kadaluarsa');
        setPaymentStatus('EXPIRED');
        clearInterval(interval);
      } else {
        const hours = Math.floor(remaining / (1000 * 60 * 60));
        const mins = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
        const secs = Math.floor((remaining % (1000 * 60)) / 1000);
        setTimeLeft(`${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [linkData]);

  const fetchPaymentLink = async (linkToken: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/pay/link/${linkToken}`);
      const json = await res.json();
      if (json.success) {
        setLinkData(json.data);
        if (json.data.customerName) setCustomerName(json.data.customerName);
        if (json.data.customerEmail) setCustomerEmail(json.data.customerEmail);
        if (json.data.customerPhone) setCustomerPhone(json.data.customerPhone);
        if (json.data.status === 'PAID') setPaymentStatus('PAID');
      }
    } catch (err) {
      console.error('Failed to load payment link:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleProcessPayment = async () => {
    if (!selectedMethod || !linkData) return;
    setProcessing(true);
    try {
      const res = await fetch(`/api/pay/link/${token}/process`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethodCode: selectedMethod.code,
          channel: selectedChannel,
          customerName,
          customerEmail,
          customerPhone,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setPaymentResult(json.data.paymentResult);
      } else {
        alert(json.error?.message || 'Gagal memproses pembayaran');
      }
    } catch (err: any) {
      alert(err.message || 'Koneksi bermasalah');
    } finally {
      setProcessing(false);
    }
  };

  const checkStatus = async () => {
    if (!paymentResult || !selectedMethod) return;
    setPolling(true);
    try {
      const res = await fetch(
        `/api/payment-methods/${selectedMethod.code}/status?providerReference=${paymentResult.providerReference}`
      );
      const json = await res.json();
      if (json.success && json.data.status === 'SUCCEEDED') {
        setPaymentStatus('PAID');
      }
    } catch (err) {
      console.error('Status polling error:', err);
    } finally {
      setPolling(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2500);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Menyiapkan halaman checkout aman...</p>
        </div>
      </div>
    );
  }

  if (!linkData) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center space-y-4 shadow-sm">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Tautan Pembayaran Tidak Ditemukan</h2>
          <p className="text-xs text-slate-500">Tautan mungkin sudah kadaluarsa atau tidak valid.</p>
          <a
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Beranda
          </a>
        </div>
      </div>
    );
  }

  if (paymentStatus === 'PAID') {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-900/50 rounded-2xl p-6 text-center space-y-4 shadow-xl">
          <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center mx-auto text-emerald-600 dark:text-emerald-400">
            <CheckCircle className="w-10 h-10" />
          </div>
          <div>
            <span className="px-2.5 py-1 text-xs font-bold bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 rounded-full">
              LUNAS / SETTLED
            </span>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-2">Pembayaran Berhasil!</h2>
            <p className="text-xs text-slate-500 mt-1">Terima kasih, pembayaran Anda telah diverifikasi oleh sistem.</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-left space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Merchant:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{linkData.merchantName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Invoice:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{linkData.shortCode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Total Dibayar:</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                Rp {linkData.amount.toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          <button
            onClick={() => window.location.reload()}
            className="w-full py-2.5 text-xs font-semibold rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900"
          >
            Selesai
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-8 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Top Branding Banner */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-bold shadow-md shadow-emerald-500/20">
              NP
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                {linkData.merchantName}
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
              </h1>
              <p className="text-xs text-slate-500">Nusantara Pay Checkout Hub</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-xs font-semibold">
            <Clock className="w-3.5 h-3.5" />
            <span>{timeLeft || '00:00:00'}</span>
          </div>
        </div>

        {/* Invoice Summary Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {linkData.shortCode}
              </span>
              <span className="text-xs text-slate-400">Public Checkout Link</span>
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">{linkData.title}</h2>
            <p className="text-xs text-slate-500">{linkData.description}</p>
          </div>

          <div className="sm:text-right border-t sm:border-t-0 pt-3 sm:pt-0 w-full sm:w-auto">
            <span className="text-xs text-slate-500">Total Tagihan:</span>
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">
              Rp {linkData.amount.toLocaleString('id-ID')}
            </div>
          </div>
        </div>

        {/* Main Step: Payment Result / Instruction vs Selector */}
        {!paymentResult ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Pilih Metode Pembayaran</h3>
              <p className="text-xs text-slate-500">
                Pilih metode pembayaran yang Anda inginkan dari opsi resmi yang didukung.
              </p>
            </div>

            <PaymentMethodSelector
              amount={linkData.amount}
              currency={linkData.currency}
              selectedMethodCode={selectedMethod?.code || null}
              selectedChannel={selectedChannel}
              onSelectMethod={(method, channel) => {
                setSelectedMethod(method);
                if (channel) setSelectedChannel(channel);
              }}
            />

            {/* Customer Information (Optional / editable) */}
            <div className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-3">
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Informasi Pembeli (Opsional)</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Nama Lengkap"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                />
                <input
                  type="email"
                  placeholder="Email Konfirmasi"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                />
                <input
                  type="tel"
                  placeholder="Nomor WhatsApp"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Submit Button */}
            <button
              disabled={!selectedMethod || processing}
              onClick={handleProcessPayment}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-md ${
                !selectedMethod || processing
                  ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20'
              }`}
            >
              {processing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" /> Menghubungkan ke Gateway...
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" /> Lanjutkan Pembayaran (Rp {((linkData?.amount || 0) + (selectedMethod?.fees?.fixedFee || 0)).toLocaleString('id-ID')})
                </>
              )}
            </button>
          </div>
        ) : (
          /* Active Payment Instruction View */
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Instruksi Pembayaran Aktif
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                  {selectedMethod?.name || 'Metode Terpilih'}
                </h3>
              </div>

              <button
                onClick={() => setPaymentResult(null)}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              >
                Ganti Metode
              </button>
            </div>

            {/* QRIS Instruction */}
            {paymentResult.instructionType === 'QR' && (
              <div className="text-center space-y-4 max-w-sm mx-auto">
                <p className="text-xs text-slate-500">Scan QRIS menggunakan BCA Mobile, GoPay, OVO, ShopeePay, DANA, dll.</p>
                <div className="p-4 bg-white rounded-2xl border border-slate-200 dark:border-slate-700 inline-block shadow-md">
                  <div
                    className="w-48 h-48 mx-auto"
                    dangerouslySetInnerHTML={{
                      __html: paymentResult.qrImage ? `<img src="${paymentResult.qrImage}" class="w-full h-full" />` : '<div class="w-full h-full bg-slate-200" />',
                    }}
                  />
                </div>

                <div className="flex justify-center gap-2">
                  <button
                    onClick={() => copyToClipboard(paymentResult.qrString || '', 'QR String')}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copiedText === 'QR String' ? 'Tersalin!' : 'Salin QR String'}
                  </button>
                </div>
              </div>
            )}

            {/* Virtual Account Instruction */}
            {paymentResult.instructionType === 'VIRTUAL_ACCOUNT' && (
              <div className="space-y-4 max-w-md mx-auto">
                <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/60 space-y-2">
                  <span className="text-xs font-medium text-blue-600 dark:text-blue-400">Nomor Virtual Account {paymentResult.bankName}:</span>
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-mono font-black text-slate-900 dark:text-white tracking-wider">
                      {paymentResult.virtualAccountNumber}
                    </span>
                    <button
                      onClick={() => copyToClipboard(paymentResult.virtualAccountNumber || '', 'VA Number')}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white flex items-center gap-1 shadow-xs"
                    >
                      <Copy className="w-3.5 h-3.5" /> {copiedText === 'VA Number' ? 'Tersalin!' : 'Salin'}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500">Atas Nama: {paymentResult.accountName}</p>
                </div>
              </div>
            )}

            {/* E-Wallet / Deep Link Instruction */}
            {paymentResult.instructionType === 'DEEPLINK' && (
              <div className="space-y-4 text-center max-w-md mx-auto">
                <p className="text-xs text-slate-500">Klik tombol di bawah untuk membuka aplikasi e-wallet Anda secara otomatis:</p>
                <div className="space-y-2">
                  {paymentResult.deepLinkUrl && (
                    <a
                      href={paymentResult.deepLinkUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full py-3 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md"
                    >
                      <ExternalLink className="w-4 h-4" /> Buka Aplikasi E-Wallet
                    </a>
                  )}
                  {paymentResult.redirectUrl && (
                    <a
                      href={paymentResult.redirectUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      Buka via Browser / Web Checkout
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Retail Outlet Instruction */}
            {paymentResult.instructionType === 'PAYMENT_CODE' && (
              <div className="space-y-4 max-w-md mx-auto">
                <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 space-y-2">
                  <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    Tunjukkan Kode Bayar Kasir ({paymentResult.retailOutlet}):
                  </span>
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-mono font-black text-slate-900 dark:text-white tracking-wider">
                      {paymentResult.paymentCode}
                    </span>
                    <button
                      onClick={() => copyToClipboard(paymentResult.paymentCode || '', 'Payment Code')}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 text-white flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" /> {copiedText === 'Payment Code' ? 'Tersalin!' : 'Salin'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Status check action */}
            <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex items-center justify-between">
              <span className="text-xs text-slate-500">Sudah melakukan transfer / pembayaran?</span>
              <button
                onClick={checkStatus}
                disabled={polling}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 flex items-center gap-2"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${polling ? 'animate-spin' : ''}`} />
                {polling ? 'Memeriksa Mutasi...' : 'Cek Status Pembayaran'}
              </button>
            </div>
          </div>
        )}

        {/* Security Footer */}
        <div className="text-center text-[11px] text-slate-400 space-y-1">
          <p className="flex items-center justify-center gap-1">
            <Lock className="w-3 h-3 text-emerald-500" /> Enkripsi TLS 1.3 & Proteksi Anti-Fraud Real-time
          </p>
          <p>© 2026 Nusantara Pay Payment Gateway. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
};
