import React, { useState, useRef, useEffect } from 'react';
import {
  Bell,
  CheckCheck,
  Zap,
  CreditCard,
  Wallet,
  ShieldAlert,
  Sparkles,
  ChevronRight,
  X,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { Badge } from '../ui/badge';
import { emitToast } from '../../hooks/use-toast';

export type NotificationCategory =
  | 'ALL'
  | 'TRANSACTION'
  | 'PAYMENT'
  | 'WALLET'
  | 'SECURITY'
  | 'SYSTEM'
  | 'PROMO'
  | 'AI';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: NotificationCategory;
  timestamp: string;
  read: boolean;
  actionUrl?: string;
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif_01',
    title: 'Pembayaran Token PLN Berhasil',
    message: 'Token PLN Prepaid 200rb (No. Meter: 51234567890) berhasil diterbitkan: 4521-8890-1234-9981-4567',
    category: 'TRANSACTION',
    timestamp: '2 menit lalu',
    read: false,
    actionUrl: '/customer/transactions',
  },
  {
    id: 'notif_02',
    title: 'Deposit Saldo Otomatis Masuk',
    message: 'Deposit Rp 500.000 via QRIS BCA telah dikreditkan ke saldo utama Anda.',
    category: 'WALLET',
    timestamp: '15 menit lalu',
    read: false,
    actionUrl: '/customer/wallet',
  },
  {
    id: 'notif_03',
    title: 'AI Smart Insight: Efisiensi Pulsa',
    message: 'Gemini AI mendeteksi potensi hemat 8% untuk paket data bulanan Telkomsel Anda.',
    category: 'AI',
    timestamp: '1 jam lalu',
    read: false,
    actionUrl: '/customer/ai-assistant',
  },
  {
    id: 'notif_04',
    title: 'Sesi Login Baru Terdeteksi',
    message: 'Login sukses dari Chrome (macOS) IP 103.24.112.4 di Jakarta Selatan.',
    category: 'SECURITY',
    timestamp: '5 jam lalu',
    read: true,
  },
  {
    id: 'notif_05',
    title: 'Promo Spesial PPOB Weekend',
    message: 'Cashback Rp 5.000 untuk setiap transaksi PDAM dan BPJS Kesehatan akhir pekan ini.',
    category: 'PROMO',
    timestamp: '1 hari lalu',
    read: true,
    actionUrl: '/customer/ppob',
  },
];

export interface NotificationCenterProps {
  onNavigate?: (href: string) => void;
}

export function NotificationCenter({ onNavigate }: NotificationCenterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [activeCategory, setActiveCategory] = useState<NotificationCategory>('ALL');
  const popoverRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    emitToast({
      title: 'Semua Notifikasi Dibaca',
      description: 'Seluruh pesan telah ditandai sebagai sudah dibaca.',
      type: 'success',
    });
  };

  const handleItemClick = (item: NotificationItem) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
    );
    if (item.actionUrl && onNavigate) {
      onNavigate(item.actionUrl);
      setIsOpen(false);
    }
  };

  const filteredNotifications = notifications.filter((item) => {
    if (activeCategory === 'ALL') return true;
    return item.category === activeCategory;
  });

  const getCategoryIcon = (category: NotificationCategory) => {
    switch (category) {
      case 'TRANSACTION':
        return <Zap className="w-4 h-4 text-amber-500" />;
      case 'WALLET':
        return <Wallet className="w-4 h-4 text-emerald-500" />;
      case 'AI':
        return <Sparkles className="w-4 h-4 text-indigo-500" />;
      case 'SECURITY':
        return <ShieldAlert className="w-4 h-4 text-rose-500" />;
      case 'PAYMENT':
        return <CreditCard className="w-4 h-4 text-sky-500" />;
      default:
        return <Bell className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="relative inline-block" ref={popoverRef}>
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        aria-label={`Buka Notifikasi (${unreadCount} belum dibaca)`}
        aria-expanded={isOpen}
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-black text-white ring-2 ring-white dark:ring-slate-900 animate-pulse">
            {unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown / Popover Container */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-[calc(100vw-32px)] sm:w-96 origin-top-right rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
          {/* Header */}
          <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/30">
            <div className="flex items-center gap-2">
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                Pusat Notifikasi
              </h3>
              {unreadCount > 0 && (
                <Badge variant="danger" size="sm">
                  {unreadCount} Baru
                </Badge>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Tandai Semua Dibaca</span>
              </button>
            )}
          </div>

          {/* Category Chips */}
          <div className="flex items-center gap-1.5 p-2 overflow-x-auto border-b border-slate-100 dark:border-slate-800 scrollbar-none bg-slate-50/30 dark:bg-slate-800/20">
            {[
              { id: 'ALL', label: 'Semua' },
              { id: 'TRANSACTION', label: 'Transaksi' },
              { id: 'WALLET', label: 'Dompet' },
              { id: 'AI', label: 'Smart AI' },
              { id: 'SECURITY', label: 'Keamanan' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id as NotificationCategory)}
                className={`text-[11px] font-medium px-2.5 py-1 rounded-full whitespace-nowrap transition-colors cursor-pointer ${
                  activeCategory === cat.id
                    ? 'bg-indigo-600 text-white font-semibold shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* List of Notifications */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[340px] overflow-y-auto">
            {filteredNotifications.length === 0 ? (
              <div className="py-8 text-center px-4">
                <CheckCircle2 className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Tidak ada notifikasi
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Anda sudah membaca semua pesan dalam kategori ini.
                </p>
              </div>
            ) : (
              filteredNotifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => handleItemClick(notif)}
                  className={`p-3 sm:p-3.5 flex items-start gap-3 transition-colors cursor-pointer ${
                    notif.read
                      ? 'bg-transparent hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      : 'bg-indigo-50/40 dark:bg-indigo-950/20 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/30'
                  }`}
                >
                  <div className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 shrink-0 shadow-xs">
                    {getCategoryIcon(notif.category)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <h4
                        className={`text-xs truncate ${
                          notif.read
                            ? 'font-medium text-slate-800 dark:text-slate-200'
                            : 'font-bold text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {notif.title}
                      </h4>
                      {!notif.read && (
                        <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2 mt-0.5 leading-relaxed">
                      {notif.message}
                    </p>
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-1.5 font-mono">
                      <Clock className="w-3 h-3" />
                      <span>{notif.timestamp}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="p-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-center">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                if (onNavigate) onNavigate('/customer/transactions');
              }}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Lihat Semua Aktivitas Transaksi</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
