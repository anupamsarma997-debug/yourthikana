import React, { useEffect, useState } from 'react';
import { getDownloadURL, listAll, ref } from 'firebase/storage';
import { storage } from '../lib/firebase';

type DocumentItem = { name: string; url: string };

export const PropertySubmissionDocuments: React.FC<{
  ownerUid: string;
  propertyId: string;
  onReviewChange: (propertyId: string, reviewed: boolean) => void;
}> = ({ ownerUid, propertyId, onReviewChange }) => {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    onReviewChange(propertyId, false);
    const load = async () => {
      if (!storage || !ownerUid || !propertyId) {
        setError('Secure document storage is unavailable.');
        setLoading(false);
        return;
      }
      try {
        const folder = ref(storage, `property-submission-documents/${ownerUid}/${propertyId}`);
        const result = await listAll(folder);
        const items = await Promise.all(result.items.map(async item => ({
          name: item.name.replace(/^\d+-/, ''),
          url: await getDownloadURL(item),
        })));
        if (!cancelled) {
          setDocuments(items);
          setError(items.length ? '' : 'No documents uploaded.');
        }
      } catch (cause: any) {
        if (!cancelled) {
          setDocuments([]);
          setError(cause?.code === 'storage/object-not-found' ? 'No documents uploaded.' : 'Could not load private documents. Check admin access / Storage rules.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [ownerUid, propertyId, onReviewChange]);

  return (
    <div className="min-w-[190px] space-y-2">
      <p className="font-bold text-slate-800 dark:text-slate-100">Private proof documents</p>
      {loading ? <p className="text-[10px] text-slate-500">Loading…</p> : null}
      {error ? <p className="text-[10px] text-amber-700 dark:text-amber-300">{error}</p> : null}
      {documents.map((item, index) => (
        <a key={item.url} href={item.url} target="_blank" rel="noreferrer" download
          className="block max-w-[230px] break-all rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-[10px] font-semibold text-blue-700 underline dark:border-slate-700 dark:bg-slate-900 dark:text-blue-300">
          Download {index + 1}: {item.name}
        </a>
      ))}
      {!loading && documents.length > 0 && (
        <label className="flex items-start gap-2 text-[10px] font-semibold text-slate-700 dark:text-slate-200">
          <input type="checkbox" className="mt-0.5" onChange={event => onReviewChange(propertyId, event.target.checked)} />
          I have opened and checked these documents.
        </label>
      )}
    </div>
  );
};
