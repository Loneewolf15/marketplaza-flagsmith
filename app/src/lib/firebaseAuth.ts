import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup, 
  signInWithCredential,
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged, 
  User 
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

/**
 * Marketplaza custom branding configuration for Firebase & Google OAuth.
 * Enforces MARKETPLAZA naming, theming, and parameters across authentication views.
 */
export interface MarketplazaBrandingConfig {
  appName: string;
  displayName: string;
  tagline: string;
  brandColor: string;
  authDomain: string;
  customParameters: Record<string, string>;
}

export const MARKETPLAZA_BRANDING: MarketplazaBrandingConfig = {
  appName: 'MARKETPLAZA',
  displayName: 'MARKETPLAZA',
  tagline: 'The marketplace that pays daily',
  brandColor: '#FF6B00',
  authDomain: firebaseConfig.authDomain,
  customParameters: {
    prompt: 'select_account',
    hl: 'en',
    include_granted_scopes: 'true',
  },
};

// Ensure active browser tab and window title consistently displays the MARKETPLAZA brand
if (typeof document !== 'undefined') {
  if (document.title !== MARKETPLAZA_BRANDING.appName) {
    document.title = MARKETPLAZA_BRANDING.appName;
  }
}

// Initialize Firebase client
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);

// Use client's locale for localized authentic Google identity flows
auth.useDeviceLanguage();

/**
 * Creates and configures a GoogleAuthProvider instance with MARKETPLAZA custom branding parameters.
 */
export function createBrandedGoogleProvider(customParamsOverrides?: Record<string, string>): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.addScope('openid');
  provider.addScope('https://www.googleapis.com/auth/userinfo.email');
  provider.addScope('https://www.googleapis.com/auth/userinfo.profile');

  provider.setCustomParameters({
    ...MARKETPLAZA_BRANDING.customParameters,
    ...(customParamsOverrides || {}),
  });

  return provider;
}

// Default branded provider instance
export const googleProvider = createBrandedGoogleProvider();

export interface GoogleUserData {
  email: string;
  name: string;
  photoURL: string | null;
  uid: string;
  idToken?: string;
  accessToken?: string;
}

/**
 * Decodes Google Identity Services (GIS) ID Token (JWT) to extract authentic user profile.
 */
export function decodeGoogleJwt(token: string): {
  email: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
  sub: string;
  email_verified?: boolean;
} | null {
  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (err) {
    console.warn('Unable to decode Google JWT:', err);
    return null;
  }
}

/**
 * Detects if FedCM (Federated Credential Management API) is supported and permitted in the current document context.
 * In embedded iframes without 'identity-credentials-get' policy, FedCM will reject with NotAllowedError.
 */
export function isFedCmSupported(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    if (window.self !== window.top) {
      const doc = document as any;
      if (doc.permissionsPolicy && typeof doc.permissionsPolicy.allowsFeature === 'function') {
        return doc.permissionsPolicy.allowsFeature('identity-credentials-get');
      }
      if (doc.featurePolicy && typeof doc.featurePolicy.allowsFeature === 'function') {
        return doc.featurePolicy.allowsFeature('identity-credentials-get');
      }
      return false;
    }
    return true;
  } catch (e) {
    return false;
  }
}

// Singleton guard to ensure google.accounts.id.initialize is only called once per session
let isGoogleGsiInitialized = false;

/**
 * Initializes Google Identity Services (GIS) and renders the official Google Sign-In button.
 * Uses Google's native iframe button which avoids browser popup-blocker restrictions.
 */
export function renderGoogleButton(
  container: HTMLElement,
  onSuccess: (user: GoogleUserData) => void,
  options?: {
    theme?: 'outline' | 'filled_blue' | 'filled_black';
    size?: 'large' | 'medium' | 'small';
    text?: 'signin_with' | 'signup_with' | 'continue_with';
    shape?: 'rectangular' | 'pill';
    width?: number;
  }
): () => void {
  let isCancelled = false;

  const initAndRender = () => {
    if (isCancelled || !container) return false;
    const google = typeof window !== 'undefined' ? (window as any).google : undefined;
    if (!google?.accounts?.id) return false;

    try {
      const fedCmAllowed = isFedCmSupported();

      if (!isGoogleGsiInitialized) {
        google.accounts.id.initialize({
          client_id: firebaseConfig.oAuthClientId,
          use_fedcm_for_prompt: fedCmAllowed,
          callback: async (response: any) => {
            if (!response?.credential) return;
            const payload = decodeGoogleJwt(response.credential);
            if (!payload?.email) return;

            const email = payload.email.trim();
            const name = payload.name || payload.given_name || email.split('@')[0];
            const photoURL = payload.picture || null;
            const uid = payload.sub || `google-${email}`;

            // Also exchange credential with Firebase Auth in background
            try {
              const credential = GoogleAuthProvider.credential(response.credential);
              await signInWithCredential(auth, credential);
            } catch (fbErr) {
              console.warn('Firebase credential exchange note:', fbErr);
            }

            onSuccess({ email, name, photoURL, uid, idToken: response.credential });
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        isGoogleGsiInitialized = true;
      }

      // Safe DOM clear without Trusted Types innerHTML violation
      while (container.firstChild) {
        container.removeChild(container.firstChild);
      }

      google.accounts.id.renderButton(container, {
        type: 'standard',
        theme: options?.theme || 'outline',
        size: options?.size || 'large',
        text: options?.text || 'continue_with',
        shape: options?.shape || 'rectangular',
        logo_alignment: 'left',
        width: options?.width || 300,
      });

      // Only trigger Google One Tap on top-level windows where FedCM is explicitly permitted
      if (fedCmAllowed && typeof window !== 'undefined' && window.self === window.top) {
        try {
          google.accounts.id.prompt();
        } catch (e) {}
      }

      return true;
    } catch (err) {
      console.warn('Error initializing Google Identity Services:', err);
      return false;
    }
  };

  if (!initAndRender()) {
    const interval = setInterval(() => {
      if (initAndRender() || isCancelled) {
        clearInterval(interval);
      }
    }, 250);
    setTimeout(() => clearInterval(interval), 8000);
  }

  return () => {
    isCancelled = true;
  };
}

/**
 * Triggers standard Google Sign-In with real account selection popup.
 */
export async function signInWithGoogleReal(customParamsOverrides?: Record<string, string>): Promise<GoogleUserData | null> {
  const provider = customParamsOverrides ? createBrandedGoogleProvider(customParamsOverrides) : googleProvider;

  try {
    const result = await signInWithPopup(auth, provider);
    if (result && result.user && result.user.email) {
      let idToken: string | undefined;
      try {
        idToken = await result.user.getIdToken();
      } catch (tErr) {
        console.warn('Unable to get Firebase ID token:', tErr);
      }

      return {
        email: result.user.email,
        name: result.user.displayName || result.user.email.split('@')[0],
        photoURL: result.user.photoURL,
        uid: result.user.uid,
        idToken,
      };
    }
  } catch (firebaseErr: any) {
    if (
      firebaseErr?.code === 'auth/popup-closed-by-user' ||
      firebaseErr?.code === 'auth/cancelled-popup-request'
    ) {
      return null;
    }

    console.warn('Firebase Google Sign-In notice:', firebaseErr?.code || firebaseErr?.message);
    throw firebaseErr;
  }

  return null;
}

/**
 * Signs out from Firebase / Google session
 */
export async function signOutGoogle(): Promise<void> {
  try {
    await signOut(auth);
  } catch (err) {
    console.warn('Firebase Sign-Out Notice:', err);
  }
}

/**
 * Listen for real Firebase auth state changes
 */
export function onGoogleAuthStateChanged(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}
