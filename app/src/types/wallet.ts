export type WalletStatus = 'NOT_CREATED' | 'KYC_PENDING' | 'ACTIVE' | 'KYC_FAILED' | 'ERROR';

export type BankingEnvironment = 'sandbox' | 'production';

export interface PartnerBankAccount {
  accountNumber: string;
  accountName: string;
  bankName: string;
  bankCode: string;
  providerReference: string;
  providerEnvironment: BankingEnvironment;
  currency: string;
  createdAt: string;
}

export interface MarketplazaWallet {
  walletId: string;
  userId: string;
  userEmail: string;
  userName: string;
  status: WalletStatus;
  balance: number;
  currency: string;
  partnerBank?: PartnerBankAccount;
  kycReference?: string;
  failureReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface KycVerificationRequest {
  bvn: string;
  nin: string;
  fullName: string;
  email?: string;
  phone?: string;
  idempotencyKey?: string;
}

export interface KycVerificationResult {
  success: boolean;
  status: 'VERIFIED' | 'PENDING' | 'FAILED';
  kycReference?: string;
  failureReason?: string;
  verifiedAt?: string;
  provider: string;
}

export interface CreateAccountRequest {
  userId: string;
  fullName: string;
  email: string;
  kycReference: string;
  idempotencyKey?: string;
}

export interface PartnerAccountResult {
  success: boolean;
  account?: PartnerBankAccount;
  error?: string;
}

export interface IBankingProvider {
  name: string;
  environment: BankingEnvironment;
  verifyIdentity(req: KycVerificationRequest): Promise<KycVerificationResult>;
  createVirtualAccount(req: CreateAccountRequest): Promise<PartnerAccountResult>;
  getAccountDetails(accountNumber: string): Promise<PartnerBankAccount | null>;
}
