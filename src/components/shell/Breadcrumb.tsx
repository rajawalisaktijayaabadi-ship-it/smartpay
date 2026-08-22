import React from 'react';
import { ChevronRight, Home, ArrowLeft } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  isCurrent?: boolean;
}

export interface BreadcrumbProps {
  items?: BreadcrumbItem[];
  currentRoute?: string;
  onNavigate?: (href: string) => void;
  showBackOnMobile?: boolean;
  className?: string;
}

export function Breadcrumb({
  items,
  currentRoute,
  onNavigate,
  showBackOnMobile = true,
  className = '',
}: BreadcrumbProps) {
  // Derive breadcrumb from currentRoute if items not provided
  const derivedItems: BreadcrumbItem[] = React.useMemo(() => {
    if (items && items.length > 0) return items;
    if (!currentRoute) return [{ label: 'Beranda', href: '/', isCurrent: true }];

    const parts = currentRoute.split('/').filter(Boolean);
    if (parts.length === 0) return [{ label: 'Beranda', href: '/', isCurrent: true }];

    const routeMap: Record<string, string> = {
      customer: 'Pelanggan',
      merchant: 'Merchant',
      reseller: 'Reseller',
      admin: 'Super Admin',
      wallet: 'Dompet & Saldo',
      ppob: 'Produk & Tagihan',
      travel: 'Tiket & Travel',
      transactions: 'Riwayat Transaksi',
      'ai-assistant': 'Smart AI',
      payments: 'Transaksi Masuk',
      'payment-links': 'Payment Links',
      settlements: 'Penarikan Dana',
      'api-keys': 'API Keys',
      webhooks: 'Webhooks',
      analytics: 'Analitik',
      agents: 'Daftar Agen',
      commissions: 'Komisi',
      'markup-rules': 'Markup Harga',
      'ledger-audit': 'Audit Ledger',
      providers: 'Provider H2H',
      products: 'Katalog Produk',
      'fraud-risk': 'Deteksi Fraud',
      users: 'Pengguna & KYC',
      'system-settings': 'Pengaturan Sistem',
    };

    let accumHref = '';
    const breadcrumbs: BreadcrumbItem[] = [
      { label: 'Beranda', href: `/${parts[0]}` },
    ];

    parts.forEach((part, idx) => {
      accumHref += `/${part}`;
      const label = routeMap[part] || part.charAt(0).toUpperCase() + part.slice(1);
      if (idx === 0) {
        breadcrumbs[0] = { label, href: accumHref };
      } else {
        breadcrumbs.push({
          label,
          href: accumHref,
          isCurrent: idx === parts.length - 1,
        });
      }
    });

    if (breadcrumbs.length > 0) {
      breadcrumbs[breadcrumbs.length - 1].isCurrent = true;
    }

    return breadcrumbs;
  }, [items, currentRoute]);

  const handleItemClick = (e: React.MouseEvent, item: BreadcrumbItem) => {
    if (item.isCurrent || !item.href || !onNavigate) return;
    e.preventDefault();
    onNavigate(item.href);
  };

  const previousItem = derivedItems.length > 1 ? derivedItems[derivedItems.length - 2] : null;

  return (
    <div className={`flex items-center text-xs text-slate-500 dark:text-slate-400 ${className}`}>
      {/* Mobile Back Button (Compact View) */}
      {showBackOnMobile && previousItem && (
        <button
          type="button"
          onClick={(e) => handleItemClick(e, previousItem)}
          className="flex sm:hidden items-center gap-1 font-medium text-slate-700 dark:text-slate-200 hover:text-indigo-600 transition-colors py-1 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke {previousItem.label}</span>
        </button>
      )}

      {/* Full Desktop Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className={`${showBackOnMobile && previousItem ? 'hidden sm:flex' : 'flex'} items-center gap-1.5`}
      >
        <ol className="flex items-center gap-1.5 list-none p-0 m-0">
          {derivedItems.map((item, index) => {
            const isLast = index === derivedItems.length - 1 || item.isCurrent;
            return (
              <li key={index} className="flex items-center gap-1.5">
                {index === 0 ? (
                  <button
                    type="button"
                    onClick={(e) => handleItemClick(e, item)}
                    className={`flex items-center gap-1 transition-colors ${
                      isLast
                        ? 'font-bold text-slate-900 dark:text-slate-100 cursor-default'
                        : 'hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer'
                    }`}
                    aria-current={isLast ? 'page' : undefined}
                  >
                    <Home className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </button>
                ) : isLast ? (
                  <span
                    className="font-bold text-slate-900 dark:text-slate-100 select-none"
                    aria-current="page"
                  >
                    {item.label}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => handleItemClick(e, item)}
                    className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                  >
                    {item.label}
                  </button>
                )}

                {!isLast && (
                  <ChevronRight
                    className="w-3 h-3 text-slate-400 dark:text-slate-600 shrink-0"
                    aria-hidden="true"
                  />
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
}
