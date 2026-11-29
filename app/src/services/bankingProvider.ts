import {
  IBankingProvider,
  BankingEnvironment,
  KycVerificationRequest,
  KycVerificationResult,
  CreateAccountRequest,
  PartnerAccountResult,
  PartnerBankAccount
} from '../types/wallet';

/**
 * PRODUCTION BANKING PROVIDER
 * Interfaces directly with the licensed commercial banking partner's API
 * (e.g., Providus Bank, Wema Bank ALAT, or Monnify Virtual Account API)
 */
export class ProductionBankingProvider implements IBankingProvider {
  public name = 'Providus Bank Commercial API';
  public environment: BankingEnvironment = 'production';

  private apiKey: string;
  private apiSecret: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = (typeof process !== 'undefined' && process.env?.BANKING_PARTNER_API_KEY) || '';
    this.apiSecret = (typeof process !== 'undefined' && process.env?.BANKING_PARTNER_SECRET) || '';
    this.baseUrl = (typeof process !== 'undefined' && process.env?.BANKING_PARTNER_URL) || 'https://api.providusbank.com/openbanking';
  }

  public isConfigured(): boolean {
    return Boolean(this.apiKey && this.apiSecret);
  }

  public async verifyIdentity(req: KycVerificationRequest): Promise<KycVerificationResult> {
    if (!this.isConfigured()) {
      throw new Error(
        'Production Banking Partner credentials not configured. Please set BANKING_PARTNER_API_KEY and BANKING_PARTNER_SECRET.'
      );
    }

    try {
      const response = await fetch(`${this.baseUrl}/kyc/verify-identity`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Auth-Signature': this.apiKey,
          'Authorization': `Bearer ${this.apiSecret}`,
          'X-Idempotency-Key': req.idempotencyKey || `kyc_${Date.now()}`
        },
        body: JSON.stringify({
          bvn: req.bvn,
          nin: req.nin,
          fullName: req.fullName,
          email: req.email,
          phone: req.phone
        })
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        return {
          success: false,
          status: 'FAILED',
          failureReason: errJson.message || 'Identity verification declined by banking partner.',
          provider: this.name
        };
      }

      const data = await response.json();
      return {
        success: data.verified === true,
        status: data.verified ? 'VERIFIED' : data.status === 'PENDING' ? 'PENDING' : 'FAILED',
        kycReference: data.kycReference,
        failureReason: data.failureReason,
        verifiedAt: new Date().toISOString(),
        provider: this.name
      };
    } catch (err: any) {
      return {
        success: false,
        status: 'FAILED',
        failureReason: err.message || 'Network error communicating with banking partner.',
        provider: this.name
      };
    }
  }

  public async createVirtualAccount(req: CreateAccountRequest): Promise<PartnerAccountResult> {
    if (!this.isConfigured()) {
      throw new Error(
        'Production Banking Partner credentials not configured. Please set BANKING_PARTNER_API_KEY.'
      );
    }

    try {
      const response = await fetch(`${this.baseUrl}/accounts/create-reserved`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Auth-Signature': this.apiKey,
          'Authorization': `Bearer ${this.apiSecret}`,
          'X-Idempotency-Key': req.idempotencyKey || `acc_${req.userId}`
        },
        body: JSON.stringify({
          accountName: `Marketplaza / ${req.fullName}`,
          kycReference: req.kycReference,
          customerEmail: req.email,
          merchantReference: `MP-${req.userId}`
        })
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        return {
          success: false,
          error: err.message || 'Failed to allocate commercial bank account.'
        };
      }

      const data = await response.json();
      return {
        success: true,
        account: {
          accountNumber: data.account_number,
          accountName: data.account_name || `Marketplaza / ${req.fullName}`,
          bankName: data.bank_name || 'Providus Bank',
          bankCode: data.bank_code || '101',
          providerReference: data.session_reference || `PRV-${Date.now()}`,
          providerEnvironment: 'production',
          currency: 'NGN',
          createdAt: new Date().toISOString()
        }
      };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || 'Error connecting to banking partner.'
      };
    }
  }

  public async getAccountDetails(accountNumber: string): Promise<PartnerBankAccount | null> {
    if (!this.isConfigured()) return null;
    try {
      const res = await fetch(`${this.baseUrl}/accounts/${accountNumber}`, {
        headers: {
          'X-Auth-Signature': this.apiKey,
          'Authorization': `Bearer ${this.apiSecret}`
        }
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }
}

/**
 * DEVELOPMENT / SANDBOX BANKING PROVIDER
 * High-fidelity simulator adhering strictly to the NUBAN allocation standard,
 * KYC verification, and idempotency rules for testing without live capital.
 */
export class SandboxBankingProvider implements IBankingProvider {
  public name = 'Providus Bank (Sandbox Banking Partner)';
  public environment: BankingEnvironment = 'sandbox';

  public async verifyIdentity(req: KycVerificationRequest): Promise<KycVerificationResult> {
    // 1. Structural digits validation
    const cleanBvn = req.bvn.replace(/\D/g, '');
    const cleanNin = req.nin.replace(/\D/g, '');

    if (cleanBvn.length !== 11) {
      return {
        success: false,
        status: 'FAILED',
        failureReason: 'BVN must be exactly 11 digits numeric.',
        provider: this.name
      };
    }

    if (cleanNin.length !== 11) {
      return {
        success: false,
        status: 'FAILED',
        failureReason: 'NIN must be exactly 11 digits numeric.',
        provider: this.name
      };
    }

    // 2. Simulated KYC test conditions for testing verification issues:
    // - BVN ending in 999 or all zeros triggers simulated mismatch
    if (cleanBvn.endsWith('999') || cleanBvn === '00000000000') {
      return {
        success: false,
        status: 'FAILED',
        failureReason: 'Identity verification declined: BVN/NIN name record mismatch with the government central registry. Please verify and correct your information.',
        provider: this.name
      };
    }

    // - BVN ending in 888 or 11111111111 triggers simulated pending review
    if (cleanBvn.endsWith('888') || cleanBvn === '11111111111') {
      return {
        success: false,
        status: 'PENDING',
        failureReason: 'Your identity document is currently undergoing manual compliance review with the central registry.',
        provider: this.name
      };
    }

    // Standard valid case: Generate cryptographic-like verification reference
    const salt = Math.floor(100000 + Math.random() * 900000);
    return {
      success: true,
      status: 'VERIFIED',
      kycReference: `KYC-VER-PRV-${cleanBvn.slice(0, 4)}-${salt}`,
      verifiedAt: new Date().toISOString(),
      provider: this.name
    };
  }

  public async createVirtualAccount(req: CreateAccountRequest): Promise<PartnerAccountResult> {
    if (!req.kycReference) {
      return {
        success: false,
        error: 'Cannot create partner bank account without verified KYC reference.'
      };
    }

    // Derive deterministic yet unique 10-digit NUBAN account number for sandbox
    // Generates a clean 10-digit bank account number starting with 903 / 102
    let hash = 0;
    const str = `${req.userId}_${req.fullName}_marketplaza`;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash |= 0;
    }
    const positiveHash = Math.abs(hash);
    const suffix = String(positiveHash).padStart(7, '0').slice(-7);
    const accountNumber = `903${suffix}`;

    const partnerAccount: PartnerBankAccount = {
      accountNumber,
      accountName: `Marketplaza / ${req.fullName.toUpperCase().trim()}`,
      bankName: 'Providus Bank',
      bankCode: '101',
      providerReference: `PRV-SBX-${Math.floor(10000000 + Math.random() * 90000000)}`,
      providerEnvironment: 'sandbox',
      currency: 'NGN',
      createdAt: new Date().toISOString()
    };

    return {
      success: true,
      account: partnerAccount
    };
  }

  public async getAccountDetails(accountNumber: string): Promise<PartnerBankAccount | null> {
    return {
      accountNumber,
      accountName: 'Marketplaza / AUTHORIZED MERCHANT',
      bankName: 'Providus Bank',
      bankCode: '101',
      providerReference: `PRV-SBX-${Date.now()}`,
      providerEnvironment: 'sandbox',
      currency: 'NGN',
      createdAt: new Date().toISOString()
    };
  }
}

let activeProviderInstance: IBankingProvider | null = null;

export function getBankingProvider(): IBankingProvider {
  if (activeProviderInstance) {
    return activeProviderInstance;
  }

  // Determine if production credentials are supplied
  const isProd = typeof process !== 'undefined' && 
    (process.env?.BANKING_PROVIDER_ENV === 'production' || Boolean(process.env?.BANKING_PARTNER_API_KEY));

  if (isProd) {
    activeProviderInstance = new ProductionBankingProvider();
  } else {
    activeProviderInstance = new SandboxBankingProvider();
  }

  return activeProviderInstance;
}
