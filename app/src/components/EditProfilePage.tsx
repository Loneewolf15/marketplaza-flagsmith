import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowLeft, 
  Camera, 
  Upload, 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  Check, 
  AlertCircle, 
  Loader2, 
  ShieldCheck, 
  Lock, 
  Copy, 
  Building2, 
  Sparkles,
  Trash2,
  Info
} from 'lucide-react';
import api from '../services/apiClient';
import { NIGERIAN_STATES_AND_LGAS } from '../data/locations';
import { copyToClipboard } from '../utils/clipboard';
import { compressImage } from '../utils/imageCompressor';
import { renderGoogleButton, GoogleUserData } from '../lib/firebaseAuth';

interface EditProfilePageProps {
  user: {
    id?: string;
    name: string;
    email: string;
    marketplazaId: string;
    avatar: string;
    isVerified: boolean;
    phone?: string;
    location?: string;
    state?: string;
    local_government_area?: string;
    lga?: string;
    bio?: string;
    sellerRole?: 'none' | 'regular' | 'premium';
    isBusinessVerified?: boolean;
    social_provider?: string | null;
    has_password?: boolean;
    has_social_linked?: boolean;
    phone_edit_count?: number;
    can_edit_phone?: boolean;
    phone_edits_remaining?: number;
  } | null;
  onBack: () => void;
  onUpdateUser?: (updated: { 
    name?: string; 
    avatar?: string; 
    phone?: string; 
    location?: string;
    state?: string;
    local_government_area?: string;
    lga?: string;
    phone_edit_count?: number;
    phone_edits_remaining?: number;
    can_edit_phone?: boolean;
    [key: string]: any;
  }) => void;
  onShowToast?: (message: string) => void;
  theme?: 'light' | 'dark';
}

export function EditProfilePage({
  user,
  onBack,
  onUpdateUser,
  onShowToast,
  theme = 'light'
}: EditProfilePageProps) {
  const isDark = theme === 'dark';

  // Form states
  const [displayName, setDisplayName] = useState<string>(user?.name || '');
  const [phone, setPhone] = useState<string>(user?.phone || '');
  const [selectedState, setSelectedState] = useState<string>(user?.state || 'Lagos');
  const [selectedLga, setSelectedLga] = useState<string>(user?.local_government_area || user?.lga || 'Ikeja');
  const [city, setCity] = useState<string>(user?.location || '');
  const [bio, setBio] = useState<string>(user?.bio || '');
  const [dateOfBirth, setDateOfBirth] = useState<string>((user as any)?.date_of_birth || '');
  const [isSavingDob, setIsSavingDob] = useState<boolean>(false);
  const [avatarPreview, setAvatarPreview] = useState<string>(user?.avatar || '');

  // Operation states
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState<boolean>(false);
  const [saveSuccessNotice, setSaveSuccessNotice] = useState<string | null>(null);
  const [saveErrorNotice, setSaveErrorNotice] = useState<string | null>(null);
  const [hasCopiedId, setHasCopiedId] = useState<boolean>(false);

  // Security & Sign-In linking states
  const [hasPassword, setHasPassword] = useState<boolean>(
    user?.has_password ?? !user?.social_provider
  );
  const [linkedProvider, setLinkedProvider] = useState<string | null>(
    user?.social_provider ?? null
  );
  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState<boolean>(false);
  const [isLinkingOAuth, setIsLinkingOAuth] = useState<boolean>(false);
  const [securityNotice, setSecurityNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const googleLinkBtnRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    api.auth.getUser().then((res) => {
      if (!active || !res?.status) return;
      const freshUser = res?.data?.user || res?.data;
      if (freshUser) {
        if (typeof freshUser.has_password === 'boolean') {
          setHasPassword(freshUser.has_password);
        }
        if ('social_provider' in freshUser) {
          setLinkedProvider(freshUser.social_provider || null);
        }
        if (freshUser.date_of_birth) {
          setDateOfBirth(freshUser.date_of_birth);
        }
      }
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!googleLinkBtnRef.current) return;
    const cleanup = renderGoogleButton(
      googleLinkBtnRef.current,
      async (googleUser: GoogleUserData) => {
        setIsLinkingOAuth(true);
        setSecurityNotice(null);
        try {
          const res = await api.auth.linkSocialAccount({
            provider: 'google',
            id_token: googleUser.idToken,
            access_token: googleUser.accessToken,
            social_id: googleUser.uid,
            email: googleUser.email,
            name: googleUser.name
          });
          if (res?.status) {
            setLinkedProvider('google');
            onUpdateUser?.({ social_provider: 'google', has_social_linked: true });
            setSecurityNotice({ type: 'success', message: 'Google account linked successfully.' });
            onShowToast?.('Google account linked successfully.');
          } else {
            setSecurityNotice({ type: 'error', message: res?.message || 'Failed to link Google account.' });
          }
        } catch (err: any) {
          setSecurityNotice({ type: 'error', message: err?.message || 'Failed to link Google account.' });
        } finally {
          setIsLinkingOAuth(false);
        }
      },
      { theme: isDark ? 'filled_black' : 'outline', size: 'medium', text: 'continue_with', shape: 'rectangular' }
    );
    return cleanup;
  }, [isDark, linkedProvider]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityNotice(null);
    if (hasPassword && !currentPassword) {
      setSecurityNotice({ type: 'error', message: 'Please enter your current password.' });
      return;
    }
    if (newPassword.length < 8) {
      setSecurityNotice({ type: 'error', message: 'New password must be at least 8 characters long.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setSecurityNotice({ type: 'error', message: 'New passwords do not match.' });
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const res = await api.auth.changePassword(hasPassword ? currentPassword : '', newPassword, confirmPassword);
      if (res?.status) {
        setHasPassword(true);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        onUpdateUser?.({ has_password: true });
        setSecurityNotice({
          type: 'success',
          message: hasPassword ? 'Password updated successfully.' : 'Password linked to your account. You can now sign in with email and password.'
        });
        onShowToast?.(hasPassword ? 'Password updated successfully.' : 'Password linked to your account.');
      } else {
        setSecurityNotice({ type: 'error', message: res?.message || 'Failed to update password.' });
      }
    } catch (err: any) {
      setSecurityNotice({ type: 'error', message: err?.message || 'Failed to update password.' });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleLinkApple = async () => {
    setSecurityNotice(null);
    const AppleID = typeof window !== 'undefined' ? (window as any).AppleID : undefined;
    if (!AppleID?.auth) {
      setSecurityNotice({ type: 'error', message: 'Apple Sign-In SDK is not available in this browser.' });
      return;
    }
    setIsLinkingOAuth(true);
    try {
      const data = await AppleID.auth.signIn();
      const idToken = data?.authorization?.id_token;
      const res = await api.auth.linkSocialAccount({ provider: 'apple', id_token: idToken });
      if (res?.status) {
        setLinkedProvider('apple');
        onUpdateUser?.({ social_provider: 'apple', has_social_linked: true });
        setSecurityNotice({ type: 'success', message: 'Apple account linked successfully.' });
      } else {
        setSecurityNotice({ type: 'error', message: res?.message || 'Failed to link Apple account.' });
      }
    } catch (err: any) {
      setSecurityNotice({ type: 'error', message: err?.message || 'Apple linking cancelled or failed.' });
    } finally {
      setIsLinkingOAuth(false);
    }
  };

  const handleLinkFacebook = () => {
    setSecurityNotice(null);
    const FB = typeof window !== 'undefined' ? (window as any).FB : undefined;
    if (!FB) {
      setSecurityNotice({ type: 'error', message: 'Facebook SDK is not available in this browser.' });
      return;
    }
    setIsLinkingOAuth(true);
    FB.login(async (response: any) => {
      try {
        if (!response?.authResponse?.accessToken) {
          setSecurityNotice({ type: 'error', message: 'Facebook authorization was cancelled.' });
          return;
        }
        const res = await api.auth.linkSocialAccount({
          provider: 'facebook',
          access_token: response.authResponse.accessToken
        });
        if (res?.status) {
          setLinkedProvider('facebook');
          onUpdateUser?.({ social_provider: 'facebook', has_social_linked: true });
          setSecurityNotice({ type: 'success', message: 'Facebook account linked successfully.' });
        } else {
          setSecurityNotice({ type: 'error', message: res?.message || 'Failed to link Facebook account.' });
        }
      } catch (err: any) {
        setSecurityNotice({ type: 'error', message: err?.message || 'Failed to link Facebook account.' });
      } finally {
        setIsLinkingOAuth(false);
      }
    }, { scope: 'email,public_profile' });
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  const isSocialAccount = Boolean((user as any)?.social_provider);

  // Phone edit authorization rules:
  // Both email/password users and social login users can edit/set their phone number up to 2 times.
  const phoneEditCount = (user as any)?.phone_edit_count ?? 0;
  const canEditPhoneBackend = (user as any)?.can_edit_phone;
  const phoneEditsRemaining = (user as any)?.phone_edits_remaining !== undefined 
    ? (user as any).phone_edits_remaining 
    : Math.max(0, 2 - phoneEditCount);
  const isPhoneEditable = canEditPhoneBackend !== undefined
    ? Boolean(canEditPhoneBackend)
    : phoneEditsRemaining > 0;

  // Sync state on user prop update
  useEffect(() => {
    if (user) {
      if (user.name) setDisplayName(user.name);
      if (user.avatar) setAvatarPreview(user.avatar);
      if (user.phone) setPhone(user.phone);
      if (user.state) setSelectedState(user.state);
      if (user.local_government_area || user.lga) setSelectedLga(user.local_government_area || user.lga || '');
      if (user.location) setCity(user.location);
      if (user.bio) setBio(user.bio);
    }
  }, [user]);

  // Parse location into State and LGA if available
  useEffect(() => {
    if (user?.location && !user?.state) {
      const parts = user.location.split(',').map(s => s.trim());
      if (parts.length >= 2) {
        const foundState = NIGERIAN_STATES_AND_LGAS.find(
          s => s.state.toLowerCase() === parts[1].toLowerCase()
        );
        if (foundState) {
          setSelectedState(foundState.state);
          setSelectedLga(parts[0]);
          return;
        }
      }
      const matched = NIGERIAN_STATES_AND_LGAS.find(
        s => s.state.toLowerCase() === user.location!.toLowerCase()
      );
      if (matched) {
        setSelectedState(matched.state);
      }
    }
  }, [user?.location, user?.state]);

  // Get available LGAs for selected state
  const currentLgas = React.useMemo(() => {
    const found = NIGERIAN_STATES_AND_LGAS.find(s => s.state === selectedState);
    return found ? found.lgas : [];
  }, [selectedState]);

  const handleStateChange = (stateName: string) => {
    setSelectedState(stateName);
    const found = NIGERIAN_STATES_AND_LGAS.find(s => s.state === stateName);
    if (found && found.lgas.length > 0) {
      setSelectedLga(found.lgas[0]);
    } else {
      setSelectedLga('');
    }
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setSaveErrorNotice('Please select a valid image file (PNG, JPG, or WEBP).');
      return;
    }

    setSaveErrorNotice(null);
    setIsUploadingPhoto(true);

    try {
      const base64Uri = await compressImage(file, 800, 0.85);
      if (!base64Uri) {
        throw new Error('Could not process selected image.');
      }
      setAvatarPreview(base64Uri);

      const res = await api.post('/users/updateProfile', {
        profile_pic_url: base64Uri
      });

      if (res.status) {
        const finalUrl = res.data?.profile_pic_url || base64Uri;
        if (onUpdateUser) onUpdateUser({ avatar: finalUrl });
        if (onShowToast) onShowToast('Profile photo updated successfully');
      }
    } catch (err: any) {
      setSaveErrorNotice(err?.response?.data?.message || err?.message || 'Failed to update photo on server.');
    } finally {
      setIsUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemovePhoto = async () => {
    const defaultInitialsAvatar = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(displayName || 'User')}`;
    setAvatarPreview(defaultInitialsAvatar);
    try {
      setIsUploadingPhoto(true);
      const res = await api.post('/users/updateProfile', {
        profile_pic_url: defaultInitialsAvatar
      });
      if (res.status) {
        if (onUpdateUser) onUpdateUser({ avatar: defaultInitialsAvatar });
        if (onShowToast) onShowToast('Profile photo reset to default');
      }
    } catch {
      if (onShowToast) onShowToast('Failed to reset profile photo');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleCopyId = () => {
    const idToCopy = user?.marketplazaId || user?.id || '';
    if (!idToCopy) return;
    copyToClipboard(idToCopy);
    setHasCopiedId(true);
    if (onShowToast) onShowToast('Account ID copied to clipboard');
    setTimeout(() => setHasCopiedId(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveErrorNotice(null);
    setSaveSuccessNotice(null);

    const trimmedName = displayName.trim();
    if (!trimmedName) {
      setSaveErrorNotice('Please enter your full name or public display name.');
      return;
    }

    const trimmedCity = city.trim();
    const locationVal = trimmedCity || (selectedLga ? `${selectedLga}, ${selectedState}` : selectedState);

    setIsSaving(true);
    try {
      const payload: any = {
        name: trimmedName,
        state: selectedState,
        local_government_area: selectedLga,
        lga: selectedLga,
        location: locationVal,
        profile_pic_url: avatarPreview,
        bio: bio.trim()
      };

      if (isPhoneEditable && phone.trim()) {
        payload.phone = phone.trim();
      }

      const res = await api.post('/users/updateProfile', payload);

      if (res.status) {
        const finalUrl = res.data?.profile_pic_url || avatarPreview;
        const newPhone = isPhoneEditable && phone.trim() ? phone.trim() : (user?.phone || '');
        const newEditCount = res.data?.phone_edit_count !== undefined ? res.data.phone_edit_count : phoneEditCount;
        const newRemaining = res.data?.phone_edits_remaining !== undefined ? res.data.phone_edits_remaining : Math.max(0, 2 - newEditCount);
        const newCanEdit = res.data?.can_edit_phone !== undefined ? res.data.can_edit_phone : (newRemaining > 0);

        if (onUpdateUser) {
          onUpdateUser({
            name: trimmedName,
            avatar: finalUrl,
            phone: newPhone,
            location: locationVal,
            state: selectedState,
            local_government_area: selectedLga,
            lga: selectedLga,
            bio: bio.trim(),
            phone_edit_count: newEditCount,
            phone_edits_remaining: newRemaining,
            can_edit_phone: newCanEdit
          });
        }
        setSaveSuccessNotice('Profile details saved successfully.');
        if (onShowToast) onShowToast('Profile details updated successfully');
        
        // Return to profile hub after short delay
        setTimeout(() => {
          onBack();
        }, 700);
      } else {
        const errMsg = res.message || 'Unable to update profile. Please try again.';
        setSaveErrorNotice(errMsg);
        if (onShowToast) onShowToast(errMsg);
      }
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.message || 'Network error saving profile to server.';
      setSaveErrorNotice(errMsg);
      if (onShowToast) onShowToast(errMsg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className={`flex-1 h-full w-full flex flex-col overflow-y-auto overflow-x-hidden transition-colors duration-300 ${
      isDark ? 'bg-[#0e0e11] text-white' : 'bg-slate-50 text-slate-900'
    }`}>
      {/* Sticky Top Navigation Bar */}
      <header className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors ${
        isDark ? 'bg-[#121216]/95 border-neutral-800' : 'bg-white/95 border-slate-200 shadow-2xs'
      }`}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className={`p-2 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                isDark 
                  ? 'bg-neutral-850 hover:bg-neutral-800 border-neutral-700 text-neutral-300 hover:text-white' 
                  : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700 hover:text-black shadow-2xs'
              }`}
              title="Return to Profile Hub"
              aria-label="Back to Profile"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="font-display font-extrabold text-base sm:text-lg leading-tight">
                Edit Profile
              </h1>
              <p className={`text-[11px] font-medium ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                Manage your public identity, display name, and photo
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              className={`hidden sm:inline-flex px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                isDark 
                  ? 'border-neutral-700 text-neutral-300 hover:bg-neutral-800' 
                  : 'border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSaving || !displayName.trim()}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#FF6B00] hover:bg-orange-600 text-white flex items-center gap-1.5 shadow-md transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-orange-500/20"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Page Content Body */}
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-6 space-y-6">
        {/* Status Notices */}
        {saveSuccessNotice && (
          <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-xs font-medium flex items-center gap-2.5 shadow-2xs animate-in fade-in">
            <Check className="w-4 h-4 shrink-0 stroke-[2.5]" />
            <span>{saveSuccessNotice}</span>
          </div>
        )}

        {saveErrorNotice && (
          <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-500 text-xs font-medium flex items-center gap-2.5 shadow-2xs animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{saveErrorNotice}</span>
          </div>
        )}

        {/* Hidden Device Photo Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handlePhotoSelect}
          className="hidden"
        />

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Card 1: Avatar & Profile Picture */}
          <section className={`border rounded-2xl p-5 sm:p-6 transition-colors shadow-2xs ${
            isDark ? 'bg-[#15151a] border-neutral-800' : 'bg-white border-slate-200'
          }`}>
            <div className="border-b pb-3.5 mb-5 flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-sm uppercase tracking-wider">
                  Profile Photo
                </h2>
                <p className={`text-[11px] ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                  Your avatar is visible to market traders, buyers, and sellers across Africa.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-sky-500 bg-sky-500/10 px-2 py-0.5 rounded-full border border-sky-500/20">
                  Unlimited Edits
                </span>
                <span className="text-[10px] font-bold text-[#FF6B00] bg-orange-100 dark:bg-orange-950/60 px-2 py-0.5 rounded-full">
                  Publicly Visible
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
              {/* Photo Display with Camera Trigger */}
              <div className="relative group shrink-0">
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden bg-neutral-200 border-3 border-[#FF6B00]/40 p-0.5 shadow-md relative cursor-pointer hover:opacity-90 transition-all"
                  title="Click to choose a new photo"
                >
                  <img
                    src={avatarPreview || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80'}
                    alt="Profile Avatar"
                    className="w-full h-full object-cover rounded-full"
                  />
                  {isUploadingPhoto ? (
                    <div className="absolute inset-0 bg-black/60 rounded-full flex flex-col items-center justify-center text-white">
                      <Loader2 className="w-6 h-6 animate-spin mb-1 text-[#FF6B00]" />
                      <span className="text-[9px] font-bold">Saving...</span>
                    </div>
                  ) : (
                    <div className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white">
                      <Camera className="w-6 h-6 mb-1" />
                      <span className="text-[9px] font-bold">Change</span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-0 right-0 p-2 bg-[#FF6B00] hover:bg-orange-600 text-white rounded-full shadow-lg border-2 border-white dark:border-[#15151a] cursor-pointer transition-transform hover:scale-110 active:scale-95"
                  title="Upload profile photo"
                  aria-label="Upload profile photo"
                >
                  <Camera className="w-4 h-4" />
                </button>
              </div>

              {/* Photo Actions & Guidelines */}
              <div className="flex-1 text-center sm:text-left space-y-3">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploadingPhoto}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-[#FF6B00] hover:bg-orange-600 text-white flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload New Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    disabled={isUploadingPhoto}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                      isDark 
                        ? 'border-neutral-700 text-neutral-300 hover:bg-neutral-800 hover:text-red-400' 
                        : 'border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-red-600'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                </div>
                <p className={`text-[11px] leading-relaxed ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                  Supported formats: PNG, JPG, JPEG, WEBP. Maximum file size: 10MB. 
                  Square dimensions recommended for the best display on profile cards and storefronts.
                </p>
              </div>
            </div>
          </section>

          {/* Card 2: Personal Information, Identity & Location */}
          <section className={`border rounded-2xl p-5 sm:p-6 transition-colors shadow-2xs space-y-4 ${
            isDark ? 'bg-[#15151a] border-neutral-800' : 'bg-white border-slate-200'
          }`}>
            <div className="border-b pb-3.5 flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-sm uppercase tracking-wider">
                  Personal Information
                </h2>
                <p className={`text-[11px] ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                  Details associated with your Marketplaza account, identity, and trading location.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Full Name / Display Name */}
              <div className="space-y-1.5 sm:col-span-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider block text-neutral-400">
                    Full Display Name <span className="text-red-500">*</span>
                  </label>
                  <span className="text-[10px] font-bold text-sky-500 bg-sky-500/10 px-1.5 py-0.5 rounded-md border border-sky-500/20">
                    Unlimited Edits
                  </span>
                </div>
                <div className="relative">
                  <User className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                    placeholder="e.g. Amina Bello or Alhaji Trade Stores"
                    className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-colors outline-none ${
                      isDark 
                        ? 'bg-neutral-900 border-neutral-700 text-white focus:border-[#FF6B00]' 
                        : 'bg-slate-50 border-slate-200 text-black focus:border-[#FF6B00]'
                    }`}
                  />
                </div>
                <p className={`text-[10px] ${isDark ? 'text-neutral-500' : 'text-slate-400'}`}>
                  This is the primary name shown on your listings, messages, orders, and public profile.
                </p>
              </div>

              {/* Phone Number */}
              <div className="space-y-1.5 sm:col-span-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider block text-neutral-400">
                    Phone Number
                  </label>
                  {isPhoneEditable ? (
                    <span className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      {phoneEditsRemaining} of 2 edit{phoneEditsRemaining === 1 ? '' : 's'} remaining
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-red-500 bg-red-500/10 px-2 py-0.5 rounded-full flex items-center gap-1 border border-red-500/20">
                      <Lock className="w-2.5 h-2.5" />
                      Edit limit reached (2/2)
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Phone className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    disabled={!isPhoneEditable}
                    readOnly={!isPhoneEditable}
                    placeholder="e.g. 08012345678 or +234 801 234 5678"
                    className={`w-full pl-10 pr-9 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-colors outline-none ${
                      !isPhoneEditable
                        ? (isDark ? 'bg-neutral-900/60 border-neutral-800 text-neutral-400 cursor-not-allowed opacity-80' : 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed opacity-80')
                        : (isDark ? 'bg-neutral-900 border-neutral-700 text-white focus:border-[#FF6B00]' : 'bg-slate-50 border-slate-200 text-black focus:border-[#FF6B00]')
                    }`}
                  />
                  {!isPhoneEditable && (
                    <Lock className="w-3.5 h-3.5 text-neutral-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  )}
                </div>
                <p className={`text-[10px] ${isDark ? 'text-neutral-500' : 'text-slate-400'}`}>
                  {isPhoneEditable
                    ? 'Users can edit or add their phone number up to 2 times for account and transaction security.'
                    : 'You have reached your limit of 2 phone number edits. Contact support if you need further updates.'}
                </p>
              </div>

              {/* Nigerian State */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider block text-neutral-400">
                    State
                  </label>
                  <span className="text-[10px] font-bold text-sky-500 bg-sky-500/10 px-1.5 py-0.5 rounded-md border border-sky-500/20">
                    Unlimited Edits
                  </span>
                </div>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <select
                    value={selectedState}
                    onChange={(e) => handleStateChange(e.target.value)}
                    className={`w-full pl-10 pr-8 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-colors outline-none cursor-pointer appearance-none ${
                      isDark 
                        ? 'bg-neutral-900 border-neutral-700 text-white focus:border-[#FF6B00]' 
                        : 'bg-slate-50 border-slate-200 text-black focus:border-[#FF6B00]'
                    }`}
                  >
                    {NIGERIAN_STATES_AND_LGAS.map((st) => (
                      <option key={st.state} value={st.state}>
                        {st.state}
                      </option>
                    ))}
                  </select>
                </div>
                <p className={`text-[10px] ${isDark ? 'text-neutral-500' : 'text-slate-400'}`}>
                  Nigerian state where you operate or trade.
                </p>
              </div>

              {/* Nigerian LGA */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider block text-neutral-400">
                    Local Government Area (LGA)
                  </label>
                  <span className="text-[10px] font-bold text-sky-500 bg-sky-500/10 px-1.5 py-0.5 rounded-md border border-sky-500/20">
                    Unlimited Edits
                  </span>
                </div>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <select
                    value={selectedLga}
                    onChange={(e) => setSelectedLga(e.target.value)}
                    className={`w-full pl-10 pr-8 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-colors outline-none cursor-pointer appearance-none ${
                      isDark 
                        ? 'bg-neutral-900 border-neutral-700 text-white focus:border-[#FF6B00]' 
                        : 'bg-slate-50 border-slate-200 text-black focus:border-[#FF6B00]'
                    }`}
                  >
                    {currentLgas.map((lg) => (
                      <option key={lg} value={lg}>
                        {lg}
                      </option>
                    ))}
                  </select>
                </div>
                <p className={`text-[10px] ${isDark ? 'text-neutral-500' : 'text-slate-400'}`}>
                  Local government jurisdiction within {selectedState}.
                </p>
              </div>

              {/* City / Trading Location (Maps to initkey_rid.location) */}
              <div className="space-y-1.5 sm:col-span-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider block text-neutral-400">
                    City / Trading Location
                  </label>
                  <span className="text-[10px] font-bold text-sky-500 bg-sky-500/10 px-1.5 py-0.5 rounded-md border border-sky-500/20">
                    Unlimited Edits
                  </span>
                </div>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Ikeja, Alaba, Trade Fair, or Lekki"
                    className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-colors outline-none ${
                      isDark 
                        ? 'bg-neutral-900 border-neutral-700 text-white focus:border-[#FF6B00]' 
                        : 'bg-slate-50 border-slate-200 text-black focus:border-[#FF6B00]'
                    }`}
                  />
                </div>
                <p className={`text-[10px] ${isDark ? 'text-neutral-500' : 'text-slate-400'}`}>
                  Your specific town, market hub, or commercial trading district. Maps directly to your account location.
                </p>
              </div>

              {/* Email Address (Read-only) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider block text-neutral-400">
                    Email Address
                  </label>
                  <span className="text-[10px] font-bold text-emerald-500 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    Verified
                  </span>
                </div>
                <div className="relative">
                  <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={user?.email || ''}
                    disabled
                    readOnly
                    className={`w-full pl-10 pr-9 py-2.5 rounded-xl text-xs sm:text-sm font-medium border opacity-80 cursor-not-allowed ${
                      isDark 
                        ? 'bg-neutral-900/60 border-neutral-800 text-neutral-300' 
                        : 'bg-slate-100 border-slate-200 text-slate-600'
                    }`}
                  />
                  <Lock className="w-3.5 h-3.5 text-neutral-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                </div>
                <p className={`text-[10px] ${isDark ? 'text-neutral-500' : 'text-slate-400'}`}>
                  Email cannot be modified directly as it is bound to your authentication security credential.
                </p>
              </div>

              {/* Account ID (Read-only with Copy) */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider block text-neutral-400">
                  Marketplaza Account ID
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-xs text-neutral-400 font-bold">
                    #
                  </span>
                  <input
                    type="text"
                    value={user?.marketplazaId || user?.id || 'MP-USER'}
                    disabled
                    readOnly
                    className={`w-full pl-8 pr-10 py-2.5 rounded-xl text-xs sm:text-sm font-mono font-bold border opacity-80 cursor-default ${
                      isDark 
                        ? 'bg-neutral-900/60 border-neutral-800 text-neutral-300' 
                        : 'bg-slate-100 border-slate-200 text-slate-600'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={handleCopyId}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-[#FF6B00] rounded-md transition-colors cursor-pointer"
                    title="Copy Account ID"
                  >
                    {hasCopiedId ? (
                      <Check className="w-4 h-4 text-emerald-500 stroke-[2.5]" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
                <p className={`text-[10px] ${isDark ? 'text-neutral-500' : 'text-slate-400'}`}>
                  Unique digital identifier for direct referral attribution and escrow resolution.
                </p>
              </div>

              {/* Date of Birth (18+ Referral Monetization Verification) */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-bold uppercase tracking-wider block">
                  Date of Birth (18+ Verification)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    max={new Date().toISOString().split('T')[0]}
                    className={`flex-1 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium border outline-none ${
                      isDark
                        ? 'bg-neutral-900 border-neutral-700 text-white focus:border-[#FF6B00]'
                        : 'bg-slate-50 border-slate-200 text-black focus:border-[#FF6B00]'
                    }`}
                  />
                  <button
                    type="button"
                    disabled={isSavingDob || !dateOfBirth}
                    onClick={async () => {
                      setIsSavingDob(true);
                      try {
                        const res = await api.auth.updateDateOfBirth(dateOfBirth);
                        if (res?.status) {
                          onUpdateUser?.({ date_of_birth: dateOfBirth });
                          onShowToast?.('Date of birth saved.');
                        } else {
                          onShowToast?.(res?.message || 'Failed to save date of birth.');
                        }
                      } catch (err: any) {
                        onShowToast?.(err?.message || 'Failed to save date of birth.');
                      } finally {
                        setIsSavingDob(false);
                      }
                    }}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#FF6B00] hover:bg-orange-600 text-white transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isSavingDob ? 'Saving...' : 'Save Age / DOB'}
                  </button>
                </div>
                <p className={`text-[10px] ${isDark ? 'text-neutral-500' : 'text-slate-400'}`}>
                  Required to unlock referral commission monetization (must be at least 18 years old).
                </p>
              </div>
            </div>
          </section>

          {/* Card 4: Bio & Storefront Description */}
          <section className={`border rounded-2xl p-5 sm:p-6 transition-colors shadow-2xs space-y-4 ${
            isDark ? 'bg-[#15151a] border-neutral-800' : 'bg-white border-slate-200'
          }`}>
            <div className="border-b pb-3.5 flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-sm uppercase tracking-wider">
                  About You / Bio
                </h2>
                <p className={`text-[11px] ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                  Tell customers about your brand, physical market shop, or what products you offer.
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={3}
                placeholder="e.g. Verified trader at Balogun Market specializing in original Italian shoes, fabrics, and accessories. Fast nationwide dispatch with escrow protection."
                className={`w-full p-3.5 rounded-xl text-xs sm:text-sm font-medium border transition-colors outline-none resize-none ${
                  isDark 
                    ? 'bg-neutral-900 border-neutral-700 text-white focus:border-[#FF6B00]' 
                    : 'bg-slate-50 border-slate-200 text-black focus:border-[#FF6B00]'
                }`}
              />
            </div>
          </section>

          {/* Bottom Action Footer */}
          <div className="pt-2 flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pb-2">
            <button
              type="button"
              onClick={onBack}
              className={`w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer text-center ${
                isDark 
                  ? 'border-neutral-700 text-neutral-300 hover:bg-neutral-800' 
                  : 'border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || !displayName.trim()}
              className="w-full sm:w-auto px-8 py-2.5 rounded-xl text-xs font-bold bg-[#FF6B00] hover:bg-orange-600 text-white flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving Changes...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>Save Profile Details</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Card 5: Security & Sign-In Methods (Link Password & OAuth) */}
        <section className={`mt-6 mb-28 sm:mb-24 border rounded-2xl p-5 sm:p-6 transition-colors shadow-2xs space-y-5 ${
          isDark ? 'bg-[#15151a] border-neutral-800' : 'bg-white border-slate-200'
        }`}>
          <div className="border-b pb-3.5 flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-sm uppercase tracking-wider flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#FF6B00]" />
                <span>Security &amp; Sign-In Methods</span>
              </h2>
              <p className={`text-[11px] mt-0.5 ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                Link a password to OAuth accounts or connect Google, Apple, or Facebook to your password-protected account.
              </p>
            </div>
          </div>

          {securityNotice && (
            <div className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              securityNotice.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-500'
            }`}>
              {securityNotice.type === 'success' ? (
                <Check className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{securityNotice.message}</span>
            </div>
          )}

          {/* Password Setup / Change */}
          <form onSubmit={handlePasswordSubmit} className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider">
                {hasPassword ? 'Change Account Password' : 'Set Account Password'}
              </h3>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                hasPassword
                  ? 'bg-emerald-500/10 text-emerald-500'
                  : 'bg-amber-500/10 text-amber-500'
              }`}>
                {hasPassword ? 'Password Enabled' : 'No Password Set'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {hasPassword && (
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Current password"
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm border outline-none ${
                    isDark
                      ? 'bg-neutral-900 border-neutral-700 text-white focus:border-[#FF6B00]'
                      : 'bg-slate-50 border-slate-200 text-black focus:border-[#FF6B00]'
                  }`}
                />
              )}
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 8 chars)"
                className={`w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm border outline-none ${
                  isDark
                    ? 'bg-neutral-900 border-neutral-700 text-white focus:border-[#FF6B00]'
                    : 'bg-slate-50 border-slate-200 text-black focus:border-[#FF6B00]'
                }`}
              />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className={`w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm border outline-none ${
                  isDark
                    ? 'bg-neutral-900 border-neutral-700 text-white focus:border-[#FF6B00]'
                    : 'bg-slate-50 border-slate-200 text-black focus:border-[#FF6B00]'
                }`}
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isUpdatingPassword}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-[#FF6B00] hover:bg-orange-600 text-white flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                {isUpdatingPassword ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>{hasPassword ? 'Update Password' : 'Link Password to Account'}</span>
                )}
              </button>
            </div>
          </form>

          {/* OAuth Provider Linking */}
          <div className="pt-4 border-t border-neutral-800/40 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider">
                Linked OAuth Providers
              </h3>
              {linkedProvider && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 capitalize">
                  Connected: {linkedProvider}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div ref={googleLinkBtnRef} className={isLinkingOAuth ? 'opacity-50 pointer-events-none' : ''} />
              <button
                type="button"
                onClick={handleLinkApple}
                disabled={isLinkingOAuth}
                className={`px-4 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer disabled:opacity-50 ${
                  isDark
                    ? 'bg-neutral-900 border-neutral-700 text-white hover:bg-neutral-800'
                    : 'bg-slate-900 border-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                {linkedProvider === 'apple' ? 'Relink Apple' : 'Link Apple'}
              </button>
              <button
                type="button"
                onClick={handleLinkFacebook}
                disabled={isLinkingOAuth}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-[#1877F2] hover:bg-[#166FE5] text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                {linkedProvider === 'facebook' ? 'Relink Facebook' : 'Link Facebook'}
              </button>
            </div>
          </div>
        </section>

        {/* Data Export & Bot Linking */}
        <section className={`rounded-2xl border p-5 space-y-4 ${
          isDark ? 'bg-[#141418] border-neutral-800' : 'bg-white border-neutral-200'
        }`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black">Data Exports &amp; Messaging Bot</h3>
              <p className={`text-xs ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                Request your Marketplaza account/transaction exports or link WhatsApp/Telegram alerts.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(['user_data', 'transactions', 'payments'] as const).map((expType) => (
                <button
                  key={expType}
                  type="button"
                  onClick={async () => {
                    try {
                      const res: any = await api.exports.create({ type: expType, format: 'csv' });
                      setSecurityNotice({
                        type: res?.status ? 'success' : 'error',
                        message: res?.message || `Export (${expType}) requested.`,
                      });
                    } catch (err: any) {
                      setSecurityNotice({ type: 'error', message: err?.message || 'Export request failed.' });
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                    isDark ? 'border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-200' : 'border-neutral-300 bg-neutral-50 hover:bg-neutral-100 text-neutral-800'
                  }`}
                >
                  Export {expType.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-neutral-800/40 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                try {
                  const res: any = await api.bots.linkAccount({
                    channel: 'whatsapp',
                    chat_id: (user?.phone || user?.email || 'web').toString(),
                    identifier: (user?.email || user?.phone || '').toString(),
                  });
                  setSecurityNotice({
                    type: res?.status ? 'success' : 'error',
                    message: res?.message || 'WhatsApp bot verification OTP dispatched.',
                  });
                } catch (err: any) {
                  setSecurityNotice({ type: 'error', message: err?.message || 'Could not initiate bot link.' });
                }
              }}
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
            >
              Link WhatsApp Commerce Bot
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  const res: any = await api.socialPublishing.metaStatus();
                  setSecurityNotice({
                    type: 'success',
                    message: res?.data?.is_connected
                      ? `Meta Page connected: ${res?.data?.facebook?.page_name || 'Active'}`
                      : 'Meta Page not connected yet. Connect it in Seller Studio, in the listing form.',
                  });
                } catch {
                  setSecurityNotice({ type: 'error', message: 'Unable to check Meta publishing status.' });
                }
              }}
              className={`px-3.5 py-2 rounded-lg border text-xs font-bold cursor-pointer ${
                isDark ? 'border-neutral-700 hover:bg-neutral-800 text-neutral-200' : 'border-neutral-300 hover:bg-neutral-100 text-neutral-800'
              }`}
            >
              Check Meta Publishing Status
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

export default EditProfilePage;
