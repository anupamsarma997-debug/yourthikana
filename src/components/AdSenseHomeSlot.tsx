import React, { useEffect, useRef } from 'react';

// Google AdSense is deliberately disabled until the publisher client and slot IDs
// are supplied in Vercel environment variables after AdSense site approval.
declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

let adsenseScriptPromise: Promise<void> | null = null;

function loadAdsenseScript(client: string): Promise<void> {
  if (adsenseScriptPromise) return adsenseScriptPromise;

  adsenseScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-yourthikana-adsense="true"]');
    if (existing) {
      if (existing.dataset.loaded === 'true') {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('AdSense script failed to load')), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.dataset.yourthikanaAdsense = 'true';
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
    script.onload = () => {
      script.dataset.loaded = 'true';
      resolve();
    };
    script.onerror = () => {
      adsenseScriptPromise = null;
      reject(new Error('AdSense script failed to load'));
    };
    document.head.appendChild(script);
  });

  return adsenseScriptPromise;
}

export const AdSenseHomeSlot: React.FC = () => {
  const adRef = useRef<HTMLElement | null>(null);
  const client = (import.meta.env.VITE_ADSENSE_CLIENT || '').trim();
  const slot = (import.meta.env.VITE_ADSENSE_SLOT_HOME || '').trim();

  useEffect(() => {
    if (!client || !slot || !adRef.current) return;
    let cancelled = false;

    loadAdsenseScript(client)
      .then(() => {
        const element = adRef.current;
        if (cancelled || !element || element.dataset.adsbygoogleStatus) return;
        try {
          (window.adsbygoogle = window.adsbygoogle || []).push({});
        } catch (error) {
          // A failed ad request must never affect the customer search experience.
          console.warn('YourThikana AdSense slot could not be initialized:', error);
        }
      })
      .catch((error) => {
        // Keep the marketplace usable if Google's ad script is blocked or unavailable.
        console.warn('YourThikana AdSense is unavailable:', error);
      });

    return () => {
      cancelled = true;
    };
  }, [client, slot]);

  // No publisher ID or ad-unit ID means no ad markup and no Google network request.
  if (!client || !slot) return null;

  return (
    <section
      aria-label="Advertisement"
      className="mx-auto my-10 w-full max-w-5xl px-2 sm:px-4"
    >
      <p className="mb-3 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        Advertisement
      </p>
      <div className="mx-auto min-h-[100px] w-full overflow-hidden rounded-xl bg-slate-50 dark:bg-slate-900/30">
        <ins
          ref={adRef}
          className="adsbygoogle"
          style={{ display: 'block', minHeight: '100px' }}
          data-ad-client={client}
          data-ad-slot={slot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </section>
  );
};
