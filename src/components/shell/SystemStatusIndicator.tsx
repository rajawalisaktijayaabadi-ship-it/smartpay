import React from 'react';
import { ShieldCheck, AlertCircle, RefreshCw } from 'lucide-react';
import { Badge } from '../ui/badge';

export interface SystemStatusIndicatorProps {
  status?: 'OPERATIONAL' | 'DEGRADED' | 'MAINTENANCE';
  latencyMs?: number;
  environment?: 'SANDBOX' | 'PRODUCTION';
  showDetails?: boolean;
}

export function SystemStatusIndicator({
  status = 'OPERATIONAL',
  latencyMs = 128,
  environment = 'SANDBOX',
  showDetails = false,
}: SystemStatusIndicatorProps) {
  const statusConfig = {
    OPERATIONAL: {
      label: 'Sistem Beroperasi Normal',
      dotColor: 'bg-emerald-500',
      badgeVariant: 'success' as const,
      icon: <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />,
    },
    DEGRADED: {
      label: 'Sebagian Layanan Lambat',
      dotColor: 'bg-amber-500',
      badgeVariant: 'warning' as const,
      icon: <AlertCircle className="w-3.5 h-3.5 text-amber-500" />,
    },
    MAINTENANCE: {
      label: 'Maintenance Terjadwal',
      dotColor: 'bg-rose-500',
      badgeVariant: 'danger' as const,
      icon: <RefreshCw className="w-3.5 h-3.5 text-rose-500 animate-spin" />,
    },
  };

  const config = statusConfig[status];

  return (
    <div className="flex items-center gap-2 text-xs">
      <Badge variant={config.badgeVariant} size="sm">
        <span className={`w-1.5 h-1.5 rounded-full ${config.dotColor} animate-pulse`} />
        <span>{config.label}</span>
      </Badge>

      {showDetails && (
        <span className="text-[10px] font-mono text-slate-400">
          Latensi: {latencyMs}ms ({environment})
        </span>
      )}
    </div>
  );
}
