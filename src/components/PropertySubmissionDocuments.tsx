import React, { useEffect, useState } from 'react';
import { PrivateDriveEvidence } from './PrivateDriveEvidence';

export const PropertySubmissionDocuments: React.FC<{
  ownerUid: string;
  propertyId: string;
  onReviewChange: (propertyId: string, reviewed: boolean) => void;
}> = ({ propertyId, onReviewChange }) => {
  const [documentCount, setDocumentCount] = useState(0);
  useEffect(() => setDocumentCount(0), [propertyId]);

  return (
    <div className="min-w-[190px] space-y-2">
      <p className="font-bold text-slate-800 dark:text-slate-100">Private property documents</p>
      <PrivateDriveEvidence collection="properties" applicationId={propertyId} onCount={setDocumentCount} />
      <label className="flex items-start gap-2 text-[10px] font-semibold text-slate-700 dark:text-slate-200">
        <input type="checkbox" className="mt-0.5 min-h-4 min-w-4"
          disabled={documentCount === 0}
          onChange={event => onReviewChange(propertyId, event.target.checked)} />
        {documentCount > 0
          ? 'I have checked the private property documents above.'
          : 'Document review is unavailable until at least one private document is uploaded.'}
      </label>
    </div>
  );
};