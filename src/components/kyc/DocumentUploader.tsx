import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileCheck,
  AlertCircle,
  Eye,
  RefreshCw,
  Camera,
  Loader2,
  Trash2,
} from 'lucide-react';
import {
  IndonesiaDocumentType,
  KycDocument,
  DOCUMENT_TYPE_LABELS,
} from '../../types/kyc';
import { KycStorageService } from '../../services/kyc/kyc-storage.service';
import { DocumentStatusBadge } from './DocumentStatusBadge';
import { Button } from '../ui/button';

interface DocumentUploaderProps {
  documentType: IndonesiaDocumentType;
  existingDocument?: KycDocument;
  kycProfileId: string;
  userId: string;
  isReadOnly?: boolean;
  onUploadSuccess: (newDoc: KycDocument) => void;
  onPreview: (doc: KycDocument) => void;
}

export function DocumentUploader({
  documentType,
  existingDocument,
  kycProfileId,
  userId,
  isReadOnly = false,
  onUploadSuccess,
  onPreview,
}: DocumentUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setErrorMessage(null);

    const validation = KycStorageService.validateFile(file);
    if (!validation.isValid) {
      setErrorMessage(validation.error || 'File tidak valid.');
      return;
    }

    try {
      setIsUploading(true);
      setUploadProgress(25);

      const interval = setInterval(() => {
        setUploadProgress((p) => (p < 85 ? p + 20 : p));
      }, 100);

      const stored = await KycStorageService.uploadDocument({
        userId,
        kycProfileId,
        documentId: `doc_${documentType.toLowerCase()}_${Date.now()}`,
        file,
      });

      clearInterval(interval);
      setUploadProgress(100);

      const newDoc: KycDocument = {
        id: `doc_${documentType.toLowerCase()}_${Date.now()}`,
        kycProfileId,
        userId,
        documentType,
        fileName: stored.fileName,
        fileSize: stored.fileSize,
        mimeType: stored.mimeType,
        storagePath: stored.storagePath,
        version: existingDocument ? existingDocument.version + 1 : 1,
        status: 'UPLOADED',
        signedUrl: stored.signedUrl,
        signedUrlExpiresAt: stored.signedUrlExpiresAt,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      onUploadSuccess(newDoc);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Gagal mengunggah dokumen.');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isReadOnly) setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (isReadOnly || isUploading) return;
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {DOCUMENT_TYPE_LABELS[documentType] || documentType}
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {documentType === 'KTP'
              ? 'Foto e-KTP fisik asli. Pastikan teks NIK dan foto tampak jelas tanpa pantulan cahaya.'
              : documentType === 'SELFIE_WITH_ID'
              ? 'Foto selfie memegang e-KTP di samping wajah. Wajah dan data KTP harus terbaca.'
              : documentType === 'NPWP'
              ? 'Kartu NPWP fisik perorangan atau badan usaha.'
              : 'Dokumen pendukung resmi (PDF/JPG/PNG max 5MB).'}
          </p>
        </div>

        {existingDocument && (
          <DocumentStatusBadge status={existingDocument.status} size="sm" />
        )}
      </div>

      {/* Existing Document Bar if already uploaded */}
      {existingDocument && (
        <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0 font-bold text-xs">
              v{existingDocument.version}
            </div>
            <div className="truncate">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                {existingDocument.fileName}
              </div>
              <div className="text-[11px] text-slate-400">
                {(existingDocument.fileSize / 1024).toFixed(0)} KB • Diunggah:{' '}
                {new Date(existingDocument.createdAt).toLocaleDateString('id-ID')}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPreview(existingDocument)}
              leftIcon={<Eye className="w-3.5 h-3.5" />}
              className="text-xs"
            >
              Lihat
            </Button>
            {!isReadOnly && existingDocument.status !== 'APPROVED' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
              >
                Ganti
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Upload Dropzone (Show if no document or if replaceable) */}
      {(!existingDocument || (existingDocument.status === 'REJECTED' && !isReadOnly)) && (
        <div
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all cursor-pointer ${
            isDragging
              ? 'border-indigo-500 bg-indigo-500/5'
              : 'border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-600 bg-slate-50/50 dark:bg-slate-900/50'
          }`}
          onClick={() => !isUploading && fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                handleFile(e.target.files[0]);
              }
            }}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                handleFile(e.target.files[0]);
              }
            }}
          />

          {isUploading ? (
            <div className="py-4 space-y-3">
              <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Mengunggah & Mengamankan Dokumen... ({uploadProgress}%)
              </div>
              <div className="h-1.5 w-48 mx-auto bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-full bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800/60 flex items-center justify-center mx-auto text-indigo-600 dark:text-indigo-400 shadow-xs">
                <UploadCloud className="w-6 h-6" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Tarik file ke sini, atau <span className="text-indigo-600 dark:text-indigo-400 underline">pilih file</span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Format didukung: JPG, PNG, WEBP, PDF (Maks. 5 MB)
                </p>
              </div>

              {/* Mobile Camera Option Button */}
              <div className="pt-1 flex items-center justify-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    cameraInputRef.current?.click();
                  }}
                  leftIcon={<Camera className="w-3.5 h-3.5" />}
                  className="text-xs"
                >
                  Ambil Foto Kamera
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
}
