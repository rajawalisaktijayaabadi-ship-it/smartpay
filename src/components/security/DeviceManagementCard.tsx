import React, { useState } from 'react';
import {
  Laptop,
  Smartphone,
  Tablet,
  LogOut,
  ShieldCheck,
  MapPin,
  Clock,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { UserDevice } from '../../types/profile';
import { accountSecurityService } from '../../services/security/account-security.service';
import { Button } from '../ui/button';

interface DeviceManagementCardProps {
  userId: string;
}

export function DeviceManagementCard({ userId }: DeviceManagementCardProps) {
  const [devices, setDevices] = useState<UserDevice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [isRevokingAll, setIsRevokingAll] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const loadDevices = async () => {
    try {
      setIsLoading(true);
      const list = await accountSecurityService.listDevices(userId);
      setDevices(list);
    } catch (err) {
      console.error('Failed to load devices:', err);
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    loadDevices();
  }, [userId]);

  const handleRevokeSingle = async (deviceId: string) => {
    try {
      setRevokingId(deviceId);
      await accountSecurityService.revokeDevice(userId, deviceId);
      setMessage('Sesi perangkat berhasil dihentikan.');
      await loadDevices();
    } catch (err: any) {
      alert(err?.message || 'Gagal mengeluarkan perangkat.');
    } finally {
      setRevokingId(null);
    }
  };

  const handleRevokeAllOther = async () => {
    if (!window.confirm('Apakah Anda yakin ingin mengeluarkan semua perangkat lain dari akun Anda?')) {
      return;
    }
    try {
      setIsRevokingAll(true);
      const count = await accountSecurityService.revokeAllOtherDevices(userId);
      setMessage(`${count} perangkat sesi lain berhasil dikeluarkan.`);
      await loadDevices();
    } catch (err: any) {
      alert(err?.message || 'Gagal mengeluarkan perangkat lain.');
    } finally {
      setIsRevokingAll(false);
    }
  };

  const getDeviceIcon = (type: string) => {
    if (type === 'IOS' || type === 'ANDROID') return <Smartphone className="w-5 h-5" />;
    if (type === 'TABLET') return <Tablet className="w-5 h-5" />;
    return <Laptop className="w-5 h-5" />;
  };

  const otherDevicesCount = devices.filter((d) => !d.isCurrent).length;

  return (
    <div className="p-5 md:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-500" />
            Perangkat & Sesi Terdaftar
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Kelola seluruh browser dan aplikasi mobile yang sedang memiliki akses login aktif ke akun Anda.
          </p>
        </div>

        {otherDevicesCount > 0 && (
          <Button
            size="sm"
            variant="outline"
            onClick={handleRevokeAllOther}
            disabled={isRevokingAll}
            leftIcon={<LogOut className="w-3.5 h-3.5 text-rose-500" />}
            className="text-xs text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/50 hover:bg-rose-50 dark:hover:bg-rose-950/30"
          >
            {isRevokingAll ? 'Memproses...' : 'Keluarkan Perangkat Lain'}
          </Button>
        )}
      </div>

      {message && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300">
          {message}
        </div>
      )}

      {isLoading ? (
        <div className="py-8 text-center text-xs text-slate-400">Memuat daftar perangkat aktif...</div>
      ) : devices.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400">Tidak ada sesi perangkat yang terdaftar.</div>
      ) : (
        <div className="space-y-3">
          {devices.map((device) => (
            <div
              key={device.id}
              className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                device.isCurrent
                  ? 'bg-indigo-50/40 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800/60'
                  : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700/80'
              }`}
            >
              <div className="flex items-start sm:items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    device.isCurrent
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {getDeviceIcon(device.deviceType)}
                </div>

                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {device.deviceName}
                    </span>
                    {device.isCurrent && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        Perangkat Ini (Sesi Aktif)
                      </span>
                    )}
                    {device.trustStatus === 'TRUSTED' && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                        Terpercaya
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 font-medium">
                    <span className="flex items-center gap-1 font-mono">
                      IP: {device.ipAddressMasked}
                    </span>
                    {device.locationApproximate && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {device.locationApproximate}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      Aktif: {new Date(device.lastActiveAt).toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>
              </div>

              {!device.isCurrent && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleRevokeSingle(device.id)}
                  disabled={revokingId === device.id}
                  className="text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0 self-end sm:self-auto"
                >
                  {revokingId === device.id ? 'Mengeluarkan...' : 'Hentikan Sesi'}
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
