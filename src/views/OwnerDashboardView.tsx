import React, { useState } from 'react';
import { Property, RoomType, User, PropertyType } from '../types';
import { store } from '../services/store';
import { auth } from '../lib/firebase';
import { isSearchBoostActive } from '../utils/propertyBadges';
import { uploadPropertyPhoto } from '../services/uploadPropertyImage';
import { BlueTickOwnerPanel } from '../components/BlueTickOwnerPanel';
import { SearchBoostOwnerPanel } from '../components/SearchBoostOwnerPanel';
import { MonthlySubscriptionOwnerPanel } from '../components/MonthlySubscriptionOwnerPanel';
import { AuthModal } from '../components/AuthModal';
import { QRPerformanceCard } from '../components/QRPerformanceCard';
import { 
  Building2, 
  PlusCircle, 
  Edit3, 
  Trash2, 
  BadgeCheck, 
  Sparkles, 
  Clock, 
  MessageCircle, 
  Calendar, 
  DollarSign, 
  Image as ImageIcon, 
  Video, 
  MapPin, 
  BedDouble, 
  AlertTriangle, 
  AlertCircle,
  CheckCircle2, 
  Wand2, 
  ChevronRight,
  UserCheck,
  Zap,
  Loader2,
  X,
  Lock,
  QrCode,
  Plus,
  Tv,
  Wifi,
  Wind,
  Upload
} from 'lucide-react';

interface OwnerDashboardViewProps {
  onOpenAddPropertyModal?: () => void;
  onSelectProperty?: (property: Property) => void;
  autoOpenAddProperty?: boolean;
  onAddPropertyHandled?: () => void;
}

const PRESET_AMENITIES = [
  { name: 'AC', icon: '❄️' },
  { name: 'Geyser (Hot Water)', icon: '🚿' },
  { name: 'Free WiFi', icon: '📶' },
  { name: 'TV', icon: '📺' },
  { name: 'Electric Kettle', icon: '⚡' },
  { name: 'Room Heater', icon: '🔥' },
  { name: 'Power Backup', icon: '🔌' },
  { name: 'Free Parking', icon: '🚗' },
  { name: 'Attached Bathroom', icon: '🚪' },
  { name: 'Balcony View', icon: '🌄' },
  { name: 'Home Cooked Meals', icon: '🍳' },
  { name: 'Tea / Coffee Maker', icon: '☕' },
  { name: 'Clean Linen & Towels', icon: '🛏️' },
];

interface AmenitiesPickerProps {
  value: string;
  onChange: (val: string) => void;
  title?: string;
  subtitle?: string;
}

const AmenitiesPicker: React.FC<AmenitiesPickerProps> = ({
  value,
  onChange,
  title = "Property & Room Amenities",
  subtitle = "Click quick buttons or type custom amenity and click '+ Add'"
}) => {
  const [customInput, setCustomInput] = useState('');

  const currentList = value
    ? value.split(',').map((s) => s.trim()).filter(Boolean)
    : [];

  const handleToggleOrAdd = (amenity: string) => {
    const trimmed = amenity.trim();
    if (!trimmed) return;
    const existsIndex = currentList.findIndex(
      (item) => item.toLowerCase() === trimmed.toLowerCase()
    );
    if (existsIndex >= 0) {
      const nextList = currentList.filter((_, idx) => idx !== existsIndex);
      onChange(nextList.join(', '));
    } else {
      onChange([...currentList, trimmed].join(', '));
    }
  };

  const handleRemove = (amenity: string) => {
    const nextList = currentList.filter(
      (item) => item.toLowerCase() !== amenity.toLowerCase()
    );
    onChange(nextList.join(', '));
  };

  const handleAddCustom = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!customInput.trim()) return;
    handleToggleOrAdd(customInput.trim());
    setCustomInput('');
  };

  return (
    <div className="bg-slate-50 dark:bg-slate-800/80 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700/80 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <div>
          <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <span>{title}</span>
            <span className="text-[10px] font-extrabold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full">
              {currentList.length} Selected
            </span>
          </label>
          {subtitle && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
        {currentList.length > 0 && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-[11px] text-rose-600 dark:text-rose-400 font-bold hover:underline cursor-pointer"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Selected Amenities Badges */}
      {currentList.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 p-2.5 bg-white dark:bg-slate-900/90 rounded-xl border border-emerald-200 dark:border-emerald-800/60 min-h-[42px] items-center">
          {currentList.map((item, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/80 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 text-xs font-semibold px-2.5 py-1 rounded-lg shadow-sm"
            >
              <span>{item}</span>
              <button
                type="button"
                onClick={() => handleRemove(item)}
                className="text-emerald-700 dark:text-emerald-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer p-0.5 rounded-full"
                title={`Remove ${item}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <div className="text-[11px] text-slate-500 dark:text-slate-400 italic bg-white/60 dark:bg-slate-900/40 p-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center">
          No amenities selected. Click buttons below or type and click "+ Add".
        </div>
      )}

      {/* Custom Amenity Input with Add Button */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddCustom();
            }
          }}
          placeholder="Type custom amenity (e.g. AC, Geyser, TV, Electric Kettle)..."
          className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
        />
        <button
          type="button"
          onClick={() => handleAddCustom()}
          className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1 shadow-sm transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </div>

      {/* Quick One-Click Add Presets */}
      <div>
        <span className="block text-[10px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
          Quick One-Click Add / Remove:
        </span>
        <div className="flex flex-wrap gap-1.5">
          {PRESET_AMENITIES.map((preset) => {
            const isSelected = currentList.some(
              (item) => item.toLowerCase() === preset.name.toLowerCase()
            );
            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => handleToggleOrAdd(preset.name)}
                className={`text-xs px-2.5 py-1 rounded-lg font-medium flex items-center gap-1 transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm ring-1 ring-emerald-400'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400'
                }`}
              >
                <span>{preset.icon}</span>
                <span>{preset.name}</span>
                {isSelected ? (
                  <CheckCircle2 className="w-3 h-3 text-white ml-0.5" />
                ) : (
                  <Plus className="w-3 h-3 text-slate-400 ml-0.5" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const OwnerDashboardView: React.FC<OwnerDashboardViewProps> = ({
  onSelectProperty,
  autoOpenAddProperty,
  onAddPropertyHandled,
}) => {
  const currentUser = store.getCurrentUser();
  const [properties, setProperties] = useState<Property[]>(
    currentUser ? store.getPropertiesByOwner(auth?.currentUser?.uid || currentUser.id) : []
  );
  const [enquiries, setEnquiries] = useState(store.getEnquiries());

  // Ownership Guard & Login Modal State
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authRequiredOwnerId, setAuthRequiredOwnerId] = useState<string | undefined>();
  const [authTargetTitle, setAuthTargetTitle] = useState<string | undefined>();
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const verifyOwnerAndExecute = (prop: Property, action: () => void) => {
    const user = store.getCurrentUser();
    if (user && store.isOwnerOfProperty(user.id, prop.id)) {
      action();
    } else {
      setAuthRequiredOwnerId(prop.ownerId);
      setAuthTargetTitle(prop.title);
      setPendingAction(() => action);
      setAuthModalOpen(true);
    }
  };

  // Modal State for Add / Edit Property
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPropertyId, setEditingPropertyId] = useState<string | null>(null);

  // Property Form Fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [propertyType, setPropertyType] = useState<PropertyType>('Homestay');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [googleMapUrl, setGoogleMapUrl] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [nearbyAttractions, setNearbyAttractions] = useState<string>('');
  const [checkInTime, setCheckInTime] = useState('12:00 PM');
  const [checkOutTime, setCheckOutTime] = useState('11:00 AM');
  const [photoUrlsInput, setPhotoUrlsInput] = useState<string>('');
  const [propertyDocumentFiles, setPropertyDocumentFiles] = useState<File[]>([]);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [ownerWhatsAppInput, setOwnerWhatsAppInput] = useState<string>('');
  const [ownerPhoneInput, setOwnerPhoneInput] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [isSavingProperty, setIsSavingProperty] = useState(false);

  // Helper to count words
  const countWords = (text: string): number => {
    return text.trim() ? text.trim().split(/\s+/).length : 0;
  };

  // Upload progress state
  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);
  const [uploadProgressMap, setUploadProgressMap] = useState<{ [filename: string]: number }>({});

  // Handle local image file upload directly to Firebase Storage
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setFormError('');

    const currentPhotos = photoUrlsInput.split('\n').map((s) => s.trim()).filter(Boolean);
    if (currentPhotos.length >= 20) {
      setFormError('⚠️ Maximum limit reached! You can upload a maximum of 20 images per listing.');
      return;
    }

    const fbUser = auth?.currentUser;
    const user = store.getCurrentUser();

    if (!fbUser && !user) {
      setFormError('⚠️ Authentication required: Please sign in to upload property photos.');
      setAuthTargetTitle('Upload Property Photos');
      setAuthModalOpen(true);
      return;
    }

    const ownerUid = fbUser?.uid || user?.googleUid || user?.id || 'owner_anon';
    const propertyId = editingPropertyId || 'prop_' + Date.now();

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
    const filesToUpload: File[] = [];

    for (let i = 0; i < files.length; i++) {
      if (currentPhotos.length + filesToUpload.length >= 20) {
        setFormError('⚠️ Maximum 20 photos limit reached. Only the first 20 images will be uploaded.');
        break;
      }

      const file = files[i];
      if (!allowedTypes.includes(file.type.toLowerCase()) && !file.type.startsWith('image/')) {
        setFormError(`⚠️ Security Alert: "${file.name}" is not a supported image file. Only JPG, PNG, WEBP, and GIF images are permitted.`);
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        setFormError(`⚠️ File Size Error: "${file.name}" exceeds the maximum limit of 10 MB.`);
        return;
      }

      filesToUpload.push(file);
    }

    if (filesToUpload.length === 0) return;

    setIsUploadingPhotos(true);
    const newUrls: string[] = [];

    try {
      for (const file of filesToUpload) {
        setUploadProgressMap((prev) => ({ ...prev, [file.name]: 5 }));
        const downloadUrl = await uploadPropertyPhoto(
          file,
          ownerUid,
          propertyId,
          (percent) => {
            setUploadProgressMap((prev) => ({ ...prev, [file.name]: percent }));
          }
        );
        newUrls.push(downloadUrl);
        setUploadProgressMap((prev) => {
          const next = { ...prev };
          delete next[file.name];
          return next;
        });
      }

      if (newUrls.length > 0) {
        setPhotoUrlsInput((prev) => {
          const list = prev.split('\n').map((s) => s.trim()).filter(Boolean);
          const combined = [...list, ...newUrls].slice(0, 20);
          return combined.join('\n');
        });
      }
    } catch (err: any) {
      console.error('Photo upload error:', err);
      setFormError(`⚠️ Photo upload failed: ${err?.message || err}`);
    } finally {
      setIsUploadingPhotos(false);
      e.target.value = '';
    }
  };

  // AI Description Generator State
  const [generatingAI, setGeneratingAI] = useState(false);

  // Room Management State
  const [editingRoomsPropId, setEditingRoomsPropId] = useState<string | null>(null);
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [roomName, setRoomName] = useState('Standard Deluxe Room');
  const [pricePerNight, setPricePerNight] = useState<number | ''>('');
  const [discountPrice, setDiscountPrice] = useState<number | ''>('');
  const [maxGuests, setMaxGuests] = useState<number | ''>('');
  const [roomDescription, setRoomDescription] = useState('');
  const [roomSize, setRoomSize] = useState('');
  const [bedType, setBedType] = useState('');
  const [roomAmenities, setRoomAmenities] = useState('');

  // Active Tab
  const [activeTab, setActiveTab] = useState<'properties' | 'subscriptions' | 'leads' | 'qr-codes'>('properties');
  const [selectedAddonPropertyId, setSelectedAddonPropertyId] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'my'>('my');

  React.useEffect(() => {
    if (autoOpenAddProperty) {
      handleOpenAdd();
      if (onAddPropertyHandled) {
        onAddPropertyHandled();
      }
    }
  }, [autoOpenAddProperty]);

  React.useEffect(() => {
    const refreshData = () => {
      const u = store.getCurrentUser();
      const fbUid = auth?.currentUser?.uid;
      const isPlatformAdmin = Boolean(auth?.currentUser?.emailVerified && auth.currentUser.email?.trim().toLowerCase() === 'anupamsarma997@gmail.com');
      if (isPlatformAdmin && filterMode === 'all') {
        setProperties(store.getProperties());
      } else if (u || fbUid) {
        setProperties(store.getPropertiesByOwner(fbUid || u!.id));
      } else {
        setProperties([]);
      }
      setEnquiries(store.getEnquiries());
    };

    refreshData();
    return store.subscribe(refreshData);
  }, [filterMode]);

  // Open Form to Add New Property
  const handleOpenAdd = async () => {
    const fbUser = auth?.currentUser;
    let user = store.getCurrentUser();

    if (fbUser && (!user || user.id !== fbUser.uid)) {
      try {
        user = await store.loadFirebaseUserProfile(fbUser.uid);
      } catch (error: any) {
        setFormError(error?.message || 'Could not load your signed-in account profile.');
        return;
      }
    }

    if (!fbUser) {
      setAuthRequiredOwnerId(undefined);
      setAuthTargetTitle("Listing New Property");
      setPendingAction(() => () => handleOpenAdd());
      setAuthModalOpen(true);
      return;
    }

    if (!user) {
      setFormError('You are signed in, but your host profile is not available. Please refresh once; do not sign up again.');
      return;
    }

    if (user.role !== 'owner' && user.role !== 'admin') {
      setFormError('This account is not registered as a host account. Please contact support.');
      return;
    }

    setFormError('');
    setEditingPropertyId(null);
    setTitle('');
    setDescription('');
    setPropertyType('Homestay');
    setAddress('');
    setCity('');
    setStateName('');
    setGoogleMapUrl('');
    setLatitude(null);
    setLongitude(null);
    setNearbyAttractions('');
    setCheckInTime('12:00 PM');
    setCheckOutTime('11:00 AM');
    setPhotoUrlsInput('');
    setPropertyDocumentFiles([]);
    setVideoUrl('');
    setOwnerPhoneInput(user.phone || '');
    setOwnerWhatsAppInput(user.whatsapp || user.phone || '');

    // Pre-fill initial room setup
    setRoomName('Standard Deluxe Room');
    setPricePerNight('');
    setDiscountPrice('');
    setMaxGuests('');
    setRoomSize('');
    setBedType('');
    setRoomDescription('');
    setRoomAmenities('');

    setIsFormOpen(true);
  };

  // Open Form to Edit Existing Property
  const handleOpenEdit = (prop: Property) => {
    setFormError('');
    const user = store.getCurrentUser();
    const fbUser = auth?.currentUser;

    const isOwner =
      user?.role === 'admin' ||
      (!!fbUser && prop.ownerUid === fbUser.uid) ||
      store.isOwnerOfProperty(user?.id, prop.id);

    if (!isOwner) {
      alert('Permission Denied: Only the verified owner of this property can edit this listing.');
      return;
    }

    setEditingPropertyId(prop.id);
    setTitle(prop.title);
    setDescription(prop.description);
    setPropertyType(prop.propertyType);
    setAddress(prop.address);
    setCity(prop.city);
    setStateName(prop.state);
    setGoogleMapUrl(prop.googleMapUrl || '');
    setLatitude(typeof prop.latitude === 'number' ? prop.latitude : null);
    setLongitude(typeof prop.longitude === 'number' ? prop.longitude : null);
    setNearbyAttractions((prop.nearbyAttractions || []).join(', '));
    setCheckInTime(prop.checkInTime);
    setCheckOutTime(prop.checkOutTime);
    setPhotoUrlsInput((prop.photos || []).join('\n'));
    setPropertyDocumentFiles([]);
    setVideoUrl(prop.videoUrl || '');
    setOwnerPhoneInput(prop.ownerPhone || currentUser?.phone || '');
    setOwnerWhatsAppInput(prop.ownerWhatsApp || currentUser?.whatsapp || prop.ownerPhone || currentUser?.phone || '');

    // Load existing amenities from this property's rooms
    const existingRooms = store.getRoomsByProperty(prop.id);
    const existingAmSet = new Set<string>();
    existingRooms.forEach((r) => {
      (r.amenities || []).forEach((a) => {
        const trimmed = a.trim();
        if (trimmed) existingAmSet.add(trimmed);
      });
    });
    setRoomAmenities(Array.from(existingAmSet).join(', '));

    setIsFormOpen(true);
  };

  // Generate AI Description (Zero Hallucinations - Strictly Owner-Entered Facts)
  const handleGenerateAIDescription = async () => {
    if (!title.trim() || !city.trim()) {
      alert('Please enter Property Title and City first.');
      return;
    }

    setGeneratingAI(true);
    try {
      // Gather actual owner-entered amenities from existing rooms or room form
      const ownerAmenitiesSet = new Set<string>();
      
      if (editingPropertyId) {
        const existingRooms = store.getRoomsByProperty(editingPropertyId);
        existingRooms.forEach((r) => {
          (r.amenities || []).forEach((a) => {
            const trimmed = a.trim();
            if (trimmed) ownerAmenitiesSet.add(trimmed);
          });
        });
      }

      // Also include any room amenities entered in the current form
      if (roomAmenities && roomAmenities.trim()) {
        roomAmenities.split(',').forEach((a) => {
          const trimmed = a.trim();
          if (trimmed) ownerAmenitiesSet.add(trimmed);
        });
      }

      const actualAmenities = Array.from(ownerAmenitiesSet);

      const idToken = await auth?.currentUser?.getIdToken();
      if (!idToken) throw new Error('Please sign in again to generate a description.');
      const res = await fetch('/api/ai/generate-description', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({
          propertyName: title.trim(),
          propertyType,
          city: city.trim(),
          state: stateName.trim(),
          address: address.trim(),
          nearbyAttractions: nearbyAttractions.trim(),
          amenities: actualAmenities,
        }),
      });

      const data = await res.json();
      if (data.description) {
        const words = data.description.trim().split(/\s+/);
        if (words.length > 150) {
          setDescription(words.slice(0, 145).join(' ') + '...');
        } else {
          setDescription(data.description.trim());
        }
      } else {
        throw new Error('Empty description response');
      }
    } catch (err) {
      console.error('AI error:', err);
      // Safe fallback containing ONLY factual fields actually entered by the owner
      const parts: string[] = [];
      const locationText = [city.trim(), stateName.trim()].filter(Boolean).join(', ');
      parts.push(`${title.trim()} is a ${propertyType}${locationText ? ` located in ${locationText}` : ''}.`);
      if (address.trim()) {
        parts.push(address.trim().endsWith('.') ? address.trim() : `${address.trim()}.`);
      }
      if (nearbyAttractions.trim()) {
        parts.push(`Nearby attractions: ${nearbyAttractions.trim()}.`);
      }
      setDescription(parts.join(' '));
    } finally {
      setGeneratingAI(false);
    }
  };

  // Open the founder's WhatsApp chat directly with the complete property form text.
  // WhatsApp click-to-chat cannot attach browser-selected files; owners attach proof files manually.
  // Property photos are intentionally excluded from the WhatsApp message.
  const openWhatsAppPropertySubmission = (propertyId: string, user: User) => {
    const fbUser = auth?.currentUser;
    const documentNames = propertyDocumentFiles.map((file, index) => `${index + 1}. ${file.name}`);
    const details = [
      'YOURTHIKANA — PROPERTY VERIFICATION SUBMISSION',
      '',
      `Property ID: ${propertyId}`,
      `Submission Date: ${new Date().toLocaleString('en-IN')}`,
      '',
      'PROPERTY DETAILS',
      `Property Name: ${title.trim() || 'Not provided'}`,
      `Property Type: ${propertyType}`,
      `Description: ${description.trim() || 'Not provided'}`,
      `Full Address: ${address.trim() || 'Not provided'}`,
      `City: ${city.trim() || 'Not provided'}`,
      `State: ${stateName.trim() || 'Not provided'}`,
      `Latitude: ${latitude ?? 'Not provided'}`,
      `Longitude: ${longitude ?? 'Not provided'}`,
      `Google Maps Link: ${googleMapUrl.trim() || 'Not provided'}`,
      `Nearby Attractions: ${nearbyAttractions.trim() || 'Not provided'}`,
      `Check-in Time: ${checkInTime || 'Not provided'}`,
      `Check-out Time: ${checkOutTime || 'Not provided'}`,
      `Video Link: ${videoUrl.trim() || 'Not provided'}`,
      '',
      'INITIAL ROOM DETAILS',
      `Room Name: ${roomName.trim() || 'Not provided'}`,
      `Price Per Night: ${pricePerNight === '' ? 'Not provided' : `INR ${pricePerNight}`}`,
      `Discount Price: ${discountPrice === '' ? 'Not provided' : `INR ${discountPrice}`}`,
      `Maximum Guests: ${maxGuests === '' ? 'Not provided' : maxGuests}`,
      `Room Description: ${roomDescription.trim() || 'Not provided'}`,
      `Room Size: ${roomSize.trim() || 'Not provided'}`,
      `Bed Type: ${bedType.trim() || 'Not provided'}`,
      `Room & Property Amenities: ${roomAmenities.trim() || 'Not provided'}`,
      '',
      'OWNER DETAILS',
      `Owner Name: ${user.name || 'Not provided'}`,
      `Owner Email: ${fbUser?.email || user.email || 'Not provided'}`,
      `Owner Phone: ${ownerPhoneInput.trim() || 'Not provided'}`,
      `Owner WhatsApp: ${ownerWhatsAppInput.trim() || ownerPhoneInput.trim() || 'Not provided'}`,
      `Owner Firebase UID: ${fbUser?.uid || 'Not provided'}`,
      '',
      'VERIFICATION DOCUMENTS TO ATTACH IN THIS CHAT',
      ...(documentNames.length ? documentNames : ['No file selected in the website form']),
      '',
      'IMPORTANT: Attach the verification documents manually in this WhatsApp chat, then press Send.',
      'Property photos are intentionally NOT included.',
      'Keep the Property ID in this submission so the documents can be matched to the correct listing.',
    ];
    const message = details.join('\\n');
    window.location.assign(`https://wa.me/919101280465?text=${encodeURIComponent(message)}`);
  };

  // Save Property Form Submit
  const handleSaveProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    // Client-side validations
    if (!title.trim()) {
      setFormError('⚠️ Please enter a Property Title / Name.');
      return;
    }

    if (!description.trim()) {
      setFormError('⚠️ Please provide a Property Description.');
      return;
    }

    const descWords = countWords(description);
    if (descWords > 150) {
      setFormError(`⚠️ Description limit exceeded! Description must be under 150 words. Current count: ${descWords} words.`);
      return;
    }

    if (!city.trim()) {
      setFormError('⚠️ Please specify the City / Location.');
      return;
    }

    const numPrice = typeof pricePerNight === 'number' ? pricePerNight : (parseInt(String(pricePerNight)) || 0);
    const numDiscount = discountPrice !== '' ? (typeof discountPrice === 'number' ? discountPrice : (parseInt(String(discountPrice)) || 0)) : 0;

    if (!editingPropertyId) {
      if (!roomName.trim()) {
        setFormError('⚠️ Please enter a Room Type Name for initial room setup.');
        return;
      }
      if (!numPrice || numPrice <= 0) {
        setFormError('⚠️ Please enter your room price (Price Per Night).');
        return;
      }
    }

    const photosList = photoUrlsInput
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
      .slice(0, 20); // Up to 20 photos

    if (photosList.length > 20) {
      setFormError('⚠️ Maximum 20 photos allowed per listing.');
      return;
    }

    const attractionsList = nearbyAttractions
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const allowedDocumentTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!editingPropertyId && propertyDocumentFiles.length === 0) {
      setFormError('Please upload at least one property proof document before submitting the listing.');
      return;
    }
    if (propertyDocumentFiles.length > 5 || propertyDocumentFiles.some(file =>
      !allowedDocumentTypes.includes(file.type) || file.size <= 0 || file.size > 8 * 1024 * 1024
    )) {
      setFormError('Upload up to 5 files only. Accepted formats: JPG, PNG, WEBP or PDF; maximum 8 MB per file.');
      return;
    }

    const fbUser = auth?.currentUser;
    let user = store.getCurrentUser();
    if (fbUser && (!user || user.id !== fbUser.uid)) {
      try {
        user = await store.loadFirebaseUserProfile(fbUser.uid);
      } catch (error: any) {
        setFormError(error?.message || 'Could not verify your signed-in host account.');
        return;
      }
    }

    if (!fbUser) {
      setFormError('Your session has expired. Please sign in once to continue.');
      setAuthTargetTitle('Listing New Property');
      setAuthModalOpen(true);
      return;
    }

    if (!user || (user.role !== 'owner' && user.role !== 'admin')) {
      setFormError('Your host profile could not be verified. Please refresh once or contact support. Do not create another account.');
      return;
    }

    const ownerId = fbUser.uid;
    const ownerName = user.name;
    const finalPhone = ownerPhoneInput.trim();
    const finalWhatsApp = ownerWhatsAppInput.trim() || finalPhone;
    if (!finalWhatsApp) {
      setFormError('Please enter the host WhatsApp number so guests can contact the real property owner.');
      return;
    }

    setIsSavingProperty(true);
    setFormError('');
    try {
      if (editingPropertyId) {
        // Update
        const res = await store.updateProperty(editingPropertyId, {
          title,
          description,
          propertyType,
          address,
          city,
          state: stateName,
          latitude,
          longitude,
          googleMapUrl,
          photos: photosList,
          videoUrl,
          nearbyAttractions: attractionsList,
          checkInTime,
          checkOutTime,
          ownerPhone: finalPhone,
          ownerWhatsApp: finalWhatsApp,
        });
        if (!res.success) {
          setFormError(`⚠️ ${res.message || 'Failed to update property.'}`);
          return;
        }
        if (propertyDocumentFiles.length > 0) {
          openWhatsAppPropertySubmission(editingPropertyId, user);
          return;
        }
        alert('Property updated successfully!');
      } else {
        // Create New
        const newProp = await store.addProperty({
          title,
          description,
          propertyType,
          address,
          city,
          state: stateName,
          latitude,
          longitude,
          googleMapUrl,
          photos: photosList,
          videoUrl,
          nearbyAttractions: attractionsList,
          checkInTime,
          checkOutTime,
          ownerId,
          ownerName,
          ownerPhone: finalPhone,
          ownerWhatsApp: finalWhatsApp,
        });

        if (newProp && newProp.id) {
          setEditingPropertyId(newProp.id);
          // Automatically add default room type with host's specified room name & pricing
          const amList = roomAmenities
            ? roomAmenities.split(',').map((s) => s.trim()).filter(Boolean)
            : [];

          store.addRoomType({
            propertyId: newProp.id,
            roomName: roomName || 'Standard Room',
            pricePerNight: numPrice,
            discountPrice: numDiscount > 0 && numDiscount < numPrice ? numDiscount : undefined,
            maxGuests: typeof maxGuests === 'number' && maxGuests > 0 ? maxGuests : 0,
            description: roomDescription || '',
            amenities: amList,
            roomSize: roomSize || '',
            bedType: bedType || '',
          });
          setIsFormOpen(false);
          openWhatsAppPropertySubmission(newProp.id, user);
          return;
        }

        setFilterMode('my');
        alert(`✅ Property "${newProp?.title || title}" submitted successfully!\n\nYour listing is saved and is waiting for admin approval. It will appear publicly only after it is approved.`);
      }

      setIsFormOpen(false);
    } catch (err: any) {
      console.error('Error saving property:', err);
      const code = String(err?.code || 'unknown');
      const detail = String(err?.message || 'No additional Firebase message was returned.');
      const friendly = code.includes('permission-denied')
        ? 'Firebase Security Rules ne is property ko reject kiya. Data save nahi hua. Neeche Firebase ka exact reason diya hai.'
        : 'Property save nahi hui. Neeche exact error diya hai.';
      setFormError(`${friendly} Error code: ${code}. Details: ${detail}`);
    } finally {
      setIsSavingProperty(false);
    }
  };

  // Open Modal to Add Room Type
  const handleOpenAddRoom = (propertyId: string) => {
    setEditingRoomsPropId(propertyId);
    setEditingRoomId(null);
    setRoomName('Standard Deluxe Room');
    setPricePerNight('');
    setDiscountPrice('');
    setMaxGuests('');
    setRoomDescription('');
    setRoomSize('');
    setBedType('');
    setRoomAmenities('');
  };

  // Open Modal to Edit Existing Room Type & Price
  const handleOpenEditRoom = (propertyId: string, room: RoomType) => {
    setEditingRoomsPropId(propertyId);
    setEditingRoomId(room.id);
    setRoomName(room.roomName);
    setPricePerNight(room.pricePerNight);
    setDiscountPrice(room.discountPrice || '');
    setMaxGuests(room.maxGuests > 0 ? room.maxGuests : '');
    setRoomDescription(room.description || '');
    setRoomSize(room.roomSize || '');
    setBedType(room.bedType || '');
    setRoomAmenities((room.amenities || []).join(', '));
  };

  // Save or Update Room Type & Prices
  const handleSaveRoomType = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoomsPropId) return;

    const numPrice = typeof pricePerNight === 'number' ? pricePerNight : (parseInt(String(pricePerNight)) || 0);
    const numDiscount = discountPrice !== '' ? (typeof discountPrice === 'number' ? discountPrice : (parseInt(String(discountPrice)) || 0)) : 0;

    if (!numPrice || numPrice <= 0) {
      alert('Please enter your room price.');
      return;
    }

    const numGuests = typeof maxGuests === 'number' && maxGuests > 0 ? maxGuests : 0;
    const amList = roomAmenities.split(',').map((s) => s.trim()).filter(Boolean);

    if (editingRoomId) {
      // Update existing room
      store.updateRoom(editingRoomId, {
        roomName,
        pricePerNight: numPrice,
        discountPrice: numDiscount > 0 && numDiscount < numPrice ? numDiscount : undefined,
        maxGuests: numGuests,
        description: roomDescription,
        amenities: amList,
        roomSize,
        bedType,
      });
      alert('Room type and prices updated successfully!');
    } else {
      // Add new room
      store.addRoomType({
        propertyId: editingRoomsPropId,
        roomName,
        pricePerNight: numPrice,
        discountPrice: numDiscount > 0 && numDiscount < numPrice ? numDiscount : undefined,
        maxGuests: numGuests,
        description: roomDescription,
        amenities: amList,
        roomSize,
        bedType,
      });
      alert('New room type and pricing added successfully!');
    }

    setEditingRoomsPropId(null);
    setEditingRoomId(null);
  };

  // Paid add-ons must use the separate request and admin-review workflows.
  const handleBuyAddon = async (_propId: string, _addonType: 'verified' | 'featured' | 'renew') => {
    alert('Please use the Blue Tick / Search Boost request panels. Activation requires admin approval.');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Dashboard Top Header Bar */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-700/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="bg-emerald-500 text-slate-950 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full">
              Owner Control Portal
            </span>
            <span className="text-xs text-slate-300 font-medium">
              Zero Platform Commission
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">
            Welcome, {currentUser?.name || 'Homestay Owner'}
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Manage your hotel or homestay listings, add unlimited room types, upload up to 20 photos & 10s video tours, and receive direct WhatsApp customer leads.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs px-6 py-3 rounded-2xl shadow-lg transition-transform active:scale-95 flex items-center gap-2 cursor-pointer shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Add New Property</span>
        </button>
      </div>

      {/* Always-visible owner payment and verification panels.
          Keep these outside navigation tabs so Pay Now is never hidden behind another button. */}
      <section id="owner-payments" aria-label="Payments and verification" className="space-y-6">
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/20 p-4">
          <h2 className="text-base font-black text-slate-900 dark:text-white">Payments & Verification</h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">Your payment and verification options are shown directly here. Pay Now buttons are visible without opening another tab or menu.</p>
        </div>
        <div id="monthly-subscription"><MonthlySubscriptionOwnerPanel properties={properties} /></div>
        <BlueTickOwnerPanel properties={properties} selectedPropertyId={selectedAddonPropertyId} />
        <SearchBoostOwnerPanel properties={properties} selectedPropertyId={selectedAddonPropertyId} />
      </section>

      {/* Navigation Tabs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700">
        <button
          onClick={() => setActiveTab('properties')}
          className={`py-3 text-xs font-extrabold rounded-xl transition-all flex items-center justify-center gap-2 ${
            activeTab === 'properties' ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>My Listings ({properties.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('qr-codes')}
          className={`py-3 text-xs font-extrabold rounded-xl transition-all flex items-center justify-center gap-2 ${
            activeTab === 'qr-codes' ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <QrCode className="w-4 h-4" />
          <span>Smart QR & Scans</span>
        </button>

        <button
          onClick={() => setActiveTab('subscriptions')}
          className={`py-3 text-xs font-extrabold rounded-xl transition-all flex items-center justify-center gap-2 ${
            activeTab === 'subscriptions' ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Plans & Pricing</span>
        </button>

        <button
          onClick={() => setActiveTab('leads')}
          className={`py-3 text-xs font-extrabold rounded-xl transition-all flex items-center justify-center gap-2 ${
            activeTab === 'leads' ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <MessageCircle className="w-4 h-4" />
          <span>WhatsApp Leads ({enquiries.length})</span>
        </button>
      </div>

      {/* Tab 1: Properties List */}
      {activeTab === 'properties' && (
        <div className="space-y-6">
          {/* Filter Sub-Tabs Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-100 dark:bg-slate-800/80 p-3 rounded-2xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-2">
              {auth?.currentUser?.emailVerified && auth.currentUser.email?.trim().toLowerCase() === 'anupamsarma997@gmail.com' && (
                <button
                  onClick={() => setFilterMode('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                    filterMode === 'all'
                      ? 'bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950 shadow-sm'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-200'
                  }`}
                >
                  🏢 All Platform Listings ({store.getProperties().length})
                </button>
              )}
              {currentUser && (
                <button
                  onClick={() => setFilterMode('my')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                    filterMode === 'my'
                      ? 'bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950 shadow-sm'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-200'
                  }`}
                >
                  👤 My Listings ({store.getPropertiesByOwner(currentUser.id).length})
                </button>
              )}
            </div>
            <span className="text-xs text-slate-500 font-semibold">
              Showing {properties.length} active property listings
            </span>
          </div>

          {properties.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {properties.map((property) => {
                const rooms = store.getRoomsByProperty(property.id);
                const expiryValue = property.subscriptionTrialEndsAt || property.subscriptionExpiryDate || property.subscriptionExpiresAt;
                const expiry = expiryValue ? new Date(expiryValue) : null;
                const today = new Date();
                const daysLeft = expiry && Number.isFinite(expiry.getTime()) ? Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)) : 0;
                const isTrial = property.subscriptionStatus === 'trial' && daysLeft > 0;

                const isOwner = currentUser && store.isOwnerOfProperty(currentUser.id, property.id);

                return (
                  <div
                    key={property.id}
                    className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-md space-y-4 flex flex-col justify-between"
                  >
                    <div>
                      {/* Property Header */}
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className="bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 text-[10px] font-bold px-2 py-0.5 rounded-md">
                              {property.propertyType}
                            </span>
                            {property.isVerified && (
                              <span className="bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-0.5">
                                <BadgeCheck className="w-3 h-3" /> Verified
                              </span>
                            )}
                            {isSearchBoostActive(property) && (
                              <span className="bg-amber-400 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-md">
                                ⭐ Featured
                              </span>
                            )}
                          </div>

                          <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                            {property.title}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                            <span>{property.city}, {property.state}</span>
                          </p>
                        </div>

                        {isOwner ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleOpenEdit(property)}
                              className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl"
                              title="Edit Property (Owner Only)"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={async () => {
                                if (confirm('Delete this property listing?')) {
                                  const res = await store.deleteProperty(property.id);
                                  if (!res.success) {
                                    alert(`⚠️ Failed to delete property: ${res.message}`);
                                  } else {
                                    alert('Property deleted successfully.');
                                  }
                                }
                              }}
                              className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-xl"
                              title="Delete Property (Owner Only)"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] font-bold bg-slate-100 dark:bg-slate-700/60 text-slate-500 px-2.5 py-1 rounded-lg">
                            Owner: {property.ownerName}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                        {property.description}
                      </p>

                      {/* Expiry Warning Callout */}
                      <div className={`mt-3 p-2.5 rounded-xl text-xs font-bold flex items-center justify-between ${
                        daysLeft <= 3
                          ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                          : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                      }`}>
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-4 h-4" />
                          <span>{isTrial ? `Free trial: ${daysLeft} days remaining` : daysLeft > 0 ? `Subscription: ${daysLeft} days remaining` : 'Subscription payment required'}</span>
                        </span>

                        {isOwner && (
                          <button
                            onClick={() => document.getElementById('monthly-subscription')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                            className="bg-slate-900 text-white text-[10px] px-2.5 py-1 rounded-lg hover:bg-slate-800 cursor-pointer"
                          >
                            Pay ₹1000/month
                          </button>
                        )}
                      </div>

                      {/* Room Types & Pricing Summary */}
                      <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700 text-xs space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-slate-800 dark:text-slate-200">
                            Room Types & Pricing ({rooms.length})
                          </span>
                          {isOwner && (
                            <button
                              onClick={() => handleOpenAddRoom(property.id)}
                              className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-extrabold px-2.5 py-1 rounded-lg border border-emerald-500/20 hover:bg-emerald-500/20 transition-all flex items-center gap-1 text-[11px] cursor-pointer"
                            >
                              <PlusCircle className="w-3.5 h-3.5" />
                              <span>+ Add Room & Price</span>
                            </button>
                          )}
                        </div>

                        {rooms.map((r) => (
                          <div
                            key={r.id}
                            className="bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-xl border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between gap-2"
                          >
                            <div>
                              <p className="font-extrabold text-slate-900 dark:text-white text-xs">{r.roomName}</p>
                              <p className="text-[10px] text-slate-500">{r.maxGuests > 0 ? `Max ${r.maxGuests} Guests` : 'Capacity not provided'}{r.bedType ? ` • ${r.bedType}` : ''}{r.roomSize ? ` • ${r.roomSize}` : ''}</p>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="flex items-baseline gap-1 justify-end">
                                <span className="font-black text-xs text-emerald-600 dark:text-emerald-400">
                                  {r.pricePerNight > 0 ? `₹${r.discountPrice && r.discountPrice < r.pricePerNight ? r.discountPrice : r.pricePerNight}` : 'Price not entered'}
                                </span>
                                {r.discountPrice && r.discountPrice > 0 && r.discountPrice < r.pricePerNight && (
                                  <span className="text-[10px] text-slate-400 line-through">
                                    ₹{r.pricePerNight}
                                  </span>
                                )}
                                <span className="text-[10px] text-slate-500">/night</span>
                              </div>

                              {isOwner && (
                                <div className="flex items-center gap-2 justify-end mt-1">
                                  <button
                                    onClick={() => handleOpenEditRoom(property.id, r)}
                                    className="text-[10px] text-blue-600 dark:text-blue-400 font-bold hover:underline flex items-center gap-0.5 cursor-pointer"
                                  >
                                    <Edit3 className="w-3 h-3" /> Edit Price
                                  </button>
                                  <span className="text-slate-300">•</span>
                                  <button
                                    onClick={() => {
                                      if (confirm(`Delete room "${r.roomName}"?`)) {
                                        store.deleteRoomType(r.id);
                                      }
                                    }}
                                    className="text-[10px] text-rose-500 hover:underline cursor-pointer"
                                  >
                                    Delete
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Host Ownership Badge & Security Status */}
                      <div className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-100 dark:border-slate-700/80 pt-2.5 mt-2">
                        <span className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
                          <UserCheck className="w-3.5 h-3.5 text-blue-500" />
                          <span>Host: {property.ownerName}</span>
                        </span>
                        {currentUser && store.isOwnerOfProperty(currentUser.id, property.id) ? (
                          <span className="bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-lg text-[10px] font-extrabold border border-emerald-300 dark:border-emerald-800 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Owner Logged In
                          </span>
                        ) : (
                          <span className="bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-lg text-[10px] font-extrabold border border-amber-200 dark:border-amber-800 flex items-center gap-1" title="Login as this property's owner to edit or delete">
                            <Lock className="w-3 h-3 text-amber-600" /> Login Required to Edit
                          </span>
                        )}
                      </div>

                    </div>

                    {/* Property Footer Actions */}
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-700 flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => setActiveTab('qr-codes')}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs px-3.5 py-2 rounded-xl shadow transition-transform active:scale-95 flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <QrCode className="w-4 h-4" />
                        <span>QR & Gate Poster</span>
                      </button>

                      <button
                        onClick={() => {
                          setSelectedAddonPropertyId(property.id);
                          document.getElementById('owner-payments')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        disabled={Boolean(property.isVerified && property.verifiedUntil && Date.parse(property.verifiedUntil) > Date.now())}
                        className="flex-1 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-bold text-xs py-2 rounded-xl border border-blue-200 dark:border-blue-800 hover:bg-blue-100 disabled:opacity-50"
                      >
                        {property.isVerified && property.verifiedUntil && Date.parse(property.verifiedUntil) > Date.now() ? '✓ Blue Tick Active' : property.isVerified ? 'Renew Blue Tick' : '+ Blue Tick Verification'}
                      </button>

                      <button
                        onClick={() => {
                          setSelectedAddonPropertyId(property.id);
                          document.getElementById('owner-payments')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        disabled={isSearchBoostActive(property)}
                        className="flex-1 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 font-bold text-xs py-2 rounded-xl border border-amber-200 dark:border-amber-800 hover:bg-amber-100 disabled:opacity-50"
                      >
                        {isSearchBoostActive(property) ? '⭐ Boost Active' : '+ Search Boost (₹500)'}
                      </button>
                    </div>

                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 text-center border border-slate-200 dark:border-slate-700 space-y-3">
              <Building2 className="w-12 h-12 text-slate-400 mx-auto" />
              <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
                No Properties Listed Yet
              </h4>
              <p className="text-xs text-slate-500">
                Click "Add New Property" to list your homestay or hotel on THIKANA marketplace.
              </p>
              <button
                onClick={handleOpenAdd}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl shadow-md"
              >
                Add Your First Property
              </button>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Smart QR Codes & Analytics */}
      {activeTab === 'qr-codes' && (
        <div className="space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h3 className="text-xl font-black text-slate-900 dark:text-white flex items-center justify-center gap-2">
              <QrCode className="w-6 h-6 text-emerald-500" />
              <span>Smart QR Code & Referral Hub</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Download high-resolution QR codes for your homestay, print gate posters, and track scan conversion rates in real time. Reach 5 WhatsApp leads to unlock a <strong>FREE Top Search Boost</strong>!
            </p>
          </div>

          {properties.length > 0 ? (
            <div className="space-y-6">
              {properties.map((property) => (
                <QRPerformanceCard
                  key={property.id}
                  property={property}
                  ownerRefId={currentUser?.id || property.ownerId}
                />
              ))}
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 text-center border border-slate-200 dark:border-slate-700 space-y-3">
              <QrCode className="w-12 h-12 text-slate-400 mx-auto" />
              <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
                No Properties Found
              </h4>
              <p className="text-xs text-slate-500">
                List your first homestay or hotel to generate your custom QR code & referral tracking links.
              </p>
              <button
                onClick={handleOpenAdd}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl shadow-md cursor-pointer"
              >
                Add Your Property
              </button>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Listing Plans & Pricing */}
      {activeTab === 'subscriptions' && (
        <div className="space-y-5">
          <div className="max-w-2xl space-y-2">
            <h3 className="text-xl font-black text-slate-900 dark:text-white">YourThikana Revenue & Services</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">Har service alag hai. Monthly platform subscription per property hai; Blue Tick aur Search Boost ismein included nahi hain.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <article className="rounded-2xl border border-emerald-300 bg-white p-5 shadow-sm dark:border-emerald-800 dark:bg-slate-800 space-y-3">
              <span className="text-xs font-black uppercase text-emerald-700 dark:text-emerald-300">1 · Monthly Platform Subscription</span>
              <h4 className="text-2xl font-black text-slate-900 dark:text-white">₹1,000 <span className="text-sm font-semibold">/ property / month</span></h4>
              <p className="text-sm font-extrabold text-emerald-700 dark:text-emerald-300">First 12 months FREE after admin approval.</p>
              <p className="text-sm text-slate-600 dark:text-slate-300">Har property ko admin approval aur listing live hone ki date se 12 calendar months free. Trial khatam hone ke baad ₹1,000/month per property.</p>
              <p className="text-xs text-slate-500">Room count ya owner account ke hisaab se extra charge nahi; har property ka apna alag subscription period hoga.</p>
            </article>
            <article className="rounded-2xl border border-blue-200 bg-white p-5 shadow-sm dark:border-blue-900 dark:bg-slate-800 space-y-3">
              <span className="text-xs font-black uppercase text-blue-700 dark:text-blue-300">2 · Blue Tick Verification</span>
              <h4 className="text-2xl font-black text-slate-900 dark:text-white">₹500 <span className="text-sm font-semibold">/ month</span></h4>
              <p className="text-sm text-slate-600 dark:text-slate-300">Optional paid verification. No free trial; payment and document review are separate from the platform subscription.</p>
              <button onClick={() => document.getElementById('owner-payments')?.scrollIntoView({ behavior: 'smooth' })} className="min-h-12 w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-extrabold text-white">Open Blue Tick application</button>
            </article>
            <article className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm dark:border-amber-900 dark:bg-slate-800 space-y-3">
              <span className="text-xs font-black uppercase text-amber-700 dark:text-amber-300">3 · Search Boost</span>
              <h4 className="text-2xl font-black text-slate-900 dark:text-white">₹500 <span className="text-sm font-semibold">/ month</span></h4>
              <p className="text-sm text-slate-600 dark:text-slate-300">Optional paid search placement. No free trial; paid separately for each approved property.</p>
              <button onClick={() => document.getElementById('owner-payments')?.scrollIntoView({ behavior: 'smooth' })} className="min-h-12 w-full rounded-xl bg-amber-500 px-4 py-3 text-sm font-extrabold text-slate-950">Open Search Boost request</button>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800 space-y-3">
              <span className="text-xs font-black uppercase text-slate-600 dark:text-slate-300">4 · Website Ads</span>
              <h4 className="text-xl font-black text-slate-900 dark:text-white">Google AdSense</h4>
              <p className="text-sm text-slate-600 dark:text-slate-300">Separate website advertising income. Ads will be enabled only after Google AdSense approval and setup; no ad revenue is assumed before approval.</p>
              <span className="inline-flex w-fit rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-200">AdSense setup pending</span>
            </article>
          </div>
        </div>
      )}

            {/* Tab 3: Customer WhatsApp Enquiries Lead Tracker */}
      {activeTab === 'leads' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                Incoming Customer WhatsApp Enquiries
              </h3>
              <p className="text-xs text-slate-500">
                Track booking form submissions filled by guests for your homestays.
              </p>
            </div>
          </div>

          {enquiries.length > 0 ? (
            <div className="space-y-3">
              {enquiries.map((enq) => (
                <div
                  key={enq.id}
                  className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-slate-900 dark:text-white text-sm">
                        {enq.customerName}
                      </span>
                      <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold px-2 py-0.5 rounded-md">
                        {enq.propertyName}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                      🗓️ {enq.checkInDate} to {enq.checkOutDate} ({enq.numberOfDays} Days) • 👥 {enq.totalGuests} Guests • 🛏️ {enq.selectedRoomName}
                    </p>

                    <p className="text-xs text-slate-500">
                      📱 Contact: <strong className="text-slate-800 dark:text-slate-200">{enq.customerPhone}</strong> • Total Estimated: <strong className="text-emerald-600 dark:text-emerald-400">₹{enq.calculatedTotal}</strong>
                    </p>

                    {enq.specialRequests && (
                      <p className="text-[11px] text-slate-500 italic">
                        "{enq.specialRequests}"
                      </p>
                    )}
                  </div>

                  <a
                    href={`https://wa.me/${enq.customerWhatsApp.replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${enq.customerName}, regarding your enquiry for ${enq.propertyName} on THIKANA:`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4 fill-white text-emerald-600" />
                    <span>Chat with Customer</span>
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 text-center border border-slate-200 dark:border-slate-700 space-y-2">
              <MessageCircle className="w-10 h-10 text-slate-400 mx-auto" />
              <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                No WhatsApp Enquiries Yet
              </p>
              <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                When travelers fill out the booking enquiry form on your homestay page, leads will appear here.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Modal: Add or Edit Property */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800 relative my-auto max-h-[92vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  {editingPropertyId ? 'Edit Property Listing' : 'Add New Property (Hotel, Homestay, PG, Monthly Rooms)'}
                </h3>
                <p className="text-[11px] text-slate-500">Submit your property details and proof documents for admin review. Your listing becomes public only after approval.</p>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProperty} className="space-y-4 overflow-y-auto pr-1 flex-1">
              
              <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-3 dark:border-emerald-800 dark:bg-emerald-950/30">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-black text-white">1 YEAR FREE</span>
                  <span className="text-sm font-extrabold text-emerald-900 dark:text-emerald-200">No platform subscription fee for 12 months</span>
                </div>
                <p className="mt-1 text-[11px] leading-5 text-emerald-800 dark:text-emerald-300">The free period starts only after YourThikana admin approves your property and makes the listing live.</p>
              </div>

              {formError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center gap-2 text-rose-600 dark:text-rose-400 text-xs font-bold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
                <label htmlFor="property-proof-documents" className="flex items-center gap-2 text-xs font-extrabold text-slate-800 dark:text-slate-100">
                  <Upload className="h-4 w-4 text-emerald-600" /> Property Verification Documents <span className="text-rose-500">*</span>
                </label>
                <p className="mt-1 text-[11px] leading-5 text-slate-600 dark:text-slate-300">Select an electricity bill, property tax receipt, trade licence, hotel registration, police verification or owner authorisation proof. After submitting, the admin WhatsApp chat opens with all property details. Attach these documents manually in that chat. Hide personal ID numbers before sending.</p>
                <input id="property-proof-documents" type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf"
                  disabled={Boolean(editingPropertyId && !properties.some(property => property.id === editingPropertyId && ['pending', 'rejected'].includes(property.status)))}
                  onChange={event => setPropertyDocumentFiles(Array.from(event.target.files || []))}
                  className="mt-2 block min-h-12 w-full rounded-xl border border-dashed border-slate-300 bg-white p-2 text-xs text-slate-700 file:mr-2 file:min-h-10 file:rounded-lg file:border-0 file:bg-emerald-100 file:px-3 file:font-bold file:text-emerald-800 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200" />
                {editingPropertyId && properties.some(property => property.id === editingPropertyId && !['pending', 'rejected'].includes(property.status)) && <p className="mt-1 text-[10px] text-slate-500">Documents can only be added while a listing is awaiting approval or correction.</p>}
                {propertyDocumentFiles.length > 0 && <p className="mt-2 break-words text-[11px] font-bold text-emerald-700 dark:text-emerald-300">{propertyDocumentFiles.length} file(s) selected: {propertyDocumentFiles.map(file => file.name).join(', ')}</p>}
                <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">Maximum 5 files · JPG, PNG, WEBP or PDF · 8 MB each. Files are not uploaded to Firebase. WhatsApp opens directly with property details; attach the selected documents manually before sending.</p>
                {!editingPropertyId && <p className="mt-1 text-[10px] font-bold text-rose-600 dark:text-rose-400">At least one document is required to submit a new property.</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Property Name / Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Himalayan Haven Homestay"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Property Type
                  </label>
                  <select
                    value={propertyType}
                    onChange={(e: any) => setPropertyType(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  >
                    <option value="Homestay">Homestay</option>
                    <option value="Hotel">Hotel</option>
                    <option value="Resort">Resort</option>
                    <option value="Villa">Villa</option>
                    <option value="Cottage">Cottage</option>
                    <option value="Monthly Room">Monthly Room</option>
                    <option value="PG / Hostel">PG / Hostel</option>
                  </select>
                </div>
              </div>

              {/* AI Generator Description Section */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                    <span>Property Description</span>
                    <span className="text-rose-500">*</span>
                    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${countWords(description) > 150 ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}>
                      {countWords(description)} / 150 words max
                    </span>
                  </label>
                  
                  <button
                    type="button"
                    onClick={handleGenerateAIDescription}
                    disabled={generatingAI}
                    className="text-[11px] bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-sm hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    {generatingAI ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
                    <span>Auto-Write with AI</span>
                  </button>
                </div>

                <textarea
                  rows={4}
                  required
                  placeholder="Describe your homestay, local organic food, mountain views, peaceful atmosphere (Max 150 words)..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Location & Map Coordinates */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">City</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Manali"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">State</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Himachal Pradesh"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Address</label>
                  <input
                    type="text"
                    required
                    placeholder="Old Manali Village"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Latitude & Longitude & Google Map Link */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Latitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={latitude ?? ''}
                    onChange={(e) => setLatitude(e.target.value === '' ? null : (Number.isFinite(parseFloat(e.target.value)) ? parseFloat(e.target.value) : null))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Longitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={longitude ?? ''}
                    onChange={(e) => setLongitude(e.target.value === '' ? null : (Number.isFinite(parseFloat(e.target.value)) ? parseFloat(e.target.value) : null))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Google Maps Link</label>
                  <input
                    type="url"
                    placeholder="https://maps.app.goo.gl/..."
                    value={googleMapUrl}
                    onChange={(e) => setGoogleMapUrl(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Nearby Attractions */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Nearby Attractions (comma separated)
                </label>
                <input
                  type="text"
                  placeholder="Mall Road (1.2 km), Hadimba Temple (2.5 km), Solang Valley (12 km)"
                  value={nearbyAttractions}
                  onChange={(e) => setNearbyAttractions(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Custom Check-In & Out Times */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Custom Check-In Time</label>
                  <input
                    type="text"
                    value={checkInTime}
                    onChange={(e) => setCheckInTime(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Custom Check-Out Time</label>
                  <input
                    type="text"
                    value={checkOutTime}
                    onChange={(e) => setCheckOutTime(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Photo & Video Upload URLs with Real Image File Picker */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                    <span>Hotel / Homestay Gallery Photos</span>
                    <span className="text-[10px] font-extrabold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded-full">
                      {photoUrlsInput.split('\n').filter((s) => s.trim()).length} / 20 Max
                    </span>
                  </label>
                  <div className="flex items-center gap-2">
                    {photoUrlsInput && (
                      <button
                        type="button"
                        onClick={() => setPhotoUrlsInput('')}
                        className="text-[11px] text-rose-600 dark:text-rose-400 font-bold hover:underline"
                      >
                        Clear All
                      </button>
                    )}
                    <label className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs px-3 py-1.5 rounded-xl cursor-pointer shadow-md flex items-center gap-1.5 transition-transform active:scale-95">
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>+ Upload Photos</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={handleFileUpload}
                      />
                    </label>
                  </div>
                </div>

                {/* Quick Presets for Instant Demo Photos */}
                <div className="flex flex-wrap items-center gap-1.5 p-2 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mr-1">Quick Presets:</span>
                  <button
                    type="button"
                    onClick={() => {
                      const presets = [
                        'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
                        'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
                        'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80'
                      ];
                      setPhotoUrlsInput(presets.join('\n'));
                    }}
                    className="text-[10px] bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-2 py-0.5 rounded-lg font-semibold hover:border-emerald-500 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    🌿 Assam Stilt
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const presets = [
                        'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80',
                        'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=800&q=80',
                        'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80'
                      ];
                      setPhotoUrlsInput(presets.join('\n'));
                    }}
                    className="text-[10px] bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-2 py-0.5 rounded-lg font-semibold hover:border-emerald-500 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    🏔️ Mountain View
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const presets = [
                        'https://images.unsplash.com/photo-1587061949409-02df41d5e562?auto=format&fit=crop&w=800&q=80',
                        'https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=800&q=80'
                      ];
                      setPhotoUrlsInput(presets.join('\n'));
                    }}
                    className="text-[10px] bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-2 py-0.5 rounded-lg font-semibold hover:border-emerald-500 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    🏡 Tea Cottage
                  </button>
                </div>

                <textarea
                  rows={3}
                  value={photoUrlsInput}
                  onChange={(e) => setPhotoUrlsInput(e.target.value)}
                  placeholder="Paste photo URLs (one per line) or click '+ Upload Photos' or choose a Quick Preset above..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white font-mono outline-none focus:ring-2 focus:ring-emerald-500"
                />

                {/* Active Upload Progress Indicators */}
                {Object.keys(uploadProgressMap).length > 0 && (
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 rounded-xl border border-emerald-200 dark:border-emerald-800 space-y-2">
                    <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                      <span className="animate-spin inline-block w-3 h-3 border-2 border-emerald-600 border-t-transparent rounded-full" />
                      Uploading photos to Firebase Storage...
                    </p>
                    {Object.entries(uploadProgressMap).map(([fname, progress]) => (
                      <div key={fname} className="space-y-1">
                        <div className="flex justify-between text-[11px] font-medium text-slate-700 dark:text-slate-300">
                          <span className="truncate max-w-[200px]">{fname}</span>
                          <span className="font-bold">{progress}%</span>
                        </div>
                        <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-600 h-full transition-all duration-200"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Live Photo Preview Grid */}
                {photoUrlsInput.split('\n').filter((s) => s.trim().length > 0).length > 0 && (
                  <div className="p-3 bg-slate-100 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700/80">
                    <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-2">
                      Selected Real Property Photos ({photoUrlsInput.split('\n').filter((s) => s.trim().length > 0).length})
                    </p>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {photoUrlsInput
                        .split('\n')
                        .map((s) => s.trim())
                        .filter((s) => s.length > 0)
                        .map((url, idx) => (
                          <div key={idx} className="relative group aspect-video rounded-xl overflow-hidden bg-slate-900 border border-slate-300 dark:border-slate-700">
                            <img src={url} alt={`Property Photo ${idx + 1}`} className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => {
                                const lines = photoUrlsInput.split('\n').map((s) => s.trim()).filter(Boolean);
                                lines.splice(idx, 1);
                                setPhotoUrlsInput(lines.join('\n'));
                              }}
                              className="absolute top-1 right-1 bg-rose-600/90 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-600 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Direct WhatsApp Contact Setup Section */}
              <div className="bg-emerald-50/70 dark:bg-emerald-950/40 p-4 rounded-2xl border border-emerald-300 dark:border-emerald-700/80 space-y-3">
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                    WhatsApp Direct Booking Receiver Settings
                  </h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      WhatsApp Number (with country code e.g. 919876543210) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={ownerWhatsAppInput}
                      onChange={(e) => setOwnerWhatsAppInput(e.target.value)}
                      placeholder="e.g. 919876543210"
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                      Guest booking enquiries will be sent directly to this WhatsApp number.
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Host Calling Mobile Phone
                    </label>
                    <input
                      type="tel"
                      value={ownerPhoneInput}
                      onChange={(e) => setOwnerPhoneInput(e.target.value)}
                      placeholder="e.g. +91 9876543210"
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  10-Second Video Tour URL (Optional)
                </label>
                <input
                  type="url"
                  placeholder="https://assets.mixkit.co/videos/preview/mixkit-cozy-living-room-with-a-fireplace-42998-large.mp4"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white font-mono outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Room Type & Pricing Setup Section (For new or existing listings) */}
              {!editingPropertyId && (
                <div className="bg-emerald-50/60 dark:bg-emerald-950/40 p-4 rounded-2xl border border-emerald-300 dark:border-emerald-700/80 space-y-3">
                  <div className="flex items-center gap-2">
                    <BedDouble className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                      Initial Room Type & Nightly Price Setup
                    </h4>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Room Type Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Traditional Bamboo Stilt (Chang Ghar) Suite"
                      value={roomName}
                      onChange={(e) => setRoomName(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        {propertyType === 'Monthly Room' || propertyType === 'Monthly Rooms'
                          ? 'Rent / Month (₹)'
                          : propertyType === 'PG' || propertyType === 'PG / Hostel'
                          ? 'Rent / Month or Night (₹)'
                          : 'Price / Night (₹)'} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="number"
                        required
                        placeholder={propertyType.includes('Monthly') ? 'Enter monthly rent (e.g. 6000)' : 'Enter your room price'}
                        value={pricePerNight}
                        onChange={(e) => setPricePerNight(e.target.value === '' ? '' : parseInt(e.target.value) || '')}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        {propertyType === 'Monthly Room' || propertyType === 'Monthly Rooms'
                          ? 'Discount Rent / Month (₹)'
                          : 'Discount Price / Night (₹)'}
                      </label>
                      <input
                        type="number"
                        placeholder="Enter discount price (optional)"
                        value={discountPrice}
                        onChange={(e) => setDiscountPrice(e.target.value === '' ? '' : parseInt(e.target.value) || '')}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500 font-bold text-emerald-600 dark:text-emerald-400"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Max Guests</label>
                      <input
                        type="number"
                        value={maxGuests}
                        onChange={(e) => setMaxGuests(e.target.value === '' ? '' : Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Bed Type</label>
                      <input
                        type="text"
                        value={bedType}
                        onChange={(e) => setBedType(e.target.value)}
                        placeholder="e.g. King Bed"
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  <AmenitiesPicker
                    value={roomAmenities}
                    onChange={setRoomAmenities}
                    title="Room & Property Amenities"
                    subtitle="Select provided amenities (AC, Geyser, WiFi, TV, Kettle) or type custom and click '+ Add'"
                  />
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs px-5 py-2.5 rounded-xl hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploadingPhotos || isSavingProperty}
                  className={`font-extrabold text-xs px-6 py-2.5 rounded-xl shadow-md transition-all ${
                    isUploadingPhotos
                      ? 'bg-slate-400 text-white cursor-not-allowed opacity-70'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                  }`}
                >
                  {isUploadingPhotos ? 'Uploading Photos...' : isSavingProperty ? 'Saving Property...' : 'Save Property Listing'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Modal: Manage Room Types & Prices for Property */}
      {editingRoomsPropId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 relative my-8">
            <button
              onClick={() => {
                setEditingRoomsPropId(null);
                setEditingRoomId(null);
              }}
              className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-black text-slate-900 dark:text-white mb-4">
              {editingRoomId ? 'Edit Room Type & Pricing' : 'Add New Room Type & Pricing'}
            </h3>

            <form onSubmit={handleSaveRoomType} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Room Type Name <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Traditional Bamboo Stilt (Chang Ghar) Suite"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                />
              </div>

              {(() => {
                const currentProp = editingRoomsPropId ? store.getPropertyById(editingRoomsPropId) : null;
                const isMonthly = currentProp?.propertyType?.toLowerCase().includes('monthly');
                const isPG = currentProp?.propertyType?.toLowerCase().includes('pg') || currentProp?.propertyType?.toLowerCase().includes('hostel');
                const priceLabel = isMonthly ? 'Rent / Month (₹)' : isPG ? 'Rent / Month or Night (₹)' : 'Original Price / Night (₹)';
                const discLabel = isMonthly ? 'Discount Rent / Month (₹)' : 'Discount Price / Night (₹)';
                return (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        {priceLabel} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="number"
                        required
                        placeholder="Enter your room price or rent"
                        value={pricePerNight}
                        onChange={(e) => setPricePerNight(e.target.value === '' ? '' : parseInt(e.target.value) || '')}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{discLabel}</label>
                      <input
                        type="number"
                        placeholder="Enter discount price (optional)"
                        value={discountPrice}
                        onChange={(e) => setDiscountPrice(e.target.value === '' ? '' : parseInt(e.target.value) || '')}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500 font-bold text-emerald-600 dark:text-emerald-400"
                      />
                    </div>
                  </div>
                );
              })()}

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Max Guests</label>
                  <input
                    type="number"
                    value={maxGuests}
                    onChange={(e) => setMaxGuests(e.target.value === '' ? '' : Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Room Size</label>
                  <input
                    type="text"
                    value={roomSize}
                    onChange={(e) => setRoomSize(e.target.value)}
                    placeholder="e.g. 300 sq.ft."
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Bed Type</label>
                  <input
                    type="text"
                    value={bedType}
                    onChange={(e) => setBedType(e.target.value)}
                    placeholder="e.g. King Bed"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Room Description</label>
                <input
                  type="text"
                  value={roomDescription}
                  onChange={(e) => setRoomDescription(e.target.value)}
                  placeholder="e.g. Authentic wooden stay with tea garden views & hot water..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <AmenitiesPicker
                value={roomAmenities}
                onChange={setRoomAmenities}
                title="Room Amenities"
                subtitle="Select amenities provided in this room or type custom and click '+ Add'"
              />

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingRoomsPropId(null);
                    setEditingRoomId(null);
                  }}
                  className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs px-4 py-2.5 rounded-xl hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl shadow-md"
                >
                  {editingRoomId ? 'Save Room & Price Updates' : 'Add Room & Set Price'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Property Owner Login & Verification Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingAction(null);
        }}
        initialMode="login"
        requiredOwnerId={authRequiredOwnerId}
        targetPropertyTitle={authTargetTitle}
        onSuccessRole={() => {
          setAuthModalOpen(false);
          if (pendingAction) {
            const act = pendingAction;
            setPendingAction(null);
            setTimeout(() => {
              act();
            }, 100);
          }
        }}
      />

    </div>
  );
};
