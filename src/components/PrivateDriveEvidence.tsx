import React, { useEffect, useState } from 'react';
import { FileImage, RefreshCw, Download } from 'lucide-react';
import { listPrivateDocuments, openPrivateDocument, type PrivateApplicationCollection, type PrivateDriveFile } from '../lib/privateDrive';

export const PrivateDriveEvidence: React.FC<{ collection: PrivateApplicationCollection; applicationId: string; onCount?: (count: number) => void }> = ({ collection, applicationId, onCount }) => {
  const [files, setFiles] = useState<PrivateDriveFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [opening, setOpening] = useState('');
  const load = async () => {
    setLoading(true); setError('');
    try { const rows = await listPrivateDocuments(collection, applicationId); setFiles(rows); onCount?.(rows.filter(file => file.category === 'property_document').length); }
    catch (e: any) { setError(e?.message || 'Private documents load nahi hue.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, [collection, applicationId, onCount]);
  const open = async (file: PrivateDriveFile) => {
    setOpening(file.id);
    try { await openPrivateDocument(file.id); }
    catch (e: any) { setError(e?.message || 'Document open nahi hua.'); }
    finally { setOpening(''); }
  };
  return <div className="space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
    <div className="flex items-center justify-between gap-2"><p className="text-xs font-bold">Private evidence — Admin only</p><button type="button" onClick={() => void load()} disabled={loading} className="inline-flex min-h-9 items-center gap-1 text-xs font-bold text-blue-700 disabled:opacity-50"><RefreshCw className="h-3.5 w-3.5" />Refresh</button></div>
    {loading && <p className="text-xs text-slate-500">Loading private documents…</p>}
    {!loading && !files.length && !error && <p className="text-xs text-slate-500">No private documents uploaded yet.</p>}
    {files.map(file => <button key={file.id} type="button" onClick={() => void open(file)} disabled={!!opening} className="flex min-h-11 w-full items-center gap-2 rounded-lg bg-slate-50 p-2 text-left text-xs font-semibold text-blue-700 dark:bg-slate-900 dark:text-blue-300 disabled:opacity-50"><FileImage className="h-4 w-4 shrink-0" /><span className="min-w-0 flex-1 break-all">{file.name}<span className="block text-[10px] font-normal text-slate-500">{file.category === 'payment_screenshot' ? 'Payment screenshot' : 'Property document'} · {file.mimeType}</span></span><Download className="h-4 w-4 shrink-0" />{opening === file.id ? 'Opening…' : ''}</button>)}
    {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
  </div>;
};
