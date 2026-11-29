import flagsmith from '@flagsmith/flagsmith';

export type TaxonomyExperimentVariant =
  | 'legacy_flat'
  | 'taxonomy_departments'
  | 'taxonomy_plus_whatsapp';

export type CheckoutTrustVariant =
  | 'control'
  | 'escrow_shield_highlight'
  | 'express_savings_nudge';

export type ProductCtaVariant =
  | 'control'
  | 'escrow_protected_cta'
  | 'instant_order_cta'
  | 'risk_free_cta'
  | 'secure_bag_cta';

export type EscrowBadgeVariant =
  | 'control'
  | 'escrow_pill_visible'
  | 'verified_market_pill';

export type PssNudgeVariant =
  | 'control'
  | 'highlight_daily_installment'
  | 'escrow_zero_risk_nudge';

const FLAGSMITH_PROD_ENV_KEY = 'YqZ4jrGaYd95J2sBu8QpUa';
const FLAGSMITH_DEV_ENV_KEY = 'AzMmbkKNRm49WnKnZkUGKy';

function getFlagsmithEnvKey(): string {
  try {
    if (typeof window !== 'undefined') {
      const host = window.location.hostname.toLowerCase();
      if (host.endsWith('marketplaza.ng')) {
        return FLAGSMITH_PROD_ENV_KEY;
      }
    }
  } catch {
    // fallback to dev key
  }
  return FLAGSMITH_DEV_ENV_KEY;
}

const FLAGSMITH_ENV_KEY = getFlagsmithEnvKey();
const EXPERIMENT_FLAG_KEY = 'taxonomy_v2_experiment';
const CHECKOUT_TRUST_FLAG_KEY = 'checkout_trust_experiment';
const PRODUCT_CTA_FLAG_KEY = 'product_cta_experiment';
const ESCROW_BADGE_FLAG_KEY = 'escrow_badge_experiment';
const PSS_NUDGE_FLAG_KEY = 'pss_nudge_experiment';

let initPromise: Promise<void> | null = null;
/** True once flags came back from Flagsmith; exposures sent before that would carry no variant. */
let flagsReady = false;
let resolvedIdentity: string | undefined = undefined;
const trackedExposures = new Set<string>();
let backendFlagsCache: Record<string, boolean> = {};

function getOrCreateIdentity(userId?: string): string {
  if (userId) {
    resolvedIdentity = userId;
    return userId;
  }
  if (resolvedIdentity) return resolvedIdentity;
  try {
    const existing = localStorage.getItem('mpz_flagsmith_anon_id');
    if (existing) {
      resolvedIdentity = existing;
      return existing;
    }
    const generated = `anon_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem('mpz_flagsmith_anon_id', generated);
    resolvedIdentity = generated;
    return generated;
  } catch {
    return 'anon_fallback';
  }
}

function hasValidEnvKey(): boolean {
  return (
    Boolean(FLAGSMITH_ENV_KEY) &&
    !FLAGSMITH_ENV_KEY.includes('PLACEHOLDER')
  );
}

export async function syncBackendFeatureFlags(): Promise<void> {
  try {
    const res = await fetch('/api/v1/settings/featureFlags');
    if (!res.ok) return;
    const json = await res.json();
    if (json?.status && json?.data?.flags) {
      backendFlagsCache = json.data.flags;
    }
  } catch {
    // fallback to defaults
  }
}

export function initFlagsmithExperiment(traits?: {
  userId?: string;
  storeType?: string;
  marketHub?: string;
  userRole?: string;
}): Promise<void> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    syncBackendFeatureFlags().catch(() => {});

    if (!hasValidEnvKey()) {
      // Safe fallback when using placeholder key prior to dashboard key entry
      return;
    }

    try {
      const identity = getOrCreateIdentity(traits?.userId);
      await flagsmith.init({
        environmentID: FLAGSMITH_ENV_KEY,
        identity,
        traits: {
          store_type: traits?.storeType || 'verified_physical_shop',
          market_hub: traits?.marketHub || 'Lagos',
          user_role: traits?.userRole || 'buyer',
        },
        enableAnalytics: true,
        enableEvents: true,
      } as any);
      flagsReady = true;
    } catch (err) {
      console.warn('Flagsmith init fallback active:', err);
    }
  })();

  return initPromise;
}

function getMultivariateVariant<T extends string>(
  flagKey: string,
  localStorageKey: string,
  allowed: readonly T[],
  fallback: T,
  recordExposure = true
): T {
  try {
    if (hasValidEnvKey()) {
      // Exposure = the user actually saw this experiment's UI. Only record it once flags are loaded,
      // otherwise the SDK skips it and the user would never be counted.
      if (recordExposure && flagsReady && !trackedExposures.has(flagKey) && typeof (flagsmith as any).getExperimentFlag === 'function') {
        try {
          (flagsmith as any).getExperimentFlag(flagKey);
          trackedExposures.add(flagKey);
        } catch {
          // non-blocking exposure call
        }
      }
      const val = flagsmith.getValue(flagKey);
      if (typeof val === 'string' && (allowed as readonly string[]).includes(val)) {
        return val as T;
      }
    }
    const override = localStorage.getItem(localStorageKey);
    if (override && (allowed as readonly string[]).includes(override)) {
      return override as T;
    }
  } catch {
    // ignore storage/SDK errors
  }
  return fallback;
}

export function getTaxonomyExperimentVariant(expose = true): TaxonomyExperimentVariant {
  return getMultivariateVariant(
    EXPERIMENT_FLAG_KEY,
    'mpz_flagsmith_variant',
    ['legacy_flat', 'taxonomy_departments', 'taxonomy_plus_whatsapp'] as const,
    'taxonomy_plus_whatsapp',
    expose
  );
}

export function getCheckoutTrustVariant(expose = true): CheckoutTrustVariant {
  return getMultivariateVariant(
    CHECKOUT_TRUST_FLAG_KEY,
    'mpz_checkout_trust_variant',
    ['control', 'escrow_shield_highlight', 'express_savings_nudge'] as const,
    'control',
    expose
  );
}

export function getProductCtaVariant(expose = true): ProductCtaVariant {
  return getMultivariateVariant(
    PRODUCT_CTA_FLAG_KEY,
    'mpz_product_cta_variant',
    ['control', 'escrow_protected_cta', 'instant_order_cta', 'risk_free_cta', 'secure_bag_cta'] as const,
    'control',
    expose
  );
}

export function getEscrowBadgeVariant(expose = true): EscrowBadgeVariant {
  return getMultivariateVariant(
    ESCROW_BADGE_FLAG_KEY,
    'mpz_escrow_badge_variant',
    ['control', 'escrow_pill_visible', 'verified_market_pill'] as const,
    'control',
    expose
  );
}

export function getPssNudgeVariant(expose = true): PssNudgeVariant {
  return getMultivariateVariant(
    PSS_NUDGE_FLAG_KEY,
    'mpz_pss_nudge_variant',
    ['control', 'highlight_daily_installment', 'escrow_zero_risk_nudge'] as const,
    'control',
    expose
  );
}

export function isSmartFaqBotEnabled(): boolean {
  try {
    if (hasFlagsmithFlag('enable_smart_faq_bot')) {
      return Boolean(flagsmith.hasFeature('enable_smart_faq_bot'));
    }
    return true;
  } catch {
    return true;
  }
}

export function isBuyerBehaviourRatingEnabled(): boolean {
  try {
    if (hasFlagsmithFlag('enable_buyer_behaviour_rating')) {
      return Boolean(flagsmith.hasFeature('enable_buyer_behaviour_rating'));
    }
    return true;
  } catch {
    return true;
  }
}

function hasFlagsmithFlag(flagKey: string): boolean {
  if (!hasValidEnvKey()) return false;
  try {
    const allFlags = flagsmith.getAllFlags() as Record<string, unknown> | undefined;
    return Boolean(allFlags && Object.prototype.hasOwnProperty.call(allFlags, flagKey));
  } catch {
    return false;
  }
}

export function isBusinessVerificationRequired(): boolean {
  try {
    if (hasFlagsmithFlag('require_business_verification')) {
      return Boolean(flagsmith.hasFeature('require_business_verification'));
    }
    const localVal = localStorage.getItem('mpz_require_business_verification');
    if (localVal !== null) return localVal === 'true';
    if ('require_business_verification' in backendFlagsCache) {
      return Boolean(backendFlagsCache.require_business_verification);
    }
    return false;
  } catch {
    return false;
  }
}

export function isTestingVoucherEnabled(): boolean {
  try {
    if (hasFlagsmithFlag('enable_testing_voucher')) {
      return Boolean(flagsmith.hasFeature('enable_testing_voucher'));
    }
    const override = localStorage.getItem('mpz_enable_testing_voucher');
    if (override !== null) return override === 'true';
    if ('enable_testing_voucher' in backendFlagsCache) {
      return Boolean(backendFlagsCache.enable_testing_voucher);
    }
    return true;
  } catch {
    return true;
  }
}

export function isShowDemoButtonEnabled(): boolean {
  try {
    if (hasValidEnvKey()) {
      return Boolean(flagsmith.hasFeature('show_demo_button'));
    }
    const override = localStorage.getItem('mpz_show_demo_button');
    if (override !== null) return override === 'true';
    if ('show_demo_button' in backendFlagsCache) {
      return Boolean(backendFlagsCache.show_demo_button);
    }
    return false;
  } catch {
    return false;
  }
}

export function isOtpFreeDeliveryEnabled(): boolean {
  try {
    if (hasFlagsmithFlag('bypass_delivery_otp_pin')) {
      return Boolean(flagsmith.hasFeature('bypass_delivery_otp_pin'));
    }
    const override = localStorage.getItem('mpz_bypass_delivery_otp_pin');
    if (override !== null) return override === 'true';
    if ('bypass_delivery_otp_pin' in backendFlagsCache) {
      return Boolean(backendFlagsCache.bypass_delivery_otp_pin);
    }
    if ('delivery_handoff_pin_required' in backendFlagsCache) {
      return !Boolean(backendFlagsCache.delivery_handoff_pin_required);
    }
    return false;
  } catch {
    return false;
  }
}

export function isShopPickupQrTotpEnabled(): boolean {
  try {
    if (hasFlagsmithFlag('shop_pickup_qr_totp')) {
      return Boolean(flagsmith.hasFeature('shop_pickup_qr_totp'));
    }
    const override = localStorage.getItem('mpz_shop_pickup_qr_totp');
    if (override !== null) return override === 'true';
    if ('shop_pickup_qr_totp' in backendFlagsCache) {
      return Boolean(backendFlagsCache.shop_pickup_qr_totp);
    }
    return true;
  } catch {
    return true;
  }
}

export function isDeliveryAgentOnboardingEnabled(): boolean {
  try {
    if (hasFlagsmithFlag('enable_delivery_agent_onboarding')) {
      return Boolean(flagsmith.hasFeature('enable_delivery_agent_onboarding'));
    }
    const override = localStorage.getItem('mpz_enable_delivery_agent_onboarding');
    if (override !== null) return override === 'true';
    if ('enable_delivery_agent_onboarding' in backendFlagsCache) {
      return Boolean(backendFlagsCache.enable_delivery_agent_onboarding);
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * In-house delivery agents and riders (planned for a later release). While OFF, sellers arrange their own
 * rider or courier: after accepting, they mark the order as shipped and the buyer confirms receipt.
 */
export function isInHouseDeliveryEnabled(): boolean {
  try {
    if (hasFlagsmithFlag('enable_inhouse_delivery')) {
      return Boolean(flagsmith.hasFeature('enable_inhouse_delivery'));
    }
    const override = localStorage.getItem('mpz_enable_inhouse_delivery');
    if (override !== null) return override === 'true';
    if ('enable_inhouse_delivery' in backendFlagsCache) {
      return Boolean(backendFlagsCache.enable_inhouse_delivery);
    }
    return false;
  } catch {
    return false;
  }
}

export function isVoiceCallsEnabled(): boolean {
  try {
    if (hasFlagsmithFlag('enable_voice_calls')) {
      return Boolean(flagsmith.hasFeature('enable_voice_calls'));
    }
    const override = localStorage.getItem('mpz_enable_voice_calls');
    if (override !== null) return override === 'true';
    if ('enable_voice_calls' in backendFlagsCache) {
      return Boolean(backendFlagsCache.enable_voice_calls);
    }
    return true;
  } catch {
    return true;
  }
}

export function isGatewayRequiredForWalletFunding(): boolean {
  try {
    if (hasFlagsmithFlag('require_gateway_for_wallet_funding')) {
      return Boolean(flagsmith.hasFeature('require_gateway_for_wallet_funding'));
    }
    const override = localStorage.getItem('mpz_require_gateway_for_wallet_funding');
    if (override !== null) return override === 'true';
    if ('require_gateway_for_wallet_funding' in backendFlagsCache) {
      return Boolean(backendFlagsCache.require_gateway_for_wallet_funding);
    }
    return true;
  } catch {
    return true;
  }
}

export function isAmlControlsEnabled(): boolean {
  try {
    if (hasFlagsmithFlag('enforce_aml_controls')) {
      return Boolean(flagsmith.hasFeature('enforce_aml_controls'));
    }
    const override = localStorage.getItem('mpz_enforce_aml_controls');
    if (override !== null) return override === 'true';
    if ('enforce_aml_controls' in backendFlagsCache) {
      return Boolean(backendFlagsCache.enforce_aml_controls);
    }
    return false;
  } catch {
    return false;
  }
}

export function trackExperimentEvent(
  eventName:
    | 'category_filter_applied'
    | 'product_detail_viewed'
    | 'add_to_bag_clicked'
    | 'checkout_initiated'
    | 'checkout_completed'
    | 'whatsapp_quick_share_clicked'
    | 'listing_published'
    | 'otp_free_delivery_completed'
    | 'otp_free_handover_completed',
  metadata?: Record<string, string | number | boolean>
): void {
  // Variants are attached as context only: reading them here must not count as an exposure
  const variant = getTaxonomyExperimentVariant(false);
  try {
    if (hasValidEnvKey() && typeof (flagsmith as any).trackEvent === 'function') {
      (flagsmith as any).trackEvent(eventName, {
        identifier: resolvedIdentity || null,
        metadata: {
          experiment: EXPERIMENT_FLAG_KEY,
          variant,
          checkout_trust_variant: getCheckoutTrustVariant(false),
          product_cta_variant: getProductCtaVariant(false),
          escrow_badge_variant: getEscrowBadgeVariant(false),
          pss_nudge_variant: getPssNudgeVariant(false),
          ...(metadata || {}),
        },
      });
    }
  } catch {
    // non-blocking telemetry
  }
}
