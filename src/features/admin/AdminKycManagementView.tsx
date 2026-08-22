import React, { useState, useEffect } from 'react';
import {
  FileCheck,
  ShieldCheck,
  Search,
  Filter,
  Eye,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Download,
  Brain,
  Sparkles,
  ChevronRight,
  User,
  Building,
  RefreshCw,
  Lock,
} from 'lucide-react';
import {
  KycProfile,
  KycDocument,
  KycReviewHistory,
  KycApplicationStatus,
  KycLevel,
  AiKycAnalysisResult,
  REJECTION_REASONS,
  DOCUMENT_TYPE_LABELS,
} from '../../types/kyc';
import { kycService } from '../../services/kyc/kyc.service';
import { AiKycService } from '../../services/ai/ai-kyc.service';
import { DocumentStatusBadge } from '../../components/kyc/DocumentStatusBadge';
import { DocumentPreviewModal } from '../../components/kyc/DocumentPreviewModal';
import { Button } from '../../components/ui/button';
import { Modal } from '../../components/ui/modal';

interface AdminKycManagementViewProps {
  adminUserId?: string;
  adminName?: string;
}

export function AdminKycManagementView({
  adminUserId = 'usr_admin_01',
  adminName = 'Super Administrator',
}: AdminKycManagementViewProps) {
  const [applications, setApplications] = useState<KycProfile[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Selected Detail
  const [selectedProfile, setSelectedProfile] = useState<KycProfile | null>(null);
  const [reviewHistory, setReviewHistory] = useState<KycReviewHistory[]>([]);
  const [aiAnalysis, setAiAnalysis] = useState<AiKycAnalysisResult | null>(null);
  const [previewDoc, setPreviewDoc] = useState<KycDocument | null>(null);

  // Action Modals
  const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [isCorrectionModalOpen, setIsCorrectionModalOpen] = useState(false);

  // Form states for approval/rejection/correction
  const [assignedLevel, setAssignedLevel] = useState<KycLevel>(KycLevel.LEVEL_1);
  const [internalNote, setInternalNote] = useState('');
  const [rejectionReasonCode, setRejectionReasonCode] = useState<string>('POOR_IMAGE_QUALITY');
  const [rejectionMessage, setRejectionMessage] = useState('');
  const [affectedDocIds, setAffectedDocIds] = useState<string[]>([]);
  const [correctionNote, setCorrectionNote] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const loadApplications = async () => {
    try {
      setIsLoading(true);
      const list = await kycService.listApplications(adminUserId, {
        status: statusFilter === 'ALL' ? undefined : (statusFilter as any),
        search: searchQuery || undefined,
      });
      setApplications(list);
    } catch (err) {
      console.error('Failed to load KYC applications:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
  }, [adminUserId, statusFilter, searchQuery]);

  const handleSelectCase = async (profile: KycProfile) => {
    setSelectedProfile(profile);
    setAssignedLevel(profile.kycLevel === 'LEVEL_0' ? KycLevel.LEVEL_1 : profile.kycLevel);
    setInternalNote('');
    setRejectionMessage('');
    setCorrectionNote('');
    setAffectedDocIds([]);

    try {
      const detail = await kycService.getApplicationDetail(adminUserId, profile.id);
      setReviewHistory(detail.reviews);

      // Trigger AI KYC review assistant
      const analysis = AiKycService.analyzeKycApplication(detail.profile, detail.profile.documents);
      setAiAnalysis(analysis);
    } catch (err) {
      console.error('Failed to load detail:', err);
    }
  };

  const handleApprove = async () => {
    if (!selectedProfile) return;
    try {
      setIsProcessing(true);
      const updated = await kycService.approveApplication(
        adminUserId,
        adminName,
        selectedProfile.id,
        assignedLevel,
        internalNote || 'Disetujui berdasarkan kelengkapan identitas standar regulasi.'
      );
      setSelectedProfile(updated);
      setIsApproveModalOpen(false);
      loadApplications();
      alert(`Aplikasi KYC untuk ${updated.applicantName} berhasil disetujui pada ${assignedLevel}!`);
    } catch (err: any) {
      alert(err?.message || 'Gagal menyetujui KYC.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedProfile) return;
    try {
      setIsProcessing(true);
      const updated = await kycService.rejectApplication(
        adminUserId,
        adminName,
        selectedProfile.id,
        rejectionReasonCode,
        rejectionMessage || 'Dokumen yang diunggah tidak memenuhi ketentuan verifikasi.',
        internalNote
      );
      setSelectedProfile(updated);
      setIsRejectModalOpen(false);
      loadApplications();
      alert(`Aplikasi KYC ${updated.applicantName} telah ditolak.`);
    } catch (err: any) {
      alert(err?.message || 'Gagal menolak KYC.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRequestCorrection = async () => {
    if (!selectedProfile) return;
    if (affectedDocIds.length === 0) {
      alert('Pilih minimal satu dokumen yang memerlukan perbaikan.');
      return;
    }
    try {
      setIsProcessing(true);
      const updated = await kycService.requestCorrection(
        adminUserId,
        adminName,
        selectedProfile.id,
        affectedDocIds,
        'DOCUMENT_CORRECTION_REQUIRED',
        correctionNote || 'Mohon unggah ulang dokumen yang lebih jelas.',
        internalNote
      );
      setSelectedProfile(updated);
      setIsCorrectionModalOpen(false);
      loadApplications();
      alert(`Permintaan revisi berhasil dikirim ke ${updated.applicantName}.`);
    } catch (err: any) {
      alert(err?.message || 'Gagal meminta revisi dokumen.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExport = async () => {
    try {
      const csv = await kycService.exportKycApplications(adminUserId);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `smartpay-kyc-applications-${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err?.message || 'Gagal mengekspor data.');
    }
  };

  return (
    <div className="space-y-6 pb-12 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
            Manajemen Verifikasi KYC & Kepatuhan AML
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Peninjauan manual dokumen identitas (e-KTP, Selfie, NPWP), analisis anomali AI, dan audit kepatuhan regulasi.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleExport}
            leftIcon={<Download className="w-3.5 h-3.5" />}
            className="text-xs"
          >
            Ekspor CSV
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={loadApplications}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            className="text-xs"
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari berdasarkan nama pemohon, email, atau nama badan usaha..."
            className="w-full pl-9 pr-4 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          {[
            { id: 'ALL', label: 'Semua' },
            { id: KycApplicationStatus.UNDER_REVIEW, label: 'Perlu Ditinjau' },
            { id: KycApplicationStatus.NEEDS_CORRECTION, label: 'Revisi' },
            { id: KycApplicationStatus.APPROVED, label: 'Disetujui' },
            { id: KycApplicationStatus.REJECTED, label: 'Ditolak' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Application List + Detail Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Application Cards */}
        <div className="lg:col-span-5 space-y-3">
          {isLoading ? (
            <div className="p-8 text-center text-xs text-slate-400">Memuat daftar pengajuan KYC...</div>
          ) : applications.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              Tidak ada pengajuan KYC yang cocok dengan filter.
            </div>
          ) : (
            applications.map((app) => {
              const isSelected = selectedProfile?.id === app.id;
              return (
                <div
                  key={app.id}
                  onClick={() => handleSelectCase(app)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-50/60 dark:bg-indigo-950/40 border-indigo-500 ring-2 ring-indigo-500/20 shadow-md'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        {app.applicantName}
                        {app.businessName && (
                          <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                            {app.businessName}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5">
                        {app.email} • {app.accountType}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-600 border border-indigo-500/20">
                      {app.kycLevel}
                    </span>
                  </div>

                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3 h-3" />
                      <span>{app.submittedAt ? new Date(app.submittedAt).toLocaleDateString('id-ID') : 'Draft'}</span>
                    </div>
                    <DocumentStatusBadge status={app.status as any} size="sm" />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right: Detailed Case Workspace */}
        <div className="lg:col-span-7">
          {selectedProfile ? (
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg space-y-6">
              {/* Top Case Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-black text-slate-900 dark:text-slate-100">
                      {selectedProfile.applicantName}
                    </h3>
                    <DocumentStatusBadge status={selectedProfile.status as any} />
                  </div>
                  <div className="text-xs text-slate-400 font-mono mt-1">
                    ID: {selectedProfile.id} • Tipe: {selectedProfile.accountType}
                  </div>
                </div>

                {/* Review Action Triggers */}
                <div className="flex items-center gap-2 flex-wrap">
                  {selectedProfile.status !== 'APPROVED' && (
                    <Button
                      size="sm"
                      onClick={() => setIsApproveModalOpen(true)}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                      leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                    >
                      Setujui KYC
                    </Button>
                  )}
                  {selectedProfile.status !== 'APPROVED' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setIsCorrectionModalOpen(true)}
                      className="text-amber-600 dark:text-amber-400 border-amber-300 dark:border-amber-800 hover:bg-amber-50 text-xs font-bold"
                      leftIcon={<AlertTriangle className="w-3.5 h-3.5" />}
                    >
                      Minta Revisi
                    </Button>
                  )}
                  {selectedProfile.status !== 'REJECTED' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setIsRejectModalOpen(true)}
                      className="text-rose-600 dark:text-rose-400 border-rose-300 dark:border-rose-800 hover:bg-rose-50 text-xs font-bold"
                      leftIcon={<XCircle className="w-3.5 h-3.5" />}
                    >
                      Tolak
                    </Button>
                  )}
                </div>
              </div>

              {/* AI KYC ASSISTANT CARD (Anomaly & Summary) */}
              {aiAnalysis && (
                <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/80 to-purple-50/80 dark:from-slate-800/80 dark:to-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-indigo-900 dark:text-indigo-200">
                      <Brain className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      AI KYC Inspector & Fraud Assistant
                    </div>
                    <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-indigo-600 text-white font-mono">
                      Skor Validitas: {aiAnalysis.confidenceScore}%
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {aiAnalysis.summaryText}
                  </p>

                  {/* Anomalies and Mismatches */}
                  {aiAnalysis.mismatchedFields.length > 0 && (
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-900 dark:text-amber-200 space-y-1.5">
                      <div className="font-bold flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                        Perbedaan Data Terdeteksi:
                      </div>
                      {aiAnalysis.mismatchedFields.map((m, idx) => (
                        <div key={idx} className="text-[11px]">
                          • <span className="font-semibold">{m.field}:</span> Isian formulir ({m.profileValue}) vs OCR Dokumen ({m.documentExtractedValue})
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Identity Details Grid */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Data Identitas Terlampir (PII Masking Sesuai UU PDP)
                </h4>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                    <span className="text-[10px] text-slate-400 block font-semibold">Nomor Induk Kependudukan (NIK)</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                      {selectedProfile.nikMasked || 'Belum diisi'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                    <span className="text-[10px] text-slate-400 block font-semibold">Nomor NPWP</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                      {selectedProfile.npwpMasked || 'N/A (Perorangan)'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                    <span className="text-[10px] text-slate-400 block font-semibold">Tempat & Tanggal Lahir</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {selectedProfile.birthPlace || '-'}, {selectedProfile.birthDate || '-'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                    <span className="text-[10px] text-slate-400 block font-semibold">Alamat Domisili</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 truncate block">
                      {selectedProfile.address || '-'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Uploaded Documents List */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Dokumen Lampiran Verifikasi ({selectedProfile.documents.length})
                </h4>

                <div className="space-y-2">
                  {selectedProfile.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-xs shrink-0">
                          {doc.documentType}
                        </div>
                        <div className="truncate text-xs">
                          <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                            {DOCUMENT_TYPE_LABELS[doc.documentType] || doc.fileName}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {(doc.fileSize / 1024).toFixed(0)} KB • Versi {doc.version}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <DocumentStatusBadge status={doc.status} size="sm" />
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setPreviewDoc(doc)}
                          leftIcon={<Eye className="w-3.5 h-3.5" />}
                          className="text-xs"
                        >
                          Tinjau
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Audit Review Timeline */}
              {reviewHistory.length > 0 && (
                <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Riwayat Keputusan Reviewer
                  </h4>
                  <div className="space-y-2 text-xs">
                    {reviewHistory.map((rev) => (
                      <div
                        key={rev.id}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 space-y-1"
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span className="text-indigo-600 dark:text-indigo-400">
                            {rev.reviewerName} ({rev.action})
                          </span>
                          <span className="text-slate-400 font-mono text-[11px]">
                            {new Date(rev.createdAt).toLocaleString('id-ID')}
                          </span>
                        </div>
                        <div className="text-slate-700 dark:text-slate-300">
                          {rev.userVisibleMessage}
                        </div>
                        {rev.internalNote && (
                          <div className="text-[11px] text-slate-400 italic">
                            Catatan internal: {rev.internalNote}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="h-full min-h-[400px] flex items-center justify-center p-8 rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 text-center text-slate-400 text-xs">
              Pilih salah satu pengajuan KYC dari daftar sebelah kiri untuk meninjau berkas dokumen.
            </div>
          )}
        </div>
      </div>

      {/* APPROVE KYC MODAL */}
      <Modal
        isOpen={isApproveModalOpen}
        onClose={() => setIsApproveModalOpen(false)}
        title="Setujui Pengajuan Verifikasi Identitas (KYC)"
        description="Persetujuan akan meningkatkan batas transaksi dan saldo pengguna secara instan."
        maxWidth="md"
      >
        <div className="space-y-4 text-left text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Tingkat KYC yang Diberikan
            </label>
            <select
              value={assignedLevel}
              onChange={(e) => setAssignedLevel(e.target.value as any)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-slate-800 dark:text-slate-200"
            >
              <option value={KycLevel.LEVEL_1}>LEVEL 1 - Verifikasi Identitas e-KTP (Standar)</option>
              <option value={KycLevel.LEVEL_2}>LEVEL 2 - Verifikasi Lengkap (Domisili / NPWP)</option>
              <option value={KycLevel.LEVEL_3}>LEVEL 3 - Korporat / Institusi Bisnis (PT/CV)</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Catatan Internal Tim Compliance (Audit Trail)
            </label>
            <textarea
              rows={3}
              value={internalNote}
              onChange={(e) => setInternalNote(e.target.value)}
              placeholder="Contoh: Dokumen e-KTP valid dan sesuai data Dukcapil. Face match liveness terkonfirmasi 96.2%."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <Button variant="outline" onClick={() => setIsApproveModalOpen(false)} disabled={isProcessing}>
              Batal
            </Button>
            <Button
              onClick={handleApprove}
              disabled={isProcessing}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
            >
              {isProcessing ? 'Menyetujui...' : 'Konfirmasi Persetujuan KYC'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* REJECT KYC MODAL */}
      <Modal
        isOpen={isRejectModalOpen}
        onClose={() => setIsRejectModalOpen(false)}
        title="Tolak Pengajuan KYC"
        description="Penolakan akan menghentikan proses verifikasi dan mengirimkan alasan resmi kepada pengguna."
        maxWidth="md"
      >
        <div className="space-y-4 text-left text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Kode Alasan Penolakan Resmi
            </label>
            <select
              value={rejectionReasonCode}
              onChange={(e) => setRejectionReasonCode(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
            >
              {REJECTION_REASONS.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Pesan untuk Pengguna *
            </label>
            <textarea
              rows={3}
              required
              value={rejectionMessage}
              onChange={(e) => setRejectionMessage(e.target.value)}
              placeholder="Tuliskan alasan penolakan secara spesifik dan mudah dipahami oleh pemohon..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Catatan Internal (Opsional)
            </label>
            <textarea
              rows={2}
              value={internalNote}
              onChange={(e) => setInternalNote(e.target.value)}
              placeholder="Catatan investigasi internal..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <Button variant="outline" onClick={() => setIsRejectModalOpen(false)} disabled={isProcessing}>
              Batal
            </Button>
            <Button
              onClick={handleReject}
              disabled={isProcessing || !rejectionMessage}
              className="bg-rose-600 hover:bg-rose-500 text-white font-bold"
            >
              {isProcessing ? 'Menolak...' : 'Konfirmasi Penolakan'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* REQUEST CORRECTION MODAL */}
      <Modal
        isOpen={isCorrectionModalOpen}
        onClose={() => setIsCorrectionModalOpen(false)}
        title="Minta Perbaikan / Revisi Dokumen"
        description="Pilih dokumen yang perlu diunggah ulang dan sertakan panduan perbaikan."
        maxWidth="md"
      >
        <div className="space-y-4 text-left text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-2">
              Pilih Dokumen yang Memerlukan Revisi:
            </label>
            <div className="space-y-2">
              {selectedProfile?.documents.map((doc) => (
                <label
                  key={doc.id}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={affectedDocIds.includes(doc.id)}
                    onChange={(e) => {
                      if (e.target.checked) setAffectedDocIds([...affectedDocIds, doc.id]);
                      else setAffectedDocIds(affectedDocIds.filter((id) => id !== doc.id));
                    }}
                    className="rounded text-indigo-600"
                  />
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {DOCUMENT_TYPE_LABELS[doc.documentType] || doc.fileName}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Petunjuk Revisi untuk Pengguna *
            </label>
            <textarea
              rows={3}
              required
              value={correctionNote}
              onChange={(e) => setCorrectionNote(e.target.value)}
              placeholder="Contoh: Foto e-KTP silau pada bagian nomor NIK. Mohon foto ulang dengan pencahayaan jelas tanpa flash."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <Button variant="outline" onClick={() => setIsCorrectionModalOpen(false)} disabled={isProcessing}>
              Batal
            </Button>
            <Button
              onClick={handleRequestCorrection}
              disabled={isProcessing || affectedDocIds.length === 0 || !correctionNote}
              className="bg-amber-600 hover:bg-amber-500 text-white font-bold"
            >
              {isProcessing ? 'Mengirim...' : 'Kirim Permintaan Revisi'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* DOCUMENT PREVIEW MODAL */}
      <DocumentPreviewModal
        document={previewDoc}
        isOpen={!!previewDoc}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
}
