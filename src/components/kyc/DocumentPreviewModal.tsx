import React, { useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCw,
  Download,
  ShieldCheck,
  FileText,
  Lock,
  ExternalLink,
  AlertTriangle,
} from 'lucide-react';
import { KycDocument, DOCUMENT_TYPE_LABELS } from '../../types/kyc';
import { Modal } from '../ui/modal';
import { Button } from '../ui/button';
import { DocumentStatusBadge } from './DocumentStatusBadge';

interface DocumentPreviewModalProps {
  document: KycDocument | null;
  isOpen: boolean;
  onClose: () => void;
}

export function DocumentPreviewModal({ document, isOpen, onClose }: DocumentPreviewModalProps) {
  const [zoomLevel, setZoomLevel] = useState(1);
  const [rotationDegrees, setRotationDegrees] = useState(0);

  if (!document) return null;

  const handleZoomIn = () => setZoomLevel((prev) => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoomLevel((prev) => Math.max(prev - 0.25, 0.5));
  const handleRotate = () => setRotationDegrees((prev) => (prev + 90) % 360);

  const isPdf = document.mimeType === 'application/pdf' || document.fileName.endsWith('.pdf');

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        setZoomLevel(1);
        setRotationDegrees(0);
        onClose();
      }}
      title={DOCUMENT_TYPE_LABELS[document.documentType] || document.fileName}
      description={`Dokumen tersimpan aman di private storage (Path: ${document.storagePath})`}
      maxWidth="lg"
    >
      <div className="space-y-4 text-left">
        {/* Document Metadata Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <DocumentStatusBadge status={document.status} size="sm" />
            <span className="text-xs text-slate-500 font-mono">
              v{document.version} • {(document.fileSize / 1024).toFixed(0)} KB • {document.mimeType}
            </span>
          </div>

          {/* Controls: Zoom & Rotate */}
          {!isPdf && (
            <div className="flex items-center gap-1">
              <button
                onClick={handleZoomOut}
                className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                title="Perkecil"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono text-slate-500 px-1">{Math.round(zoomLevel * 100)}%</span>
              <button
                onClick={handleZoomIn}
                className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                title="Perbesar"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={handleRotate}
                className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors ml-1"
                title="Putar 90 Derajat"
              >
                <RotateCw className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Rejection Warning if applicable */}
        {document.rejectionReason && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
            <div>
              <span className="font-bold">Alasan Penolakan / Revisi: </span>
              {document.rejectionReason}
            </div>
          </div>
        )}

        {/* Document Viewer Box */}
        <div className="relative min-h-[340px] max-h-[500px] flex items-center justify-center p-4 rounded-2xl bg-slate-950/90 border border-slate-800 overflow-hidden select-none">
          {isPdf ? (
            <div className="text-center p-8 space-y-3 text-slate-300">
              <FileText className="w-16 h-16 mx-auto text-indigo-400 opacity-80" />
              <div className="text-sm font-semibold">{document.fileName}</div>
              <p className="text-xs text-slate-400 max-w-sm">
                File PDF dokumen resmi. Klik tombol di bawah untuk membuka preview lengkap via short-lived signed URL.
              </p>
              {document.signedUrl && (
                <a
                  href={document.signedUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Buka Dokumen PDF
                </a>
              )}
            </div>
          ) : (
            <div className="overflow-auto max-h-[460px] w-full flex items-center justify-center">
              <img
                src={document.signedUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80'}
                alt={document.fileName}
                referrerPolicy="no-referrer"
                className="max-w-full rounded-lg transition-transform duration-200 shadow-xl object-contain"
                style={{
                  transform: `scale(${zoomLevel}) rotate(${rotationDegrees}deg)`,
                }}
              />
            </div>
          )}
        </div>

        {/* Extracted OCR Information (if available) */}
        {document.extractedData && Object.keys(document.extractedData).length > 0 && (
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              Data Terekstraksi Otomatis (OCR):
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {Object.entries(document.extractedData).map(([key, val]) => (
                <div key={key} className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-700/60">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
                    {key}
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono">
                    {String(val)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer Security Assurance */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-400">
          <div className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-emerald-500" />
            Signed URL privat dengan enkripsi AES-256 at rest
          </div>
          <Button variant="outline" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
}
