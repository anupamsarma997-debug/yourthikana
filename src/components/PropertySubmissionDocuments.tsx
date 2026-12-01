import React from 'react';

export const PropertySubmissionDocuments: React.FC<{
  ownerUid: string;
  propertyId: string;
  onReviewChange: (propertyId: string, reviewed: boolean) => void;
}> = ({ propertyId, onReviewChange }) => (
  <div className="min-w-[190px] space-y-2">
    <p className="font-bold text-slate-800 dark:text-slate-100">WhatsApp proof review</p>
    <p className="text-[10px] leading-4 text-slate-500 dark:text-slate-400">
      Match the owner's WhatsApp documents using this Property ID:
    </p>
    <p className="break-all rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 font-mono text-[10px] font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
      {propertyId}
    </p>
    <label className="flex items-start gap-2 text-[10px] font-semibold text-slate-700 dark:text-slate-200">
      <input type="checkbox" className="mt-0.5 min-h-4 min-w-4"
        onChange={event => onReviewChange(propertyId, event.target.checked)} />
      I have checked the matching property documents in WhatsApp.
    </label>
  </div>
);
