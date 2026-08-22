import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import {
  Laptop,
  Smartphone,
  Tablet,
  Shield,
  LogOut,
  Clock,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Layers,
} from 'lucide-react';
import { DeviceSession } from '../../types/auth';

export interface DeviceManagementViewProps {
  onNavigate?: (route: string) => void;
}

export function DeviceManagementView({ onNavigate }: DeviceManagementViewProps) {
  const { deviceSessions, revokeDeviceSession, logoutAllDevices, refreshDevices, user } = useAuth();

  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [isRevokingAll, setIsRevokingAll] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  const getDeviceIcon = (type: DeviceSession['deviceType']) => {
    switch (type) {
      case 'mobile':
        return <Smartphone className="w-5 h-5 text-emerald-500" />;
      case 'tablet':
        return <Tablet className="w-5 h-5 text-teal-500" />;
      case 'desktop':
      default:
        return <Laptop className="w-5 h-5 text-indigo-500" />;
    }
  };

  const handleRevokeSingle = async (session: DeviceSession) => {
    setRevokingId(session.id);
    setFeedbackNotice(null);
    const success = await revokeDeviceSession(session.id);
    setRevokingId(null);
    if (success) {
      setFeedbackNotice(`Sesi pada ${session.deviceName} berhasil dihentikan.`);
    }
  };

  const handleRevokeAllOther = async () => {
    if (!window.confirm('Keluar dari semua perangkat lain yang terhubung dengan akun Anda?')) {
      return;
    }
    setIsRevokingAll(true);
    setFeedbackNotice(null);
    await logoutAllDevices();
    setIsRevokingAll(false);
    setFeedbackNotice('Semua sesi perangkat lain telah berhasil dihentikan demi keamanan.');
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Shield className="w-6 h-6 text-emerald-500" />
            <span>Manajemen Sesi & Perangkat</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Pantau dan kelola seluruh perangkat yang sedang atau pernah mengakses akun SmartPay Anda.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={refreshDevices}
            className="text-xs gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Segarkan</span>
          </Button>

          {deviceSessions.length > 1 && (
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={handleRevokeAllOther}
              isLoading={isRevokingAll}
              className="text-xs gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar Semua Perangkat Lain</span>
            </Button>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedbackNotice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2.5 text-xs text-emerald-800 dark:text-emerald-200 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>{feedbackNotice}</span>
        </div>
      )}

      {/* Active Sessions List */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Daftar Perangkat Aktif ({deviceSessions.length})
        </h2>

        <div className="space-y-3">
          {deviceSessions.map((session) => (
            <div
              key={session.id}
              className={`p-4 sm:p-5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                session.isCurrent
                  ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800/80 shadow-xs'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0">
                  {getDeviceIcon(session.deviceType)}
                </div>

                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {session.deviceName}
                    </span>
                    {session.isCurrent && (
                      <Badge variant="success" size="sm">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span>Perangkat Ini</span>
                      </Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {session.isCurrent ? 'Aktif saat ini' : 'Terakhir aktif beberapa waktu lalu'}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1 font-mono">
                      IP: {session.ipAddressMasked}
                    </span>
                    {session.locationApproximate && (
                      <>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {session.locationApproximate}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Action */}
              <div className="shrink-0 flex items-center justify-end">
                {session.isCurrent ? (
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 px-3 py-1.5 rounded-xl bg-emerald-100/60 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800">
                    Sesi Utama
                  </span>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleRevokeSingle(session)}
                    isLoading={revokingId === session.id}
                    className="text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 border-rose-200 dark:border-rose-800/80 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 mr-1" />
                    <span>Hentikan Sesi</span>
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Security Best Practices Card */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-400">
        <h3 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-500" />
          <span>Tips Keamanan Akun SmartPay</span>
        </h3>
        <p className="leading-relaxed">
          Jika Anda melihat perangkat atau lokasi yang tidak dikenali, segera klik <strong>"Hentikan Sesi"</strong> dan lakukan penggantian kata sandi melalui menu Keamanan Akun.
        </p>
      </div>
    </div>
  );
}
