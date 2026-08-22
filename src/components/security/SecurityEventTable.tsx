import React, { useState } from 'react';
import { SecurityEvent, SecuritySeverity, SecurityEventStatus } from '../../types/security';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Modal } from '../ui/modal';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  Search,
  Check,
  Ban,
  Radio,
  Sparkles,
} from 'lucide-react';
import { maskIpAddress } from '../../utils/security/secret-mask';
import { emitToast } from '../../hooks/use-toast';

interface SecurityEventTableProps {
  events: SecurityEvent[];
  total: number;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onSearchChange: (query: string) => void;
  onSeverityFilterChange: (severity?: SecuritySeverity) => void;
  onStatusFilterChange: (status?: SecurityEventStatus) => void;
  onUpdateStatus: (id: string, status: SecurityEventStatus) => Promise<void>;
  isLoading?: boolean;
}

export function SecurityEventTable({
  events,
  total,
  currentPage,
  totalPages,
  onPageChange,
  onSearchChange,
  onSeverityFilterChange,
  onStatusFilterChange,
  onUpdateStatus,
  isLoading = false,
}: SecurityEventTableProps) {
  const [search, setSearch] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedEvent, setSelectedEvent] = useState<SecurityEvent | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const handleSeverityChange = (val: string) => {
    setSelectedSeverity(val);
    onSeverityFilterChange(val === 'all' ? undefined : (val as SecuritySeverity));
  };

  const handleStatusChange = (val: string) => {
    setSelectedStatus(val);
    onStatusFilterChange(val === 'all' ? undefined : (val as SecurityEventStatus));
  };

  const handleStatusAction = async (id: string, newStatus: SecurityEventStatus) => {
    try {
      setIsUpdating(true);
      await onUpdateStatus(id, newStatus);
      if (selectedEvent && selectedEvent.id === id) {
        setSelectedEvent({ ...selectedEvent, status: newStatus });
      }
      emitToast({
        title: 'Status Insiden Diperbarui',
        description: `Insiden telah ditandai sebagai ${newStatus}.`,
        type: 'success',
      });
    } catch (err: any) {
      emitToast({
        title: 'Gagal Memperbarui',
        description: err.message,
        type: 'error',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const severityBadges: Record<
    SecuritySeverity,
    { variant: 'danger' | 'warning' | 'info' | 'neutral' | 'premium'; label: string }
  > = {
    CRITICAL: { variant: 'danger', label: 'CRITICAL' },
    HIGH: { variant: 'danger', label: 'HIGH' },
    MEDIUM: { variant: 'warning', label: 'MEDIUM' },
    LOW: { variant: 'info', label: 'LOW' },
    INFO: { variant: 'neutral', label: 'INFO' },
  };

  const statusBadges: Record<
    SecurityEventStatus,
    { variant: 'danger' | 'warning' | 'success' | 'neutral'; label: string }
  > = {
    OPEN: { variant: 'danger', label: 'OPEN' },
    ACKNOWLEDGED: { variant: 'warning', label: 'ACKNOWLEDGED' },
    RESOLVED: { variant: 'success', label: 'RESOLVED' },
    IGNORED: { variant: 'neutral', label: 'IGNORED' },
  };

  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-1 items-center gap-2 max-w-lg">
          <div className="relative flex-1">
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                onSearchChange(e.target.value);
              }}
              placeholder="Cari tipe event, deskripsi insiden, IP, request ID..."
              leftIcon={<Search className="w-4 h-4 text-slate-400" />}
            />
          </div>

          <select
            value={selectedSeverity}
            onChange={(e) => handleSeverityChange(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border-none text-xs font-semibold text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="all">Semua Severity</option>
            <option value="CRITICAL">CRITICAL</option>
            <option value="HIGH">HIGH</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="LOW">LOW</option>
            <option value="INFO">INFO</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border-none text-xs font-semibold text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="all">Semua Status</option>
            <option value="OPEN">OPEN</option>
            <option value="ACKNOWLEDGED">ACKNOWLEDGED</option>
            <option value="RESOLVED">RESOLVED</option>
            <option value="IGNORED">IGNORED</option>
          </select>
        </div>
      </div>

      {/* Security Event Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <table className="w-full text-left text-xs text-slate-600 dark:text-slate-400">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="px-4 py-3">Severity & Waktu</th>
              <th className="px-4 py-3">Tipe & Deskripsi Insiden</th>
              <th className="px-4 py-3">Aktor & IP</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Tindakan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {events.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-slate-400">
                  Tidak ada insiden keamanan yang ditemukan.
                </td>
              </tr>
            ) : (
              events.map((event) => {
                const date = new Date(event.createdAt);
                const timeFormatted = date.toLocaleTimeString('id-ID', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                });

                return (
                  <tr
                    key={event.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3.5">
                      <div className="space-y-1">
                        <Badge variant={severityBadges[event.severity].variant} size="sm" dot>
                          {severityBadges[event.severity].label}
                        </Badge>
                        <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {timeFormatted}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 max-w-sm">
                      <div className="space-y-0.5">
                        <div className="font-mono font-bold text-slate-900 dark:text-slate-100">
                          {event.type}
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                          {event.description}
                        </p>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="space-y-0.5 font-mono text-[11px]">
                        <div className="text-slate-800 dark:text-slate-200 font-semibold truncate max-w-[150px]">
                          {event.actorEmail || event.userId || 'System Sentinel'}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {maskIpAddress(event.ipAddress)}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <Badge variant={statusBadges[event.status].variant} size="sm">
                        {statusBadges[event.status].label}
                      </Badge>
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setSelectedEvent(event)}
                          leftIcon={<Eye className="w-3.5 h-3.5" />}
                        >
                          Detail
                        </Button>
                        {event.status === 'OPEN' && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-emerald-600 hover:text-emerald-700"
                            onClick={() => handleStatusAction(event.id, 'RESOLVED')}
                            disabled={isUpdating}
                          >
                            Resolve
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between px-2 pt-1 text-xs text-slate-500">
        <div>
          Menampilkan <span className="font-bold">{events.length}</span> dari{' '}
          <span className="font-bold">{total}</span> total insiden keamanan
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant="outline"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
          >
            Sebelumnya
          </Button>
          <span className="px-2 font-mono font-bold text-slate-700 dark:text-slate-300">
            {currentPage} / {totalPages}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
          >
            Selanjutnya
          </Button>
        </div>
      </div>

      {/* Incident Detail Modal */}
      {selectedEvent && (
        <Modal
          isOpen={Boolean(selectedEvent)}
          onClose={() => setSelectedEvent(null)}
          title={`Insiden Keamanan: ${selectedEvent.type}`}
          description={`ID: ${selectedEvent.id} • Dideteksi: ${new Date(selectedEvent.createdAt).toLocaleString('id-ID')}`}
          maxWidth="md"
        >
          <div className="space-y-4 text-xs text-left">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Tingkat Bahaya:</span>
                <Badge variant={severityBadges[selectedEvent.severity].variant} size="sm" dot>
                  {selectedEvent.severity}
                </Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Status Penanganan:</span>
                <Badge variant={statusBadges[selectedEvent.status].variant} size="sm">
                  {selectedEvent.status}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Aktor Terkait:</span>
                <span className="font-mono font-bold">{selectedEvent.actorEmail || selectedEvent.userId || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Alamat IP:</span>
                <span className="font-mono">{selectedEvent.ipAddress || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Correlation Request ID:</span>
                <span className="font-mono text-indigo-600">{selectedEvent.requestId || '-'}</span>
              </div>
            </div>

            <div>
              <div className="font-bold text-slate-700 dark:text-slate-300 mb-1">Deskripsi Kronologi</div>
              <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                {selectedEvent.description}
              </div>
            </div>

            <div>
              <div className="font-bold text-slate-700 dark:text-slate-300 mb-1">Metadata Investigasi Forensik</div>
              <pre className="p-3 rounded-xl bg-slate-900 text-slate-200 font-mono text-[11px] overflow-x-auto max-h-40">
                {JSON.stringify(selectedEvent.metadata || {}, null, 2)}
              </pre>
            </div>

            {/* Workflow Action Buttons */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleStatusAction(selectedEvent.id, 'ACKNOWLEDGED')}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-semibold hover:bg-amber-100"
                >
                  Acknowledge
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusAction(selectedEvent.id, 'RESOLVED')}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold hover:bg-emerald-100"
                >
                  Resolve
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusAction(selectedEvent.id, 'IGNORED')}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 hover:bg-slate-200"
                >
                  Ignore
                </button>
              </div>

              <Button size="sm" variant="outline" onClick={() => setSelectedEvent(null)}>
                Tutup
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
