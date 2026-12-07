import { auth } from './firebase';

export type PrivateDocumentCategory = 'property_document' | 'payment_screenshot';
export type PrivateApplicationCollection = 'properties' | 'verificationApplications' | 'searchBoostApplications' | 'subscriptionApplications';

export type PrivateDriveFile = {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  createdTime?: string;
  category?: PrivateDocumentCategory;
};

async function authenticatedFetch(url: string, init: RequestInit = {}) {
  const user = auth?.currentUser;
  if (!user) throw new Error('Please sign in again.');
  const token = await user.getIdToken();
  const response = await fetch(url, {
    ...init,
    headers: { ...(init.headers || {}), Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload?.error || 'Private document request failed.');
  return payload;
}

export async function uploadPrivateDocument(
  file: File,
  collection: PrivateApplicationCollection,
  applicationId: string,
  category: PrivateDocumentCategory,
): Promise<PrivateDriveFile> {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  if (!allowed.includes(file.type) || file.size <= 0 || file.size > 4 * 1024 * 1024) {
    throw new Error('Choose JPG, PNG, WEBP or PDF. Maximum file size is 4 MB.');
  }
  if (category === 'payment_screenshot' && file.type === 'application/pdf') {
    throw new Error('Payment screenshot must be JPG, PNG or WEBP.');
  }
  return authenticatedFetch('/api/private-documents/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/octet-stream',
      'X-Application-Collection': collection,
      'X-Application-Id': applicationId,
      'X-Document-Category': category,
      'X-File-Name': encodeURIComponent(file.name),
      'X-File-Mime': file.type,
    },
    body: file,
  });
}

export async function listPrivateDocuments(
  collection: PrivateApplicationCollection,
  applicationId: string,
): Promise<PrivateDriveFile[]> {
  const payload = await authenticatedFetch(
    `/api/private-documents?collection=${encodeURIComponent(collection)}&applicationId=${encodeURIComponent(applicationId)}`,
  );
  return Array.isArray(payload.files) ? payload.files : [];
}

export async function fetchPrivateDocumentBlob(fileId: string): Promise<Blob> {
  const user = auth?.currentUser;
  if (!user) throw new Error('Please sign in again.');
  const token = await user.getIdToken();
  const response = await fetch(`/api/private-documents/${encodeURIComponent(fileId)}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload?.error || 'Could not open private document.');
  }
  return response.blob();
}

export async function openPrivateDocument(fileId: string): Promise<void> {
  const user = auth?.currentUser;
  if (!user) throw new Error('Please sign in again.');
  const token = await user.getIdToken();
  const response = await fetch(`/api/private-documents/${encodeURIComponent(fileId)}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload?.error || 'Could not open private document.');
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const opened = window.open(url, '_blank', 'noopener,noreferrer');
  if (!opened) {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'YourThikana-private-document';
    anchor.click();
  }
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
