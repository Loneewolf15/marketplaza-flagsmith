import { MarketplazaWallet, WalletStatus, PartnerBankAccount } from '../types/wallet';
import { getBankingProvider } from './bankingProvider';

const WALLET_STORAGE_KEY_PREFIX = 'mp_wallet_record_';

/**
 * Pure sanitized storage helper that strictly ensures NO sensitive PII
 * (specifically BVN and NIN) is ever stored in client storage.
 */
function getStoredWallet(userId: string): MarketplazaWallet | null {
  try {
    const raw = localStorage.getItem(`${WALLET_STORAGE_KEY_PREFIX}${userId}`);
    if (!raw) return null;
    const parsed: MarketplazaWallet = JSON.parse(raw);
    // Sanity check: ensure no sensitive keys exist
    delete (parsed as any).bvn;
    delete (parsed as any).nin;
    return parsed;
  } catch {
    return null;
  }
}

function setStoredWallet(wallet: MarketplazaWallet): void {
  try {
    // Defense-in-depth: scrub any sensitive data
    const scrubbed: MarketplazaWallet = {
      walletId: wallet.walletId,
      userId: wallet.userId,
      userEmail: wallet.userEmail,
      userName: wallet.userName,
      status: wallet.status,
      balance: wallet.balance,
      currency: wallet.currency || 'NGN',
      partnerBank: wallet.partnerBank,
      kycReference: wallet.kycReference,
      failureReason: wallet.failureReason,
      createdAt: wallet.createdAt,
      updatedAt: wallet.updatedAt
    };
    localStorage.setItem(`${WALLET_STORAGE_KEY_PREFIX}${wallet.userId}`, JSON.stringify(scrubbed));
  } catch (err) {
    console.warn('Unable to persist wallet record in local storage:', err);
  }
}

export interface WalletActivationPayload {
  userId: string;
  userName: string;
  userEmail: string;
  bvn: string;
  nin: string;
  consentGiven: boolean;
  idempotencyKey?: string;
}

export interface ActivationResponse {
  success: boolean;
  status: WalletStatus;
  wallet?: MarketplazaWallet;
  error?: string;
}

// In-flight request lock for client-side idempotency guard
const inFlightRequests = new Map<string, Promise<ActivationResponse>>();

export class WalletService {
  /**
   * Fetch current wallet state for a user
   */
  public static async getWalletStatus(userId: string): Promise<MarketplazaWallet | null> {
    if (!userId) return null;

    // 1. Check if backend API is reachable
    try {
      const response = await fetch(`/api/wallet/status?userId=${encodeURIComponent(userId)}`, {
        headers: { 'Accept': 'application/json' }
      });
      if (response.ok) {
        const data = await response.json();
        if (data.wallet) {
          setStoredWallet(data.wallet);
          return data.wallet;
        }
      }
    } catch {
      // Backend not running or offline; gracefully fallback to stored client state
    }

    return getStoredWallet(userId);
  }

  /**
   * Activate Marketplaza Wallet with BVN & NIN verification
   */
  public static async activateWallet(payload: WalletActivationPayload): Promise<ActivationResponse> {
    const { userId, userName, userEmail, bvn, nin, consentGiven } = payload;
    const cleanBvn = bvn.replace(/\D/g, '');
    const cleanNin = nin.replace(/\D/g, '');

    // Step 1: Strict Validation
    if (cleanBvn.length !== 11) {
      return {
        success: false,
        status: 'KYC_FAILED',
        error: 'Please enter a valid 11-digit Bank Verification Number (BVN).'
      };
    }

    if (cleanNin.length !== 11) {
      return {
        success: false,
        status: 'KYC_FAILED',
        error: 'Please enter a valid 11-digit National Identity Number (NIN).'
      };
    }

    if (!consentGiven) {
      return {
        success: false,
        status: 'ERROR',
        error: 'You must provide consent for identity verification and bank account creation.'
      };
    }

    // Client idempotency: prevent multiple concurrent submissions
    const lockKey = `${userId}_wallet_activation`;
    if (inFlightRequests.has(lockKey)) {
      return inFlightRequests.get(lockKey)!;
    }

    const idempotencyKey = payload.idempotencyKey || `act_${userId}_${Date.now()}`;

    const activationPromise = (async (): Promise<ActivationResponse> => {
      // Try sending to Marketplaza backend API first
      try {
        const res = await fetch('/api/wallet/activate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Idempotency-Key': idempotencyKey
          },
          body: JSON.stringify({
            userId,
            userName,
            userEmail,
            bvn: cleanBvn,
            nin: cleanNin,
            consentGiven: true,
            idempotencyKey
          })
        });

        if (res.ok) {
          const data: ActivationResponse = await res.json();
          if (data.wallet) {
            setStoredWallet(data.wallet);
          }
          return data;
        }
      } catch {
        // Fallback directly to provider interface if server route is not mounted
      }

      // Step 3-7: Direct Provider Execution (Development Sandbox / Standalone Adapter)
      const provider = getBankingProvider();

      // Step 3 & 4: KYC Verification
      const kycResult = await provider.verifyIdentity({
        bvn: cleanBvn,
        nin: cleanNin,
        fullName: userName,
        email: userEmail,
        idempotencyKey
      });

      if (!kycResult.success) {
        if (kycResult.status === 'PENDING') {
          const pendingWallet: MarketplazaWallet = {
            walletId: `wal_${userId}`,
            userId,
            userName,
            userEmail,
            status: 'KYC_PENDING',
            balance: 0,
            currency: 'NGN',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };
          setStoredWallet(pendingWallet);
          return {
            success: false,
            status: 'KYC_PENDING',
            wallet: pendingWallet,
            error: kycResult.failureReason || 'Your details are being verified.'
          };
        }

        const failedWallet: MarketplazaWallet = {
          walletId: `wal_${userId}`,
          userId,
          userName,
          userEmail,
          status: 'KYC_FAILED',
          balance: 0,
          currency: 'NGN',
          failureReason: kycResult.failureReason,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        setStoredWallet(failedWallet);

        return {
          success: false,
          status: 'KYC_FAILED',
          error: kycResult.failureReason || 'Identity verification declined by banking partner.'
        };
      }

      // Step 5 & 6: Request creation of the user's bank account from the banking partner
      const accountResult = await provider.createVirtualAccount({
        userId,
        fullName: userName,
        email: userEmail,
        kycReference: kycResult.kycReference || `KYC-${Date.now()}`,
        idempotencyKey
      });

      if (!accountResult.success || !accountResult.account) {
        return {
          success: false,
          status: 'ERROR',
          error: accountResult.error || 'Banking partner could not allocate an account number at this time. Please retry.'
        };
      }

      // Step 7 & 8: Save the provider account reference and permitted account information, set status to ACTIVE
      const activeWallet: MarketplazaWallet = {
        walletId: `wal_${userId}`,
        userId,
        userName,
        userEmail,
        status: 'ACTIVE',
        balance: 0,
        currency: 'NGN',
        partnerBank: accountResult.account,
        kycReference: kycResult.kycReference,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      setStoredWallet(activeWallet);

      // Step 9: Wallet Ready
      return {
        success: true,
        status: 'ACTIVE',
        wallet: activeWallet
      };
    })();

    inFlightRequests.set(lockKey, activationPromise);

    try {
      const result = await activationPromise;
      return result;
    } finally {
      inFlightRequests.delete(lockKey);
    }
  }

  /**
   * Reset wallet record for test/QA purposes
   */
  public static async resetWallet(userId: string): Promise<void> {
    localStorage.removeItem(`${WALLET_STORAGE_KEY_PREFIX}${userId}`);
    try {
      await fetch('/api/wallet/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId })
      });
    } catch {
      // ignore
    }
  }
}
