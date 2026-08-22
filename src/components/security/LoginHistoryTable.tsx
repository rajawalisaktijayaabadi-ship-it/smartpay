import React, { useState } from 'react';
import {
  History,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  MapPin,
  Laptop,
  Smartphone,
  Tablet,
  Calendar,
  Filter,
} from 'lucide-react';
import { LoginHistoryRecord } from '../../types/profile';
import { accountSecurityService } from '../../services/security/account-security.service';

interface LoginHistoryTableProps {
  userId: string;
}

export function LoginHistoryTable({ userId }: LoginHistoryTableProps) {
  const [history, setHistory] = useState<LoginHistoryRecord[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState(true);

  React.useEffect(() => {
    setIsLoading(true);
    accountSecurityService
      .listLoginHistory(userId)
      .then((data) => setHistory(data))
      .catch((err) => console.error(err))
      .finally(() => setIsLoading(false));
  }, [userId]);

  const filteredHistory = history.filter((item) => {
    if (filterStatus === 'ALL') return true;
    return item.status === filterStatus;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'SUCCESS':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3" /> Berhasil
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
            <XCircle className="w-3 h-3" /> Gagal
          </span>
        );
      case 'BLOCKED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            <ShieldAlert className="w-3 h-3" /> Diblokir
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-500/10 text-slate-600 dark:text-slate-400">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="p-5 md:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <History className="w-5 h-5 text-indigo-500" />
            Riwayat Aktivitas Login
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Log audit keamanan setiap upaya login, metode autentikasi, dan lokasi IP (masking PII).
          </p>
        </div>

        {/* Filter */}
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="text-xs font-semibold px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300"
          >
            <option value="ALL">Semua Status</option>
            <option value="SUCCESS">Berhasil Saja</option>
            <option value="FAILED">Gagal Saja</option>
            <option value="BLOCKED">Diblokir Saja</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="py-8 text-center text-xs text-slate-400">Memuat riwayat login...</div>
      ) : filteredHistory.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400">Tidak ada catatan login yang cocok.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-2.5 px-3">Waktu & Tanggal</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Perangkat & Browser</th>
                <th className="py-2.5 px-3">Alamat IP & Lokasi</th>
                <th className="py-2.5 px-3">Metode Autentikasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredHistory.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-3 whitespace-nowrap font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {new Date(item.createdAt).toLocaleString('id-ID')}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    {getStatusBadge(item.status)}
                    {item.failureReason && (
                      <div className="text-[10px] text-rose-500 mt-1 max-w-[200px] truncate" title={item.failureReason}>
                        {item.failureReason}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">
                      {item.deviceName}
                    </div>
                    <div className="text-[11px] text-slate-400">{item.os} • {item.browser}</div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-mono text-slate-800 dark:text-slate-200">
                      {item.ipAddressMasked}
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-1">
                      {item.locationApproximate && (
                        <>
                          <MapPin className="w-2.5 h-2.5" />
                          {item.locationApproximate}
                        </>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-[10px] font-bold text-slate-600 dark:text-slate-300">
                      {item.loginMethod}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
