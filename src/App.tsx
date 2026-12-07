import React, { lazy, Suspense, useState, useEffect } from 'react';
import { UserRole, Property, RoomType } from './types';
import { store } from './services/store';
import { auth } from './lib/firebase';
import { browserPopupRedirectResolver, getRedirectResult, onAuthStateChanged } from 'firebase/auth';
import { AlertTriangle, Sparkles } from 'lucide-react';
import { INDIA_CITIES } from './data/indiaLocations';

// Recover once from stale or temporarily unavailable Vite chunks (common after a deploy).
// A short session guard prevents an infinite reload loop if the chunk is genuinely missing.
const lazyWithChunkRecovery = <T extends React.ComponentType<any>>(
  importer: () => Promise<{ default: T }>
) => lazy(async () => {
  try {
    return await importer();
  } catch (error) {
    try {
      const key = 'thikana_lazy_chunk_retry_at';
      const lastRetry = Number(sessionStorage.getItem(key) || 0);
      if (!lastRetry || Date.now() - lastRetry > 60000) {
        sessionStorage.setItem(key, String(Date.now()));
        const retryUrl = new URL(window.location.href);
        retryUrl.searchParams.set('__thikana_chunk_retry', String(Date.now()));
        window.location.replace(retryUrl.toString());
      }
    } catch {
      // If browser storage is unavailable, preserve the original error for the error boundary.
    }
    throw error;
  }
});

// Components
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
// Load secondary views and dialogs only when a user needs them.
const WhatsAppEnquiryModal = lazyWithChunkRecovery(() => import('./components/WhatsAppEnquiryModal').then((m) => ({ default: m.WhatsAppEnquiryModal })));
const PropertyGalleryModal = lazyWithChunkRecovery(() => import('./components/PropertyGalleryModal').then((m) => ({ default: m.PropertyGalleryModal })));
const AIAssistantModal = lazyWithChunkRecovery(() => import('./components/AIAssistantModal').then((m) => ({ default: m.AIAssistantModal })));
const AuthModal = lazyWithChunkRecovery(() => import('./components/AuthModal').then((m) => ({ default: m.AuthModal })));

// Dashboard and detail views are split into separate network chunks.
import { CustomerHomeView } from './views/CustomerHomeView';
const PropertyDetailView = lazyWithChunkRecovery(() => import('./views/PropertyDetailView').then((m) => ({ default: m.PropertyDetailView })));
const OwnerDashboardView = lazyWithChunkRecovery(() => import('./views/OwnerDashboardView').then((m) => ({ default: m.OwnerDashboardView })));
const AdminDashboardView = lazyWithChunkRecovery(() => import('./views/AdminDashboardView').then((m) => ({ default: m.AdminDashboardView })));

export function App() {
  const [currentRole, setCurrentRole] = useState<UserRole>('customer');
  const [currentView, setCurrentView] = useState<'home' | 'property-detail'>('home');
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [selectedCity, setSelectedCity] = useState<string>('All Locations');
  const [authDiagnostic, setAuthDiagnostic] = useState<string>('');
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);

  // A QR/referral URL is a public customer landing page, even when the
  // scanner's browser already has an owner/admin Firebase session.
  const isQrLandingRef = React.useRef<boolean>(Boolean(
    new URLSearchParams(window.location.search).get('p') ||
    new URLSearchParams(window.location.search).get('propertyId') ||
    new URLSearchParams(window.location.search).get('property')
  ));

  // Restore the authenticated user's app role after refresh or reopening the website.
  // Android uses a full-page OAuth redirect, so consume its result explicitly and
  // report a useful diagnostic if the expected redirect returns without a user.
  useEffect(() => {
    if (!auth) return;
    let active = true;
    const processedUids = new Set<string>();

    const restoreProfile = async (firebaseUser: NonNullable<typeof auth.currentUser>) => {
      if (!active || isQrLandingRef.current || processedUids.has(firebaseUser.uid)) return;
      processedUids.add(firebaseUser.uid);
      try {
        let desiredRole: UserRole = 'owner';
        try {
          const pendingRole = sessionStorage.getItem('mythikana_google_desired_role');
          if (pendingRole === 'owner' || pendingRole === 'customer') desiredRole = pendingRole;
          sessionStorage.removeItem('mythikana_google_desired_role');
        } catch {
          // Existing accounts still restore their saved Firestore role.
        }

        // Recover automatically from short Firebase/Firestore network interruptions.
        // Profile creation is idempotent for this UID, and the store also deduplicates
        // concurrent requests, so a bounded retry cannot create duplicate accounts.
        const transientCodes = new Set([
          'unavailable',
          'deadline-exceeded',
          'network-request-failed',
          'internal',
          'unknown',
          'aborted',
        ]);
        let profile: Awaited<ReturnType<typeof store.loginOrRegisterWithGoogle>> | null = null;
        let lastError: any = null;
        for (let attempt = 0; attempt < 3; attempt += 1) {
          if (!active) return;
          try {
            profile = await store.loginOrRegisterWithGoogle({
              email: firebaseUser.email || '',
              displayName: firebaseUser.displayName || undefined,
              photoURL: firebaseUser.photoURL || undefined,
              uid: firebaseUser.uid,
              desiredRole,
            });
            lastError = null;
            break;
          } catch (error: any) {
            lastError = error;
            const rawCode = String(error?.code || '');
            const code = rawCode.startsWith('firestore/') ? rawCode.slice(10) : rawCode.startsWith('auth/') ? rawCode.slice(5) : rawCode;
            if (!transientCodes.has(code) || attempt === 2) break;
            // Exponential backoff: 0.8s, then 1.6s. Do not keep retrying indefinitely.
            await new Promise(resolve => window.setTimeout(resolve, 800 * (2 ** attempt)));
          }
        }
        if (lastError || !profile) throw lastError || new Error('Could not restore your signed-in profile.');
        if (!active) return;
        setCurrentRole(profile.role === 'admin' ? 'owner' : profile.role);
        setCurrentView('home');
        setIsAuthOpen(false);
        setAuthDiagnostic('');
      } catch (error: any) {
        processedUids.delete(firebaseUser.uid);
        if (!active) return;
        const detail = `${error?.code || 'auth/profile-restore-error'}: ${error?.message || 'Could not restore your signed-in profile.'}`;
        setAuthDiagnostic(detail);
        setIsAuthOpen(false);
      }
    };

    // Register the auth-state listener immediately; Firebase can emit the user
    // before or after getRedirectResult resolves.
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (!active) return;
      if (isQrLandingRef.current) {
        setCurrentRole('customer');
        return;
      }
      if (firebaseUser) {
        void restoreProfile(firebaseUser);
      } else {
        setCurrentRole('customer');
      }
    });

    void getRedirectResult(auth, browserPopupRedirectResolver)
      .then((redirectResult) => {
        if (!active || isQrLandingRef.current) return;
        const redirectUser = redirectResult?.user || auth.currentUser;
        if (redirectUser) {
          void restoreProfile(redirectUser);
          return;
        }

        // A missing redirect result is normal on ordinary page visits. It is
        // an actionable failure only when this tab was marked as awaiting Google.
        let wasAwaitingGoogleRedirect = false;
        try {
          wasAwaitingGoogleRedirect = sessionStorage.getItem('mythikana_google_desired_role') !== null;
          if (wasAwaitingGoogleRedirect) sessionStorage.removeItem('mythikana_google_desired_role');
        } catch {
          // Storage may be unavailable; avoid showing a false error.
        }
        if (wasAwaitingGoogleRedirect) {
          setAuthDiagnostic('auth/redirect-no-user: Google returned to MyThikana, but Firebase did not provide a signed-in account. Please try Google Sign-In again. If it repeats, share this exact message with support.');
          setIsAuthOpen(false);
        }
      })
      .catch((error: any) => {
        if (!active) return;
        try {
          sessionStorage.removeItem('mythikana_google_desired_role');
        } catch {
          // Ignore unavailable session storage.
        }
        const detail = `${error?.code || 'auth/redirect-result-error'}: ${error?.message || 'Google redirect could not be completed.'}`;
        setAuthDiagnostic(detail);
        setIsAuthOpen(false);
      });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Resolve direct city URLs (for example /guwahati) into the existing city filter.
  useEffect(() => {
    const slug = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
    const params = new URLSearchParams(window.location.search);
    const requestedCity = params.get('city');
    const cityNames = INDIA_CITIES;
    const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const matchedCity = cityNames.find((city) => normalize(city) === slug);
    const queryCity = cityNames.find((city) => normalize(city) === normalize(requestedCity || ''));
    if (matchedCity) setSelectedCity(matchedCity);
    else if (queryCity) setSelectedCity(queryCity);
  }, []);

  // Keep page metadata and canonical URL aligned with directly opened city routes.
  useEffect(() => {
    const isCityRoute = window.location.pathname.replace(/\/+$/, '') !== '';
    const city = isCityRoute && selectedCity !== 'All Locations' ? selectedCity : '';
    const title = city
      ? `${city} Hotels, Homestays, Hostels, PGs & Monthly Rooms | YourThikana`
      : 'YourThikana | Hotels, Homestays, Hostels, PG & Monthly Rooms Across India';
    const pageDescription = city
      ? `Find hotels, homestays, hostels, PG accommodation, monthly rental rooms and cottages in ${city}. Explore available stays and contact hosts directly on WhatsApp with YourThikana.`
      : 'Discover hotels, homestays, hostels, PG accommodation, monthly rental rooms and cottages across India. Contact property hosts directly on WhatsApp with YourThikana.';

    document.title = title;

    const setMeta = (selector: string, attribute: 'name' | 'property', key: string, content: string) => {
      let element = document.querySelector(selector) as HTMLMetaElement | null;
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
      }
      element.content = content;
    };

    setMeta('meta[name="description"]', 'name', 'description', pageDescription);
    setMeta('meta[property="og:title"]', 'property', 'og:title', title);
    setMeta('meta[property="og:description"]', 'property', 'og:description', pageDescription);

    // City landing routes must not advertise the homepage as their canonical URL.
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    const canonicalUrl = `${window.location.origin}${path}`;
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
    setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
  }, [selectedCity]);

  // Modals
  const [isAIOpen, setIsAIOpen] = useState<boolean>(false);
  const [isWhatsAppOpen, setIsWhatsAppOpen] = useState<boolean>(false);
  const [isGalleryOpen, setIsGalleryOpen] = useState<boolean>(false);
  const [selectedRoomForWhatsApp, setSelectedRoomForWhatsApp] = useState<RoomType | undefined>(undefined);

  // Keep in-app screens in browser history so Android/browser Back returns
  // to the previous YourThikana screen instead of leaving the app immediately.
  const skipHistoryPushRef = React.useRef(false);
  const lastHistoryKeyRef = React.useRef('');
  useEffect(() => {
    const makeSnapshot = () => ({
      __yourThikana: true,
      role: currentRole,
      view: currentView,
      propertyId: selectedProperty?.id ?? null,
      authOpen: isAuthOpen,
      aiOpen: isAIOpen,
      whatsappOpen: isWhatsAppOpen,
      galleryOpen: isGalleryOpen,
    });

    const snapshot = makeSnapshot();
    const key = JSON.stringify(snapshot);

    if (!window.history.state?.__yourThikana) {
      window.history.replaceState(snapshot, '', window.location.href);
      lastHistoryKeyRef.current = key;
    } else if (skipHistoryPushRef.current) {
      window.history.replaceState(snapshot, '', window.location.href);
      lastHistoryKeyRef.current = key;
      skipHistoryPushRef.current = false;
    } else if (lastHistoryKeyRef.current !== key) {
      window.history.pushState(snapshot, '', window.location.href);
      lastHistoryKeyRef.current = key;
    }
  }, [currentRole, currentView, selectedProperty, isAuthOpen, isAIOpen, isWhatsAppOpen, isGalleryOpen]);

  useEffect(() => {
    const restorePreviousScreen = (event: PopStateEvent) => {
      const snapshot = event.state;
      if (!snapshot?.__yourThikana) {
        // The user has reached the original entry point; let the browser exit normally.
        return;
      }

      skipHistoryPushRef.current = true;
      setCurrentRole(snapshot.role === 'owner' || snapshot.role === 'admin' ? snapshot.role : 'customer');
      setCurrentView(snapshot.view === 'property-detail' ? 'property-detail' : 'home');
      const property = snapshot.propertyId ? store.getPropertyById(snapshot.propertyId) : null;
      setSelectedProperty(property || null);
      if (snapshot.view === 'property-detail' && !property) setCurrentView('home');
      setIsAuthOpen(Boolean(snapshot.authOpen));
      setIsAIOpen(Boolean(snapshot.aiOpen));
      setIsWhatsAppOpen(Boolean(snapshot.whatsappOpen));
      setIsGalleryOpen(Boolean(snapshot.galleryOpen));
    };

    window.addEventListener('popstate', restorePreviousScreen);
    return () => window.removeEventListener('popstate', restorePreviousScreen);
  }, []);

  // App Frame Toggle
  const [isMobileFrame, setIsMobileFrame] = useState<boolean>(store.getMobileFrame());
  const [isDark, setIsDark] = useState<boolean>(store.getTheme());
  const [isNoticeDismissed, setIsNoticeDismissed] = useState<boolean>(false);

  useEffect(() => {
    return store.subscribe(() => {
      setIsMobileFrame(store.getMobileFrame());
      setIsDark(store.getTheme());
    });
  }, []);

  const hasTrackedVisitRef = React.useRef<boolean>(false);

  // Handle QR scan / referral link parameters on URL load
  useEffect(() => {
    const handleUrlTracking = () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const propertyId = params.get('p') || params.get('propertyId') || params.get('property');
        const refId = params.get('ref') || params.get('refId');

        if (propertyId) {
          // Never expose the owner dashboard from a public property QR code.
          setCurrentRole('customer');
          const found = store.getPropertyById(propertyId);
          if (found) {
            setSelectedProperty(found);
            setCurrentView('property-detail');
          }

          if (refId) {
            sessionStorage.setItem('thikana_current_refId', refId);

            if (!hasTrackedVisitRef.current) {
              hasTrackedVisitRef.current = true;
              store.trackVisit(propertyId, refId, 'qr_referral');
            }
          }
        }
      } catch (e) {
        console.warn('URL search parse error:', e);
      }
    };

    handleUrlTracking();

    // Subscribe to store updates in case properties are loaded asynchronously from Firestore
    const unsubscribe = store.subscribe(() => {
      handleUrlTracking();
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Update HTML class for dark theme
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  const [autoOpenAddProperty, setAutoOpenAddProperty] = useState<boolean>(false);
  const [pendingAddProperty, setPendingAddProperty] = useState<boolean>(false);

  const handleOpenAddProperty = async () => {
    const firebaseUser = auth?.currentUser;
    let user = store.getCurrentUser();

    // Restore the Firestore profile for an existing Firebase session instead of
    // showing a second login prompt while the auth listener is still catching up.
    if (firebaseUser && (!user || user.id !== firebaseUser.uid)) {
      try {
        user = await store.loadFirebaseUserProfile(firebaseUser.uid);
      } catch (error: any) {
        store.firestoreError = error?.message || 'Could not load your account profile.';
      }
    }

    if (!firebaseUser) {
      setPendingAddProperty(true);
      setIsAuthOpen(true);
      return;
    }

    if (!user) {
      store.firestoreError = 'You are signed in, but your YourThikana profile could not be loaded. Please refresh once or contact support; do not create another account.';
      return;
    }

    if (user.role !== 'owner' && user.role !== 'admin') {
      store.firestoreError = 'This account is not registered as a host account. Please contact support.';
      return;
    }

    setCurrentRole('owner');
    setCurrentView('home');
    setAutoOpenAddProperty(true);
  };

  const handleSelectProperty = (prop: Property) => {
    setSelectedProperty(prop);
    setCurrentView('property-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenWhatsApp = (prop: Property, room?: RoomType) => {
    setSelectedProperty(prop);
    setSelectedRoomForWhatsApp(room);
    setIsWhatsAppOpen(true);
  };

  const handleOpenGallery = (prop: Property) => {
    setSelectedProperty(prop);
    setIsGalleryOpen(true);
  };

  return (
    <div className={`min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans transition-colors ${
      isMobileFrame ? 'p-0 sm:p-6 bg-slate-950' : ''
    }`}>
      
      {/* Mobile Frame Container Wrapper (if Mobile Frame toggled) */}
      <div className={isMobileFrame ? 'w-full min-h-screen bg-white dark:bg-slate-900 overflow-x-hidden relative flex flex-col' : 'flex flex-col min-h-screen'}>
        
        {/* Navigation Bar */}
        <Navbar
          currentRole={currentRole}
          onRoleChange={(role) => {
            if (role === 'admin') {
              const owner = auth?.currentUser;
              if (!owner || owner.email !== 'anupamsarma997@gmail.com' || !owner.emailVerified) {
                store.firestoreError = 'Admin Panel sirf verified owner Google account se accessible hai.';
                setCurrentRole('customer');
                setCurrentView('home');
                return;
              }
            }
            setCurrentRole(role);
            setCurrentView('home');
          }}
          onOpenAuth={() => setIsAuthOpen(true)}
          onOpenAI={() => setIsAIOpen(true)}
          onOpenAddProperty={handleOpenAddProperty}
          onSelectCity={setSelectedCity}
          selectedCity={selectedCity}
        />

        {authDiagnostic && (
          <div className="bg-red-50 dark:bg-red-950/80 border-b border-red-200 dark:border-red-800 text-red-900 dark:text-red-100 px-4 py-3 text-xs sm:text-sm font-medium flex items-start justify-between gap-3" role="alert">
            <div className="min-w-0"><strong>Google Sign-In diagnostic:</strong> <span className="break-words">{authDiagnostic}</span></div>
            <button onClick={() => setAuthDiagnostic('')} className="underline shrink-0">Dismiss</button>
          </div>
        )}

        {/* Firestore Configuration Error Banner (Dismissable) */}
        {!isNoticeDismissed && store.firestoreError && (
          <div className="bg-amber-50 dark:bg-amber-950/80 border-b border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-100 px-4 py-3 text-xs sm:text-sm font-medium flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                <strong>System Notice:</strong> {store.firestoreError}
              </span>
            </div>
            <button
              onClick={() => {
                setIsNoticeDismissed(true);
                store.firestoreError = null;
              }}
              className="text-xs underline text-amber-700 dark:text-amber-300 hover:text-amber-900 shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Main Content Area */}
        <main id="stays" className="flex-1">
          <Suspense fallback={<div className="min-h-40 flex items-center justify-center text-sm text-slate-600 dark:text-slate-300" role="status">Loading YourThikana…</div>}>
          {currentRole === 'customer' && (
            currentView === 'home' || !selectedProperty ? (
              <CustomerHomeView
                onSelectProperty={handleSelectProperty}
                onOpenWhatsApp={handleOpenWhatsApp}
                onSelectCity={setSelectedCity}
                selectedCity={selectedCity}
              />
            ) : (
              <PropertyDetailView
                property={selectedProperty}
                onBack={() => setCurrentView('home')}
                onOpenWhatsApp={handleOpenWhatsApp}
                onOpenGallery={handleOpenGallery}
              />
            )
          )}

          {currentRole === 'owner' && (
            <OwnerDashboardView
              onSelectProperty={handleSelectProperty}
              autoOpenAddProperty={autoOpenAddProperty}
              onAddPropertyHandled={() => setAutoOpenAddProperty(false)}
            />
          )}

          {currentRole === 'admin' && (
            <AdminDashboardView />
          )}
          </Suspense>
        </main>

        {/* Footer */}
        <Footer
          onRoleChange={(role) => {
            if (role === 'admin') {
              const owner = auth?.currentUser;
              if (!owner || owner.email !== 'anupamsarma997@gmail.com' || !owner.emailVerified) {
                store.firestoreError = 'Admin Panel sirf verified owner Google account se accessible hai.';
                setCurrentRole('customer');
                setCurrentView('home');
                return;
              }
            }
            setCurrentRole(role);
            setCurrentView('home');
          }}
          onOpenAddProperty={handleOpenAddProperty}
        />

      </div>

      {/* Floating AI Mitra Trigger Button (Mobile-First Accessible) */}
      <button
        onClick={() => setIsAIOpen(true)}
        className="fixed bottom-5 right-5 z-40 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-extrabold text-xs sm:text-sm py-2.5 px-4 rounded-full shadow-xl shadow-emerald-600/30 flex items-center gap-2 border border-emerald-400/40 hover:scale-105 active:scale-95 transition-all cursor-pointer group"
        title="Ask THIKANA AI Mitra"
      >
        <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center animate-pulse">
          <Sparkles className="w-3.5 h-3.5" />
        </div>
        <span>AI Mitra</span>
        <span className="hidden sm:inline bg-emerald-700/60 text-[10px] px-1.5 py-0.5 rounded-full uppercase tracking-wider font-bold">
          0% fee
        </span>
      </button>

      {/* Dialog chunks are downloaded only after the corresponding action. */}
      <Suspense fallback={null}>
        {isWhatsAppOpen && (
          <WhatsAppEnquiryModal
            property={selectedProperty}
            initialRoom={selectedRoomForWhatsApp}
            isOpen={true}
            onClose={() => setIsWhatsAppOpen(false)}
          />
        )}
        {isGalleryOpen && (
          <PropertyGalleryModal
            property={selectedProperty}
            isOpen={true}
            onClose={() => setIsGalleryOpen(false)}
          />
        )}
        {isAIOpen && (
          <AIAssistantModal
            isOpen={true}
            onClose={() => setIsAIOpen(false)}
            onSelectProperty={handleSelectProperty}
            onOpenWhatsApp={handleOpenWhatsApp}
          />
        )}
        {isAuthOpen && (
          <AuthModal
            isOpen={true}
            onClose={() => {
              setIsAuthOpen(false);
              setPendingAddProperty(false);
            }}
            onSuccessRole={(role) => {
              setIsAuthOpen(false);
              setCurrentRole(role === 'admin' ? 'owner' : role);
              setCurrentView('home');
              if (pendingAddProperty) {
                setPendingAddProperty(false);
                setAutoOpenAddProperty(true);
              }
            }}
          />
        )}
      </Suspense>

    </div>
  );
}

export default App;
