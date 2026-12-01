import React from 'react';
import { PrivateDriveEvidence } from './PrivateDriveEvidence';

export const PropertySubmissionDocuments: React.FC<{
  ownerUid: string;
  propertyId: string;
  onReviewChange: (propertyId: string, reviewed: boolean) => void;
}> = ({ propertyId, onReviewChange }) => (
  <div className="min-w-[190px] space-y-2">
    <p className="font-bold text-slate-800 dark:text-slate-100">Private property documents</p>
    <PrivateDriveEvidence collection="properties" applicationId={propertyId} />
    <label className="flex items-start gap-2 text-[10px] font-semibold text-slate-700 dark:text-slate-200">
      <input type="checkbox" className="mt-0.5 min-h-4 min-w-4"
        onChange={event => onReviewChange(propertyId, event.target.checked)} />
      I have checked the property documents above.
    </label>
  </div>
);
