import { getFirebaseStorage } from '../lib/firebase';
import { supabase } from '../lib/supabase';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];

export interface UploadProgressCallback {
  (progressPercent: number): void;
}

/**
 * Helper to compress and resize an image file into an optimized Data URL.
 * Keeps maximum dimension at 1200px and JPEG quality at 0.82 for super fast loading.
 */
function compressImageToDataUrl(file: File, maxDimension = 1200, quality = 0.82): Promise<string> {
  return new Promise((resolve) => {
    // 1.5s timeout guarantee so it never hangs
    const timeout = setTimeout(() => {
      const reader = new FileReader();
      reader.onloadend = () => resolve((reader.result as string) || '');
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    }, 1500);

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        clearTimeout(timeout);
        try {
          let width = img.width;
          let height = img.height;

          if (width > maxDimension || height > maxDimension) {
            if (width > height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
            resolve(compressedDataUrl);
            return;
          }
        } catch (e) {
          console.warn('Canvas compression failed, falling back to raw data URL:', e);
        }
        resolve((event.target?.result as string) || '');
      };
      img.onerror = () => {
        clearTimeout(timeout);
        resolve((event.target?.result as string) || '');
      };
      img.src = event.target?.result as string;
    };
    reader.onerror = () => {
      clearTimeout(timeout);
      const r = new FileReader();
      r.onloadend = () => resolve((r.result as string) || '');
      r.onerror = () => resolve('');
      r.readAsDataURL(file);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads a property image to Supabase Storage or returns an optimized Data URL.
 */
export async function uploadPropertyPhoto(
  file: File,
  ownerUid: string,
  propertyId: string,
  onProgress?: UploadProgressCallback
): Promise<string> {
  if (!file) {
    throw new Error('No file selected for upload.');
  }

  // Validate File Type
  if (!ALLOWED_MIME_TYPES.includes(file.type) && !file.type.startsWith('image/')) {
    throw new Error(`Invalid file format (${file.type || 'unknown'}). Please upload a JPEG, PNG, WEBP, AVIF, or GIF image.`);
  }

  // Validate File Size
  if (file.size > MAX_FILE_SIZE) {
    const sizeInMB = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(`File "${file.name}" (${sizeInMB} MB) exceeds the maximum allowed size of 10 MB.`);
  }

  if (onProgress) onProgress(20);

  // 1. Primary: Load Firebase Storage only when a photo is actually uploaded.
  const storage = await getFirebaseStorage();
  if (storage) {
    const { ref, uploadBytesResumable, getDownloadURL } = await import('firebase/storage');
    try {
      if (onProgress) onProgress(35);
      const cleanFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
      const uniqueName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}_${cleanFileName}`;
      const storagePath = `properties/${ownerUid}/${propertyId}/${uniqueName}`;
      const storageRef = ref(storage, storagePath);

      const firebaseUploadPromise = new Promise<string>((resolve) => {
        const uploadTask = uploadBytesResumable(storageRef, file, {
          contentType: file.type || 'image/jpeg',
          // Unique timestamp + random filenames make long-lived immutable caching safe.
          cacheControl: 'public, max-age=31536000, immutable',
          customMetadata: { ownerUid, propertyId, originalName: file.name }
        });

        uploadTask.on(
          'state_changed',
          (snapshot) => {
            if (onProgress && snapshot.totalBytes > 0) {
              const progress = Math.min(80, Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
              onProgress(progress);
            }
          },
          (error) => {
            console.warn('Firebase Storage upload error:', error);
            resolve('');
          },
          async () => {
            try {
              const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
              resolve(downloadUrl);
            } catch {
              resolve('');
            }
          }
        );
      });

      const timeoutPromise = new Promise<string>((resolve) => {
        setTimeout(() => resolve(''), 3000);
      });

      const fbResult = await Promise.race([firebaseUploadPromise, timeoutPromise]);
      if (fbResult) {
        if (onProgress) onProgress(100);
        return fbResult;
      }
      console.warn('Firebase Storage attempt timed out or failed; falling back to Supabase Storage...');
    } catch (fbErr) {
      console.warn('Firebase Storage upload note:', fbErr);
    }
  }

  // 2. Secondary Fallback: Try Supabase Storage
  if (supabase) {
    try {
      if (onProgress) onProgress(60);
      const cleanFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
      const uniqueName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}_${cleanFileName}`;
      const filePath = `properties/${ownerUid}/${propertyId}/${uniqueName}`;

      const { data, error } = await supabase.storage
        .from('properties')
        .upload(filePath, file, { cacheControl: '31536000', upsert: true });

      if (!error && data) {
        const { data: publicUrlData } = supabase.storage.from('properties').getPublicUrl(filePath);
        if (publicUrlData?.publicUrl) {
          if (onProgress) onProgress(100);
          return publicUrlData.publicUrl;
        }
      } else if (error) {
        console.warn('Supabase storage upload error:', error.message);
      }
    } catch (sErr) {
      console.warn('Supabase Storage upload note:', sErr);
    }
  }

  // 3. Final Fallback: Optimized Data URL
  if (onProgress) onProgress(80);
  const compressedDataUrl = await compressImageToDataUrl(file);
  if (onProgress) onProgress(100);
  return compressedDataUrl;
}

/**
 * Deletes a property photo given its URL.
 */
export async function deletePropertyPhoto(downloadUrl: string): Promise<void> {
  if (!downloadUrl) return;

  if (downloadUrl.includes('firebasestorage.googleapis.com') || downloadUrl.includes('firebasestorage')) {
    try {
      const [storage, firebaseStorage] = await Promise.all([getFirebaseStorage(), import('firebase/storage')]);
      if (!storage) return;
      const photoRef = firebaseStorage.ref(storage, downloadUrl);
      await firebaseStorage.deleteObject(photoRef);
    } catch (err: any) {
      console.warn(`Could not delete Firebase storage object:`, err?.message || err);
    }
  }

  if (supabase && downloadUrl.includes('supabase.co')) {
    try {
      const parts = downloadUrl.split('/properties/');
      if (parts[1]) {
        await supabase.storage.from('properties').remove([`properties/${parts[1]}`]);
      }
    } catch (err: any) {
      console.warn(`Could not delete Supabase storage object:`, err?.message || err);
    }
  }
}


