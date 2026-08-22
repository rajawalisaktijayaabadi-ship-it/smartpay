import React, { useState } from 'react';
import { AuditLog } from '../../types/security';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Modal } from '../ui/modal';
import {
  Search,
  Download,
  Filter,
  Eye,
  ShieldCheck,
  ShieldAlert,
  Calendar,
  Clock,
  Laptop,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import { emitToast } from '../../hooks/use-toast';
import { auditService } from '../../services/audit/audit.service';
import { maskIpAddress } from '../../utils/security/secret-mask';

interface AuditLogTableProps {
  logs: AuditLog[];
  total: number;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onSearchChange: (query: string) => void;
  onStatusFilterChange: (status?: 'SUCCESS' | 'FAILURE' | 'DENIED') => void;
  isLoading?: boolean;
}

export function AuditLogTable({
  logs,
  total,
  currentPage,
  totalPages,
  onPageChange,
  onSearchChange,
  onStatusFilterChange,
  isLoading = false,
}: AuditLogTableProps) {
  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const handleSearch = (val: string) => {
    setSearch(val);
    onSearchChange(val);
  };

  const handleStatusChange = (val: string) => {
    setSelectedStatus(val);
    onStatusFilterChange(val === 'all' ? undefined : (val as any));
  };

  const handleExport = async (format: 'json' | 'csv') => {
    try {
      setIsExporting(true);
      const res = await auditService.exportLogs({ searchQuery: search }, format);
      const blob = new Blob([res.data], { type: res.mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.filename;
      a.click();
      URL.revokeObjectURL(url);

      emitToast({
        title: 'Export Berhasil',
        description: `Berkas ${res.filename} telah diunduh dengan aman.`,
        type: 'success',
      });
    } catch (err: any) {
      emitToast({
        title: 'Export Gagal',
        description: err.message,
        type: 'error',
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Search & Export Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-1 items-center gap-2 max-w-md">
          <div className="relative flex-1">
            <Input
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Cari aktivitas, request ID, email aktor, IP..."
              leftIcon={<Search className="w-4 h-4 text-slate-400" />}
            />
          </div>

          <select
            value={selectedStatus}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border-none text-xs font-semibold text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="all">Semua Status</option>
            <option value="SUCCESS">SUCCESS</option>
            <option value="DENIED">DENIED (Ditolak)</option>
            <option value="FAILURE">FAILURE</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            leftIcon={<Download className="w-3.5 h-3.5" />}
            onClick={() => handleExport('csv')}
            disabled={isExporting}
          >
            Export CSV
          </Button>
          <Button
            size="sm"
            variant="outline"
            leftIcon={<Download className="w-3.5 h-3.5" />}
            onClick={() => handleExport('json')}
            disabled={isExporting}
          >
            Export JSON
          </Button>
        </div>
      </div>

      {/* Audit Log Data Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <table className="w-full text-left text-xs text-slate-600 dark:text-slate-400">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="px-4 py-3">Waktu & Request ID</th>
              <th className="px-4 py-3">Aktor & Role</th>
              <th className="px-4 py-3">Aksi & Resource</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">IP & Client</th>
              <th className="px-4 py-3 text-right">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                  Tidak ada jejak audit yang cocok dengan filter pencarian.
                </td>
              </tr>
            ) : (
              logs.map((log) => {
                const date = new Date(log.createdAt);
                const timeFormatted = date.toLocaleTimeString('id-ID', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                });
                const dateFormatted = date.toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                });

                return (
                  <tr
                    key={log.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="space-y-0.5">
                        <div className="font-mono text-slate-800 dark:text-slate-200 font-semibold flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {timeFormatted}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">{log.requestId}</div>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <div className="space-y-0.5">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {log.actorName || log.actorEmail || log.actorUserId}
                        </div>
                        <Badge variant="neutral" size="sm">
                          {log.actorRole}
                        </Badge>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <div className="space-y-0.5">
                        <div className="font-mono font-bold text-slate-800 dark:text-slate-200">
                          {log.action}
                        </div>
                        <div className="text-[11px] text-indigo-600 dark:text-indigo-400 font-mono">
                          {log.resource}
                          {log.resourceId ? ` → #${log.resourceId}` : ''}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      {log.status === 'SUCCESS' && (
                        <Badge variant="success" size="sm" dot>
                          SUCCESS
                        </Badge>
                      )}
                      {log.status === 'DENIED' && (
                        <Badge variant="danger" size="sm" dot>
                          DENIED
                        </Badge>
                      )}
                      {log.status === 'FAILURE' && (
                        <Badge variant="warning" size="sm" dot>
                          FAILURE
                        </Badge>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <div className="space-y-0.5 font-mono text-[11px]">
                        <div>{maskIpAddress(log.ipAddress)}</div>
                        <div className="text-[10px] text-slate-400 truncate max-w-[140px]">
                          {log.userAgent || 'SmartPay Service Client'}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setSelectedLog(log)}
                        leftIcon={<Eye className="w-3.5 h-3.5" />}
                      >
                        Lihat
                      </Button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Bar */}
      <div className="flex items-center justify-between px-2 pt-1 text-xs text-slate-500">
        <div>
          Menampilkan <span className="font-bold">{logs.length}</span> dari{' '}
          <span className="font-bold">{total}</span> total jejak audit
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

      {/* Audit Log Detail Dialog */}
      {selectedLog && (
        <Modal
          isOpen={Boolean(selectedLog)}
          onClose={() => setSelectedLog(null)}
          title="Detail Jejak Audit (Immutable Record)"
          description={`ID: ${selectedLog.id} • Dibuat: ${new Date(selectedLog.createdAt).toLocaleString('id-ID')}`}
          maxWidth="md"
          footer={
            <Button size="sm" onClick={() => setSelectedLog(null)}>
              Tutup
            </Button>
          }
        >
          <div className="space-y-4 text-xs text-left">
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
              <div>
                <div className="text-slate-400 text-[11px]">Aksi:</div>
                <div className="font-mono font-bold text-slate-900 dark:text-slate-100">
                  {selectedLog.action}
                </div>
              </div>
              <div>
                <div className="text-slate-400 text-[11px]">Resource:</div>
                <div className="font-mono text-indigo-600 dark:text-indigo-400">
                  {selectedLog.resource}
                </div>
              </div>
              <div>
                <div className="text-slate-400 text-[11px]">Aktor:</div>
                <div className="font-bold text-slate-800 dark:text-slate-200">
                  {selectedLog.actorName || selectedLog.actorEmail || selectedLog.actorUserId}
                </div>
              </div>
              <div>
                <div className="text-slate-400 text-[11px]">Role Aktor:</div>
                <Badge variant="neutral" size="sm">
                  {selectedLog.actorRole}
                </Badge>
              </div>
              <div>
                <div className="text-slate-400 text-[11px]">Status Eksekusi:</div>
                <div className="font-bold">{selectedLog.status}</div>
              </div>
              <div>
                <div className="text-slate-400 text-[11px]">Correlation Request ID:</div>
                <div className="font-mono text-slate-700 dark:text-slate-300">
                  {selectedLog.requestId}
                </div>
              </div>
              <div className="col-span-2">
                <div className="text-slate-400 text-[11px]">IP & User Agent:</div>
                <div className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                  {selectedLog.ipAddress} • {selectedLog.userAgent}
                </div>
              </div>
            </div>

            <div>
              <div className="font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                Sanitized Payload Metadata (PII Redacted)
              </div>
              <pre className="p-3 rounded-xl bg-slate-900 text-slate-200 font-mono text-[11px] overflow-x-auto max-h-48">
                {JSON.stringify(selectedLog.metadata || {}, null, 2)}
              </pre>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
