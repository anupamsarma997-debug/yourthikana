import React, { useEffect, useState } from 'react';
import { FileImage, RefreshCw, Download, X } from 'lucide-react';
import { fetchPrivateDocumentBlob, listPrivateDocuments, type PrivateApplicationCollection, type PrivateDriveFile } from '../lib/privateDrive';

export const PrivateDriveEvidence: React.FC<{ collection: PrivateApplicationCollection; applicationId: string; onCount?: (count: number) => void; onAllReviewed?: (reviewed: boolean) => void }> = ({ collection, applicationId, onCount, onAllReviewed }) => {
  const [files, setFiles] = useState<PrivateDriveFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [opening, setOpening] = useState('');
  const [preview, setPreview] = useState<{ file: PrivateDriveFile; url: string } | null>(null);
  const [reviewedIds, setReviewedIds] = useState<string[]>([]);
  const load = async () => {
    setLoading(true); setError('');
    try {
      const rows = await listPrivateDocuments(collection, applicationId);
      setFiles(rows);
      setReviewedIds([]);
      onCount?.(rows.filter(file => file.category === 'property_document').length);
    } catch (e: any) { console.warn('Private document list request failed:', e); setError('Private documents could not be loaded right now. Please try again later.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); return () => { if (preview?.url) URL.revokeObjectURL(preview.url); }; }, [collection, applicationId]);
  useEffect(() => () => { if (preview?.url) URL.revokeObjectURL(preview.url); }, [preview?.url]);
  const open = async (file: PrivateDriveFile) => {
    setOpening(file.id); setError('');
    try {
      const blob = await fetchPrivateDocumentBlob(file.id);
      const url = URL.createObjectURL(blob);
      setPreview({ file, url });
      setReviewedIds(current => current.includes(file.id) ? current : [...current, file.id]);
    } catch (e: any) { console.warn('Private document preview request failed:', e); setError('This document could not be opened right now. Please try again later.'); }
    finally { setOpening(''); }
  };
  const reviewableFiles = files.filter(file => file.category === 'property_document');
  const allReviewed = reviewableFiles.length > 0 && reviewableFiles.every(file => reviewedIds.includes(file.id));
  useEffect(() => { onAllReviewed?.(allReviewed); }, [allReviewed, onAllReviewed]);
  return <div className="space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
    <div className="flex items-center justify-between gap-2"><p className="text-xs font-bold">Private evidence — Admin only</p><button type="button" onClick={() => void load()} disabled={loading} className="inline-flex min-h-9 items-center gap-1 text-xs font-bold text-blue-700 disabled:opacity-50"><RefreshCw className="h-3.5 w-3.5" />Refresh</button></div>
    {loading && <p className="text-xs text-slate-500">Loading private documents…</p>}
    {!loading && !files.length && !error && <p className="text-xs text-slate-500">No private documents uploaded yet.</p>}
    {files.map(file => <button key={file.id} type="button" onClick={() => void open(file)} disabled={!!opening} className="flex min-h-11 w-full items-center gap-2 rounded-lg bg-slate-50 p-2 text-left text-xs font-semibold text-blue-700 dark:bg-slate-900 dark:text-blue-300 disabled:opacity-50"><FileImage className="h-4 w-4 shrink-0" /><span className="min-w-0 flex-1 break-all">{file.name}<span className="block text-[10px] font-normal text-slate-500">{file.category === 'payment_screenshot' ? 'Payment screenshot' : 'Property document'} · {file.mimeType}</span></span><Download className="h-4 w-4 shrink-0" />{opening === file.id ? 'Opening…' : 'Preview'}</button>)}
    {allReviewed && <p className="text-xs font-bold text-emerald-700">All property documents opened for review.</p>}
    {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
    {preview && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3" role="dialog" aria-modal="true" aria-label="Private document preview">
      <div className="flex h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2 border-b p-3 dark:border-slate-700"><div className="min-w-0"><p className="truncate text-sm font-bold">{preview.file.name}</p><p className="text-[10px] text-slate-500">Private admin preview</p></div><button type="button" onClick={() => setPreview(null)} className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800" aria-label="Close preview"><X /></button></div>
        <div className="min-h-0 flex-1 bg-slate-100 dark:bg-slate-950">
          {preview.file.mimeType === 'application/pdf'
            ? <iframe title={preview.file.name} src={preview.url} className="h-full w-full" />
            : preview.file.mimeType.startsWith('image/')
              ? <img src={preview.url} alt={preview.file.name} className="h-full w-full object-contain" />
              : <p className="p-4 text-sm">Preview is not supported for this file type.</p>}
        </div>
      </div>
    </div>}
  </div>;
};
