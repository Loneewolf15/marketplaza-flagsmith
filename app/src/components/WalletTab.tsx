import React, { useState, useEffect, useRef } from 'react';
import { 
  Wallet, ArrowDownLeft, ArrowUpRight, TrendingUp, 
  PlusCircle, RefreshCw, ShieldCheck, Copy, Check, Sparkles, Award, X,
  Eye, EyeOff, ChevronDown, Send, Download, Plus, CheckCircle2, Loader2, UserCheck, Building2,
  Calendar, Clock, Lock, Share2, KeyRound, FileText, CreditCard
} from 'lucide-react';
import { Transaction } from '../types';
import { ProcessingOverlay } from './ProcessingOverlay';
import { generatePayoutFlyer, dataUrlToFile } from '../utils/generatePayoutFlyer';
import { TransactionPinModal } from './TransactionPinModal';
import { ChangePinModal } from './ChangePinModal';
import { copyToClipboard } from '../utils/clipboard';
import { WalletActivationModal } from './WalletActivationModal';
import { WalletService } from '../services/walletService';
import { MarketplazaWallet, WalletStatus } from '../types/wallet';
import { NigerianBankPickerModal } from './NigerianBankPickerModal';
import { NIGERIAN_BANKS } from '../data/nigerianBanks';
import api from '../services/apiClient';
import { BachsPaymentModal } from './BachsPaymentModal';
import { isAmlControlsEnabled, isGatewayRequiredForWalletFunding } from '../services/flagsmithService';

interface CurrencyOption {
  code: string;
  symbol: string;
  flag: string;
  name: string;
  rate: number;
}

const CURRENCIES: CurrencyOption[] = [
  { code: 'NGN', symbol: '₦', flag: 'NG', name: 'Nigerian Naira', rate: 1 },
  { code: 'USD', symbol: '$', flag: 'US', name: 'US Dollar', rate: 0.00067 },
  { code: 'KES', symbol: 'KSh ', flag: 'KE', name: 'Kenyan Shilling', rate: 0.086 },
  { code: 'GHS', symbol: 'GH₵', flag: 'GH', name: 'Ghanaian Cedi', rate: 0.010 },
  { code: 'ZAR', symbol: 'R ', flag: 'ZA', name: 'South African Rand', rate: 0.012 },
];

interface WalletTabProps {
  balance: number;
  transactions: Transaction[];
  onDeposit: (amount: number, description: string, skipBackendFund?: boolean) => void;
  onWithdraw: (amount: number, description: string) => boolean;
  currencySymbol: string;
  theme?: 'light' | 'dark';
  user?: {
    name: string;
    email: string;
    marketplazaId: string;
    avatar: string;
    isVerified: boolean;
    sellerRole?: 'none' | 'regular' | 'premium';
    isReseller?: boolean;
    deliveryRole?: 'none' | 'pending' | 'approved' | 'rejected';
    isGuest?: boolean;
  } | null;
  isPayday?: boolean;
  pendingEarnings?: number;
  totalEarned?: number;
  onClaimMonthlyEarnings?: (amount: number) => void;
  onShowToast?: (msg: string) => void;
  autoOpenDeposit?: boolean;
  onCloseDeposit?: () => void;
  walletStatus?: WalletStatus;
  walletRecord?: MarketplazaWallet | null;
  onWalletStatusChange?: (wallet: MarketplazaWallet, status: WalletStatus) => void;
}

export function WalletTab({
  balance,
  transactions,
  onDeposit,
  onWithdraw,
  currencySymbol,
  theme = 'light',
  user,
  isPayday = false,
  pendingEarnings: propPendingEarnings,
  totalEarned: propTotalEarned,
  onClaimMonthlyEarnings,
  onShowToast,
  autoOpenDeposit,
  onCloseDeposit,
  walletStatus: propWalletStatus,
  walletRecord: propWalletRecord,
  onWalletStatusChange
}: WalletTabProps) {
  const [showDepositModal, setShowDepositModal] = useState(autoOpenDeposit || false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);

  useEffect(() => {
    if (autoOpenDeposit) {
      setShowDepositModal(true);
      setShowWithdrawModal(false);
    }
  }, [autoOpenDeposit]);

  const handleCloseDepositModal = () => {
    setShowDepositModal(false);
    onCloseDeposit?.();
  };
  
  // Currency and Balance Visibility States
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyOption>(CURRENCIES[0]);
  const [showCurrencyDropdown, setShowCurrencyDropdown] = useState(false);
  const [showBalance, setShowBalance] = useState(true);

  // Earnings & Payday States
  const [pendingEarningsState, setPendingEarningsState] = useState<number>(propPendingEarnings ?? 38700);
  const [totalEarnedState, setTotalEarnedState] = useState<number>(propTotalEarned ?? 125000);
  const [pendingOrdersAmount, setPendingOrdersAmount] = useState<number>(0);
  const ordinalDay = (d: number) => `${d}${(d % 100 >= 11 && d % 100 <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[d % 10] || 'th'}`;
  const [earlyWithdrawalCfg, setEarlyWithdrawalCfg] = useState<{
    enabled: boolean;
    fee_type: 'percent' | 'fixed';
    fee_value: number;
    payout_day: number;
    is_payday: boolean;
  }>({
    enabled: true,
    fee_type: 'percent',
    fee_value: 2.5,
    payout_day: 21,
    is_payday: new Date().getDate() === 21
  });

  const currentUserId = user?.marketplazaId || user?.email || 'usr_merchant_default';

  // Deposit processing fee (admin settings); the user pays it, so show it before they confirm
  const [fundingFeeCfg, setFundingFeeCfg] = useState({ percent: 1.5, flat: 0, cap: 2000 });
  const [withdrawalTransferFee, setWithdrawalTransferFee] = useState(50);
  useEffect(() => {
    api.settings?.getPublicSettings?.().then((res: any) => {
      const sm = res?.data?.summary || {};
      if (sm.wallet_funding_fee_percent !== undefined) {
        setFundingFeeCfg({
          percent: Number(sm.wallet_funding_fee_percent) || 0,
          flat: Number(sm.wallet_funding_fee_flat) || 0,
          cap: Number(sm.wallet_funding_fee_cap) || 0,
        });
      }
      if (sm.withdrawal_fee_flat !== undefined) setWithdrawalTransferFee(Number(sm.withdrawal_fee_flat) || 0);
    }).catch(() => {});
  }, []);
  const fundingFeeFor = (amount: number) => {
    if (!amount || amount <= 0) return 0;
    let fee = Math.round((amount * fundingFeeCfg.percent / 100 + fundingFeeCfg.flat) * 100) / 100;
    if (fundingFeeCfg.cap > 0) fee = Math.min(fee, fundingFeeCfg.cap);
    return Math.max(0, Math.min(fee, amount - 0.01));
  };

  useEffect(() => {
    api.wallet.getWallet().then((res) => {
      if (res?.status && res?.data) {
        if (typeof res.data.pending_orders_amount === 'number') {
          setPendingOrdersAmount(res.data.pending_orders_amount);
        }
        if (res.data.early_withdrawal_config) {
          setEarlyWithdrawalCfg(res.data.early_withdrawal_config);
        }
      }
    }).catch(() => {});
  }, [currentUserId]);

  useEffect(() => {
    if (propPendingEarnings !== undefined) {
      setPendingEarningsState(propPendingEarnings);
    }
  }, [propPendingEarnings]);

  useEffect(() => {
    if (propTotalEarned !== undefined) {
      setTotalEarnedState(propTotalEarned);
    }
  }, [propTotalEarned]);

  const [showSharePayoutModal, setShowSharePayoutModal] = useState<boolean>(false);
  const [claimedPayoutAmount, setClaimedPayoutAmount] = useState<number>(0);
  const [copiedShareText, setCopiedShareText] = useState<boolean>(false);
  const [flyerDataUrl, setFlyerDataUrl] = useState<string>('');
  const [isGeneratingFlyer, setIsGeneratingFlyer] = useState<boolean>(false);
  const [isSharing, setIsSharing] = useState<boolean>(false);

  // Month calculation for Next Payout
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const today = new Date();
  const currentDay = today.getDate();
  const nextPayoutMonth = currentDay <= 21 
    ? monthNames[today.getMonth()] 
    : monthNames[(today.getMonth() + 1) % 12];

  // Generate custom branded Marketplaza payout flyer whenever payout modal opens
  useEffect(() => {
    if (showSharePayoutModal && claimedPayoutAmount > 0) {
      setIsGeneratingFlyer(true);
      const convertedAmt = claimedPayoutAmount * selectedCurrency.rate;
      generatePayoutFlyer({
        userName: user?.name || 'Marketplaza Partner',
        userMarketplazaId: user?.marketplazaId || 'MP-88210-NG',
        amount: convertedAmt,
        currencySymbol: selectedCurrency.symbol,
        referralLink: `marketplaza.ng/ref/${user?.marketplazaId || 'MP-88210-NG'}`
      }).then((url) => {
        setFlyerDataUrl(url);
        setIsGeneratingFlyer(false);
      }).catch((err) => {
        console.error('Failed to generate payout flyer:', err);
        setIsGeneratingFlyer(false);
      });
    }
  }, [showSharePayoutModal, claimedPayoutAmount, user, selectedCurrency]);

  useEffect(() => {
    if (currencySymbol) {
      const norm = currencySymbol.trim();
      const found = CURRENCIES.find(c => c.symbol.trim() === norm || c.code === norm);
      if (found) {
        setSelectedCurrency(found);
      }
    }
  }, [currencySymbol]);

  // Modal states
  const [amountInput, setAmountInput] = useState('1000');
  const depositFee = fundingFeeFor(Number(amountInput) || 0);
  const [selectedProvider, setSelectedProvider] = useState('Access Bank');
  const [showBankPickerModal, setShowBankPickerModal] = useState(false);
  const [transferActionType, setTransferActionType] = useState<'send' | 'withdraw'>('withdraw');
  const [accountNumber, setAccountNumber] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  
  // Withdrawal verification steps
  const [withdrawStep, setWithdrawStep] = useState<'input' | 'confirm'>('input');
  const [isVerifyingAccount, setIsVerifyingAccount] = useState(false);
  const [resolvedAccountName, setResolvedAccountName] = useState('');
  
  // UI States
  const [copied, setCopied] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'deposits' | 'withdrawals' | 'earnings'>('all');

  // User context & dynamic wallet state
  const currentUserName = user?.name || 'Merchant';
  const currentUserEmail = user?.email || 'user@marketplaza.ng';

  const [walletRecord, setWalletRecord] = useState<MarketplazaWallet | null>(propWalletRecord || null);
  const [walletStatus, setWalletStatus] = useState<WalletStatus>(propWalletStatus || 'ACTIVE');
  const [isCheckingWallet, setIsCheckingWallet] = useState<boolean>(false);
  const [isBvnNinVerified, setIsBvnNinVerified] = useState<boolean>(() => {
    try {
      return localStorage.getItem('mpz_seller_kyc_verified') === 'true';
    } catch {
      return false;
    }
  });
  const [showWithdrawKycModal, setShowWithdrawKycModal] = useState<boolean>(false);

  useEffect(() => {
    if (propWalletStatus) {
      setWalletStatus(propWalletStatus);
    }
  }, [propWalletStatus]);

  useEffect(() => {
    if (propWalletRecord) {
      setWalletRecord(propWalletRecord);
    }
  }, [propWalletRecord]);

  // Load wallet status on mount or user switch if not already provided
  useEffect(() => {
    let isMounted = true;
    async function loadStatus() {
      if (propWalletStatus) {
        setIsCheckingWallet(false);
        return;
      }
      setIsCheckingWallet(true);
      try {
        const existing = await WalletService.getWalletStatus(currentUserId);
        if (isMounted) {
          if (existing && existing.status) {
            setWalletRecord(existing);
            setWalletStatus(existing.status);
            onWalletStatusChange?.(existing, existing.status);
          } else {
            const defaultWallet: MarketplazaWallet = {
              walletId: `wal_${currentUserId}`,
              userId: currentUserId,
              userEmail: currentUserEmail,
              userName: currentUserName,
              status: 'ACTIVE',
              balance: balance,
              currency: 'NGN',
              partnerBank: {
                bankName: 'Providus Bank',
                bankCode: '101',
                accountNumber: '', // never show an account number the bank did not issue
                accountName: `Marketplaza / ${currentUserName.toUpperCase()}`,
                providerReference: 'PRV-MPZ-001',
                providerEnvironment: 'sandbox',
                currency: 'NGN',
                createdAt: new Date().toISOString()
              },
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            };
            setWalletRecord(defaultWallet);
            setWalletStatus('ACTIVE');
            onWalletStatusChange?.(defaultWallet, 'ACTIVE');
          }
        }
      } catch {
        if (isMounted) {
          setWalletStatus('ACTIVE');
        }
      } finally {
        if (isMounted) {
          setIsCheckingWallet(false);
        }
      }
    }
    loadStatus();
    return () => { isMounted = false; };
  }, [currentUserId, propWalletStatus]);

  // Derived Partner Bank Account details
  const partnerBank = walletRecord?.partnerBank;
  const virtualAccountNumber = partnerBank?.accountNumber || '';
  const partnerBankName = partnerBank?.bankName || 'Providus Bank';
  const accountName = partnerBank?.accountName || `Marketplaza / ${currentUserName.toUpperCase()}`;
  const providerRef = partnerBank?.providerReference || 'PRV-SECURE-9201';

  // Processing states for deposit and withdrawal
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingType, setProcessingType] = useState<'deposit' | 'withdraw'>('deposit');
  const [processingStatus, setProcessingStatus] = useState<'processing' | 'success' | 'error'>('processing');
  const [processingError, setProcessingError] = useState('');

  // Converted balance calculation based on currency rate
  const convertedBalance = balance * selectedCurrency.rate;

  const handleCopyAccount = () => {
    copyToClipboard(virtualAccountNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClaimClick = () => {
    if (!isPayday) {
      if (onShowToast) {
        onShowToast("Monthly earnings settle on payday.");
      }
      return;
    }

    if (pendingEarningsState <= 0) {
      if (onShowToast) {
        onShowToast("No pending earnings to claim.");
      }
      return;
    }

    const amountToClaim = pendingEarningsState;
    if (!onClaimMonthlyEarnings) {
      if (onShowToast) onShowToast('Earnings are paid out by the server on payday.');
      return;
    }
    onClaimMonthlyEarnings(amountToClaim);

    setClaimedPayoutAmount(amountToClaim);
    setTotalEarnedState(prev => prev + amountToClaim);
    setPendingEarningsState(0);
    setShowSharePayoutModal(true);
    if (onShowToast) {
      onShowToast(`${selectedCurrency.symbol}${amountToClaim.toLocaleString()} claimed to your wallet balance!`);
    }
  };

  const handleShareToWhatsApp = async () => {
    const formattedAmt = `${selectedCurrency.symbol}${(claimedPayoutAmount * selectedCurrency.rate).toLocaleString(undefined, {
      minimumFractionDigits: selectedCurrency.code === 'NGN' ? 0 : 2,
      maximumFractionDigits: 2
    })}`;
    const partnerId = user?.marketplazaId || 'MP-88210-NG';
    const shareText = `*Marketplaza Payday Settlement Claimed!*\n\nI just received my monthly payout of *${formattedAmt}* from Marketplaza!\n\nJoin Nigeria's #1 Social Marketplace & earn monthly passive commissions:\nhttps://marketplaza.ng/ref/${partnerId}`;

    setIsSharing(true);

    // 1. Try Native Web Share API with attached Custom Branded Image File (Supported on Mobile Apps & Browsers)
    if (flyerDataUrl && typeof navigator !== 'undefined' && navigator.canShare) {
      try {
        const file = dataUrlToFile(flyerDataUrl, `Marketplaza-Payday-Payout-${partnerId}.png`);
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'Marketplaza Payday Payout',
            text: shareText,
            files: [file],
          });
          if (onShowToast) {
            onShowToast('Payout flyer shared successfully!');
          }
          setIsSharing(false);
          return;
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') {
          setIsSharing(false);
          return;
        }
      }
    }

    // 2. Fallback / Desktop Flow: Auto-download the high-res flyer and launch WhatsApp with pre-filled writeup
    if (flyerDataUrl) {
      const link = document.createElement('a');
      link.download = `Marketplaza-Payday-Payout-${partnerId}.png`;
      link.href = flyerDataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }

    if (onShowToast) {
      onShowToast('Custom payout flyer downloaded! Opening WhatsApp...');
    }

    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`, '_blank');
    setIsSharing(false);
  };

  const handleDownloadFlyer = () => {
    if (!flyerDataUrl) return;
    const partnerId = user?.marketplazaId || 'MP-88210-NG';
    const link = document.createElement('a');
    link.download = `Marketplaza-Payday-Payout-${partnerId}.png`;
    link.href = flyerDataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (onShowToast) {
      onShowToast('Custom branded payout flyer saved to device!');
    }
  };

  const handleCopyProofText = () => {
    const formattedAmt = `${selectedCurrency.symbol}${(claimedPayoutAmount * selectedCurrency.rate).toLocaleString(undefined, {
      minimumFractionDigits: selectedCurrency.code === 'NGN' ? 0 : 2,
      maximumFractionDigits: 2
    })}`;
    const partnerId = user?.marketplazaId || 'MP-88210-NG';
    const shareText = `Marketplaza Payday Settlement Claimed! I just claimed ${formattedAmt} on Marketplaza! Join now: https://marketplaza.ng/ref/${partnerId}`;
    copyToClipboard(shareText);
    setCopiedShareText(true);
    setTimeout(() => setCopiedShareText(false), 2000);
    if (onShowToast) {
      onShowToast('Proof write-up copied to clipboard!');
    }
  };

  const isExecutingDepositRef = useRef(false);
  const isExecutingWithdrawalRef = useRef(false);
  const [bachsDepositSession, setBachsDepositSession] = useState<{
    amount: number;
    reference: string;
    authorizationUrl: string;
  } | null>(null);

  const handleDepositSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isExecutingDepositRef.current || isProcessing) return;
    const amount = Number(amountInput);
    if (!amount || amount <= 0) {
      setErrorMessage('Please enter a valid deposit amount');
      return;
    }

    // Testing (flag require_gateway_for_wallet_funding off): direct top-up, which the server also allows only while
    // the flag is off. Live (flag on): Bachs checkout; the wallet is credited once the payment is confirmed.
    if (!isGatewayRequiredForWalletFunding()) {
      onDeposit(amount, 'Direct Wallet Top-Up', false);
      handleCloseDepositModal();
      setAmountInput('1000');
      return;
    }

    isExecutingDepositRef.current = true;
    setErrorMessage('');
    setProcessingType('deposit');
    setProcessingStatus('processing');
    setIsProcessing(true);

    api.payments.initialize({
      provider: 'bachs',
      amount,
      currency: 'NGN',
      description: 'Marketplaza Wallet Top-Up',
      metadata: { type: 'wallet_funding', purpose: 'wallet_funding', user_id: currentUserId }
    })
      .then((initRes: any) => {
        if (!initRes?.status || !initRes?.data?.reference) {
          throw new Error(initRes?.message || 'Unable to initialize Bachs payment gateway.');
        }
        const ref = initRes.data.reference;
        const authUrl = initRes.data.checkout_url || initRes.data.authorization_url || '';
        setBachsDepositSession({
          amount,
          reference: ref,
          authorizationUrl: authUrl,
        });
        handleCloseDepositModal();
      })
      .catch((err: any) => {
        setErrorMessage(err?.message || 'Could not connect to Bachs payment gateway. Please try again.');
      })
      .finally(() => {
        isExecutingDepositRef.current = false;
        setIsProcessing(false);
      });
  };

  const handleVerifyAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(amountInput);
    if (!amount || amount <= 0) {
      setErrorMessage(`Please enter a valid ${transferActionType === 'send' ? 'transfer' : 'withdrawal'} amount`);
      return;
    }

    if (amount > balance) {
      setErrorMessage('Insufficient wallet balance for this transaction');
      return;
    }

    if (!accountNumber || accountNumber.trim().length !== 10) {
      setErrorMessage('Please enter a valid 10-digit Nigerian NUBAN account number');
      return;
    }

    const bankCode = NIGERIAN_BANKS.find(b => b.name === selectedProvider)?.code;
    if (!bankCode) {
      setErrorMessage('Please select the destination bank.');
      return;
    }

    setErrorMessage('');
    setIsVerifyingAccount(true);

    // Real bank name lookup through Bachs; the name must contain every word of the Marketplaza name
    try {
      const res: any = await api.wallet.resolveAccount({ bank_code: bankCode, account_number: accountNumber.trim() });
      if (!res?.status || !res.data?.account_name) {
        setErrorMessage(res?.message || 'Could not verify this bank account. Check the number and bank.');
        return;
      }
      if (!res.data.matches_profile_name) {
        setErrorMessage(`This account belongs to ${res.data.account_name}, which does not match your Marketplaza name. Withdrawals can only go to your own account.`);
        return;
      }
      setResolvedAccountName(res.data.account_name);
      setWithdrawStep('confirm');
    } catch {
      setErrorMessage('Could not reach the server to verify this account. Please try again.');
    } finally {
      setIsVerifyingAccount(false);
    }
  };

  const [showPinModal, setShowPinModal] = useState(false);
  const [showChangePinModal, setShowChangePinModal] = useState(false);
  const [changePinInitialMode, setChangePinInitialMode] = useState<'change' | 'reset'>('change');

  const executeWithdrawal = async (pin: string) => {
    if (isExecutingWithdrawalRef.current) return;
    isExecutingWithdrawalRef.current = true;
    const amount = Number(amountInput);
    const selectedBankCode = NIGERIAN_BANKS.find(b => b.name === selectedProvider)?.code;
    if (!selectedBankCode) {
      isExecutingWithdrawalRef.current = false;
      setProcessingType('withdraw');
      setProcessingStatus('error');
      setIsProcessing(true);
      setProcessingError('Please select the destination bank before sending.');
      return;
    }
    setProcessingType('withdraw');
    setProcessingStatus('processing');
    setIsProcessing(true);

    try {
      const targetAccountName = (resolvedAccountName || user?.name || '').trim();
      const addRes = await api.wallet.addSettlementAccount({
        bank_code: selectedBankCode,
        account_number: accountNumber,
        account_name: targetAccountName
      }).catch(() => null);

      if (addRes && addRes.status === false) {
        isExecutingWithdrawalRef.current = false;
        setProcessingStatus('error');
        setProcessingError(addRes.message || 'Account name must tally with your Marketplaza full name.');
        return;
      }

      const wdRes = await api.wallet.withdraw({
        amount,
        bank_code: selectedBankCode,
        account_number: accountNumber,
        account_name: targetAccountName,
        pin
      }).catch(() => null);

      if (!wdRes) {
        isExecutingWithdrawalRef.current = false;
        setProcessingStatus('error');
        setProcessingError('Could not reach the server. Your wallet was not debited.');
        return;
      }

      if (wdRes && wdRes.status === false) {
        isExecutingWithdrawalRef.current = false;
        setProcessingStatus('error');
        setProcessingError(wdRes.message || 'Withdrawal rejected by ledger.');
        return;
      }

      const actionLabel = transferActionType === 'send' ? 'Transfer' : 'Payout';
      const success = onWithdraw(amount, `${actionLabel} to ${selectedProvider} (${targetAccountName || accountNumber})`);
      isExecutingWithdrawalRef.current = false;
      if (!success) {
        setProcessingStatus('error');
        setProcessingError('Withdrawal authorization failed. Insufficient funds or provider timeout.');
        return;
      }
      setIsProcessing(false);
      setShowWithdrawModal(false);
      setWithdrawStep('input');
      setResolvedAccountName('');
      setAmountInput('1000');
      setAccountNumber('');
    } catch {
      isExecutingWithdrawalRef.current = false;
      setProcessingStatus('error');
      setProcessingError('Withdrawal failed. Please try again.');
    }
  };

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isExecutingWithdrawalRef.current || isProcessing) return;
    const amount = Number(amountInput);
    if (!amount || amount <= 0) {
      setErrorMessage('Please enter a valid withdrawal amount');
      return;
    }

    if (amount > balance) {
      setErrorMessage('Insufficient wallet balance for this payout');
      return;
    }

    setErrorMessage('');

    // BVN and NIN are strictly only required when AML controls are enabled and a seller initiates external bank withdrawal
    if (isAmlControlsEnabled() && !isBvnNinVerified) {
      setShowWithdrawKycModal(true);
      return;
    }

    // Prompt OPay/PalmPay-style 4-digit Transaction PIN before funds leave wallet
    setShowPinModal(true);
  };

  // Dynamic transactions filter
  const filteredTransactions = transactions.filter(t => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'deposits') return t.type === 'deposit';
    if (activeFilter === 'withdrawals') return t.type === 'withdraw';
    if (activeFilter === 'earnings') {
      return t.type === 'earning' || 
             t.description?.toLowerCase().includes('commission') || 
             t.description?.toLowerCase().includes('earning');
    }
    return true;
  });

  return (
    <div id="wallet-tab-container" className={`flex-1 flex flex-col overflow-hidden relative select-none transition-colors duration-300 ${
      theme === 'dark' ? 'bg-[#111111] text-white' : 'bg-neutral-50 text-black'
    }`}>
      
      {/* Wallet screen top header */}
      <div className={`h-12 border-b px-4 flex items-center justify-between shrink-0 transition-colors duration-300 ${
        theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-neutral-100'
      }`}>
        <div className="flex items-center gap-2">
          <span className={`font-display font-extrabold text-base ${theme === 'dark' ? 'text-white' : 'text-black'}`}>Wallet</span>
          {walletStatus === 'ACTIVE' && (
            <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              Active
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="text-orange-600 dark:text-orange-400 text-[10px] font-extrabold flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400 shrink-0" />
            <span className="tracking-tight">Escrow Ledger</span>
          </div>
        </div>
      </div>

      {/* Content wrapper */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-4 pb-24 max-w-4xl mx-auto w-full">
        {isCheckingWallet ? (
          <div className="py-20 flex flex-col items-center justify-center text-center">
            <Loader2 className="w-8 h-8 text-orange-500 animate-spin mb-3" />
            <p className="text-xs text-neutral-400">Loading your Marketplaza Wallet...</p>
          </div>
        ) : (
          <>
            {/* Neobank Obsidian Card with Metallic Shimmer */}
            <div className="bg-gradient-to-br from-neutral-900 via-[#181818] to-neutral-950 border border-neutral-700/80 rounded-2xl p-4 text-white shadow-2xl relative flex flex-col gap-3 overflow-hidden">
              {/* Subtle metallic hairline and ambient glow */}
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute -right-8 -top-8 w-40 h-40 bg-orange-500/10 rounded-full blur-3xl"></div>
                <div className="absolute -left-8 -bottom-8 w-40 h-40 bg-amber-500/10 rounded-full blur-3xl"></div>
                <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-orange-500/40 to-transparent"></div>
              </div>

              {/* Top Row: Wallet Name + Eye Toggle & Currency Selector Dropdown */}
              <div className="flex justify-between items-center relative z-20">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-[#FF6B00] shadow-[0_0_8px_rgba(255,107,0,0.8)]"></div>
                  <span className="font-extrabold text-[11px] tracking-tight text-white/95 uppercase">Marketplaza Wallet</span>
                  <button 
                    onClick={() => setShowBalance(!showBalance)}
                    className="p-1 rounded-full hover:bg-white/10 text-neutral-400 hover:text-white transition-colors cursor-pointer"
                    title={showBalance ? "Hide Balance" : "Show Balance"}
                  >
                    {showBalance ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {/* Currency Selector Pill */}
                <div className="relative">
                  <button
                    onClick={() => setShowCurrencyDropdown(!showCurrencyDropdown)}
                    className="bg-neutral-800/90 hover:bg-neutral-700/90 backdrop-blur-md px-2.5 py-1 rounded-full flex items-center gap-1.5 border border-neutral-700 text-white font-extrabold text-[10px] cursor-pointer transition-all active:scale-95 shadow-sm"
                  >
                    <span className="text-xs">{selectedCurrency.flag}</span>
                    <span>{selectedCurrency.code}</span>
                    <ChevronDown className={`w-3 h-3 text-neutral-400 transition-transform duration-200 ${showCurrencyDropdown ? 'rotate-180' : ''}`} />
                  </button>

                  {/* Currency Dropdown Menu - Unclipped with max height scrolling */}
                  {showCurrencyDropdown && (
                    <>
                      <div 
                        className="fixed inset-0 z-40" 
                        onClick={() => setShowCurrencyDropdown(false)}
                      />
                      <div className="absolute right-0 mt-2 w-48 max-h-56 overflow-y-auto bg-neutral-900/95 border border-neutral-700/90 backdrop-blur-xl rounded-2xl shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                        <div className="px-3 py-1 text-[9px] font-bold text-neutral-400 uppercase tracking-wider border-b border-neutral-800 sticky top-0 bg-neutral-900/95 backdrop-blur-md">
                          Switch Currency
                        </div>
                        {CURRENCIES.map((curr) => (
                          <button
                            key={curr.code}
                            onClick={() => {
                              setSelectedCurrency(curr);
                              setShowCurrencyDropdown(false);
                            }}
                            className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-orange-900/40 transition-colors text-xs cursor-pointer ${
                              selectedCurrency.code === curr.code ? 'text-orange-400 font-extrabold bg-orange-950/60' : 'text-neutral-200 font-medium'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-base">{curr.flag}</span>
                              <span className="font-bold">{curr.code}</span>
                            </div>
                            <span className="text-[10px] text-neutral-400 font-mono">{curr.symbol}</span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Dual Balance Section: Available Balance & Escrow-Locked Balance */}
              <div className="relative z-10 grid grid-cols-2 gap-3 pt-1 border-t border-white/5">
                <div className="space-y-0.5">
                  <span className="text-[9px] font-bold text-neutral-400 block uppercase tracking-wider">Available Balance</span>
                  <h1 className="text-xl sm:text-2xl font-black font-display tracking-tight text-white drop-shadow-xs leading-tight">
                    {showBalance ? (
                      `${selectedCurrency.symbol}${convertedBalance.toLocaleString(undefined, { 
                        minimumFractionDigits: selectedCurrency.code === 'NGN' ? 0 : 2, 
                        maximumFractionDigits: 2 
                      })}`
                    ) : (
                      `${selectedCurrency.symbol}••••••`
                    )}
                  </h1>
                </div>

                <div className="space-y-0.5 text-right flex flex-col items-end justify-center">
                  <span className="text-[9px] font-bold text-neutral-400 flex items-center gap-1 uppercase tracking-wider">
                    <Lock className="w-2.5 h-2.5 text-[#FF6B00]" />
                    <span>Pending Orders</span>
                  </span>
                  <div className="text-sm sm:text-base font-bold font-mono text-neutral-200">
                    {showBalance ? (
                      `${selectedCurrency.symbol}${((pendingOrdersAmount || 0) * selectedCurrency.rate).toLocaleString(undefined, {
                        minimumFractionDigits: selectedCurrency.code === 'NGN' ? 0 : 2,
                        maximumFractionDigits: 2
                      })}`
                    ) : (
                      `${selectedCurrency.symbol}••••`
                    )}
                  </div>
                  <span className="text-[8.5px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.2 rounded border border-emerald-500/20">
                    Awaiting Release
                  </span>
                </div>
              </div>
            </div>

            {/* DEDICATED QUICK ACTIONS CARD: ADD MONEY, SEND, WITHDRAW, HISTORY */}
            <div className={`rounded-2xl p-2 sm:p-2.5 border transition-all duration-300 ${
              theme === 'dark' 
                ? 'bg-[#181818] border-neutral-800 text-white shadow-sm' 
                : 'bg-white border-neutral-200/90 text-neutral-900 shadow-xs'
            }`}>
              <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                {/* ADD MONEY */}
                <button
                  id="wallet-btn-deposit"
                  onClick={() => { setShowDepositModal(true); setShowWithdrawModal(false); setErrorMessage(''); }}
                  className={`group py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 ${
                    theme === 'dark'
                      ? 'hover:bg-neutral-800/80 text-neutral-200'
                      : 'hover:bg-orange-50/70 text-neutral-700'
                  }`}
                >
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-orange-500/10 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 flex items-center justify-center transition-transform group-hover:scale-110 shadow-2xs border border-orange-500/20">
                    <ArrowDownLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <span className="font-bold text-[10.5px] sm:text-[11px] tracking-tight truncate">Add Money</span>
                </button>

                {/* SEND */}
                <button
                  id="wallet-btn-send"
                  onClick={() => { 
                    setTransferActionType('send');
                    setWithdrawStep('input'); 
                    setResolvedAccountName(''); 
                    setShowWithdrawModal(true); 
                    setErrorMessage(''); 
                  }}
                  className={`group py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 ${
                    theme === 'dark'
                      ? 'hover:bg-neutral-800/80 text-neutral-200'
                      : 'hover:bg-blue-50/70 text-neutral-700'
                  }`}
                >
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-500/10 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center transition-transform group-hover:scale-110 shadow-2xs border border-blue-500/20">
                    <Send className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <span className="font-bold text-[10.5px] sm:text-[11px] tracking-tight truncate">Send</span>
                </button>

                {/* WITHDRAW */}
                <button
                  id="wallet-btn-withdraw"
                  onClick={() => { 
                    setTransferActionType('withdraw');
                    setWithdrawStep('input'); 
                    setResolvedAccountName(''); 
                    setShowWithdrawModal(true); 
                    setErrorMessage(''); 
                  }}
                  className={`group py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 ${
                    theme === 'dark'
                      ? 'hover:bg-neutral-800/80 text-neutral-200'
                      : 'hover:bg-emerald-50/70 text-neutral-700'
                  }`}
                >
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center transition-transform group-hover:scale-110 shadow-2xs border border-emerald-500/20">
                    <ArrowUpRight className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <span className="font-bold text-[10.5px] sm:text-[11px] tracking-tight truncate">Withdraw</span>
                </button>

                {/* TRANSACTIONS / HISTORY */}
                <button
                  id="wallet-btn-transactions"
                  onClick={() => {
                    document.getElementById('wallet-transaction-ledger')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className={`group py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 ${
                    theme === 'dark'
                      ? 'hover:bg-neutral-800/80 text-neutral-200'
                      : 'hover:bg-purple-50/70 text-neutral-700'
                  }`}
                >
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-purple-500/10 dark:bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center transition-transform group-hover:scale-110 shadow-2xs border border-purple-500/20">
                    <FileText className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <span className="font-bold text-[10.5px] sm:text-[11px] tracking-tight truncate">History</span>
                </button>
              </div>
            </div>


        {/* COMPACT & CLEAN EARNINGS / CLAIM CARD */}
        <div className={`rounded-2xl p-2.5 sm:p-3 border relative overflow-hidden transition-all duration-300 ${
          theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-white' : 'bg-white border-neutral-200 text-black shadow-xs'
        }`}>
          {/* Top Row Header - Compact & Small Text */}
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <div className="w-5 h-5 rounded-md bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0">
                <Calendar className="w-3 h-3" />
              </div>
              <div className="leading-tight">
                <span className="text-[8.5px] font-black uppercase tracking-wider text-neutral-400 block leading-none">
                  Earnings Card
                </span>
                <span className="text-[9.5px] font-semibold text-neutral-500 dark:text-neutral-400 mt-0.5 block leading-tight">
                  Settles on the {ordinalDay(Number(earlyWithdrawalCfg.payout_day) || 1)} of every month
                </span>
              </div>
            </div>
            <span className="text-[8px] font-bold text-orange-500 bg-orange-500/10 px-2 py-0.5 rounded-full border border-orange-500/20">
              Eligible Earnings
            </span>
          </div>

          {/* Core Metrics 3-Column Display - BIGGER Inner Black Card */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3 py-4 sm:py-5 px-3 sm:px-4 rounded-xl bg-neutral-950 dark:bg-black text-white border border-neutral-800 shadow-md items-start">
            {/* Pending Earnings */}
            <div className="flex flex-col min-w-0 pr-1.5 sm:pr-2.5 border-r border-neutral-800">
              <span className="text-[8px] sm:text-[9px] font-extrabold uppercase tracking-wider text-neutral-400 block leading-tight">
                Pending Earnings
              </span>
              <div className="text-sm sm:text-base md:text-lg font-black font-display text-orange-400 mt-1 whitespace-nowrap">
                {selectedCurrency.symbol}{(pendingEarningsState * selectedCurrency.rate).toLocaleString(undefined, {
                  minimumFractionDigits: selectedCurrency.code === 'NGN' ? 0 : 2,
                  maximumFractionDigits: 2
                })}
              </div>
            </div>

            {/* Total Earned */}
            <div className="flex flex-col min-w-0 px-1 sm:px-2 border-r border-neutral-800">
              <span className="text-[7.5px] sm:text-[8px] font-extrabold uppercase tracking-tight text-neutral-400 block leading-tight truncate">
                Total Earned
              </span>
              <div className="text-xs sm:text-sm md:text-[15px] font-black font-display text-emerald-400 mt-1 whitespace-nowrap overflow-hidden text-ellipsis">
                {selectedCurrency.symbol}{(totalEarnedState * selectedCurrency.rate).toLocaleString(undefined, {
                  minimumFractionDigits: selectedCurrency.code === 'NGN' ? 0 : 2,
                  maximumFractionDigits: 2
                })}
              </div>
            </div>

            {/* Next Payout */}
            <div className="flex flex-col min-w-0 pl-1.5 sm:pl-2.5">
              <span className="text-[8px] sm:text-[9px] font-extrabold uppercase tracking-wider text-neutral-400 block leading-tight">
                Next Payout
              </span>
              <div className="text-sm sm:text-base md:text-lg font-black font-display text-white mt-1 whitespace-nowrap">
                {ordinalDay(Number(earlyWithdrawalCfg.payout_day) || 1)}
              </div>
            </div>
          </div>

          {/* Eligible Commission Breakdown Footnote */}
          <div className="mt-1.5 px-0.5 text-[8.5px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
            All app earnings route here (Reseller commissions, 0.5% Referrals, 0.5% Partner GMV, Subscriptions) except direct product sales which release directly to your main wallet.
          </div>

          {/* Action Row - Compact & Small Text */}
          <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-neutral-100 dark:border-neutral-800/80">
            <div className="text-[9px] text-neutral-400 font-medium flex items-center gap-1">
              {isPayday ? (
                <span className="text-emerald-500 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 shrink-0" /> Eligible to Claim
                </span>
              ) : (
                <span className="flex items-center gap-1 text-neutral-400">
                  <Clock className="w-3 h-3 shrink-0" /> Unlocks on the {ordinalDay(Number(earlyWithdrawalCfg.payout_day) || 1)}
                </span>
              )}
            </div>

            {/* Subtle Claim Button */}
            <button
              type="button"
              onClick={handleClaimClick}
              disabled={!isPayday || pendingEarningsState <= 0}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all flex items-center gap-1 cursor-pointer shrink-0 ${
                isPayday && pendingEarningsState > 0
                  ? 'bg-orange-500 hover:bg-orange-600 text-white shadow-xs active:scale-95'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-400 dark:text-neutral-500 border border-neutral-200 dark:border-neutral-700 opacity-60 cursor-not-allowed'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>Claim</span>
            </button>
          </div>
        </div>

        {/* OPay / PalmPay Style Transaction Security Bar */}
        <div className={`rounded-2xl px-3.5 py-2.5 border flex items-center justify-between transition-colors ${
          theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-neutral-200 shadow-xs'
        }`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0">
              <KeyRound className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className={`text-xs font-extrabold truncate ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                  4-Digit Payment PIN
                </span>
                <span className="bg-emerald-500/10 text-emerald-500 font-bold text-[8.5px] px-1.5 py-0.2 rounded-md uppercase tracking-wider">
                  Active
                </span>
              </div>
              <span className="text-[10px] text-neutral-400 block truncate">Protects withdrawals and wallet purchases</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setChangePinInitialMode('change');
              setShowChangePinModal(true);
            }}
            className="text-[11px] font-bold text-orange-500 hover:text-orange-600 dark:hover:text-orange-400 shrink-0 ml-2 px-2.5 py-1 rounded-lg bg-orange-500/10 hover:bg-orange-500/20 transition-colors cursor-pointer"
          >
            Change PIN
          </button>
        </div>

        {/* Ledger Transaction History List with Filters */}
        <div id="wallet-transaction-ledger" className="space-y-3">
          <div className="flex items-center justify-between gap-1.5 min-w-0">
            <h4 className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider truncate min-w-0 flex-1">Transaction Ledger</h4>
            
            {/* Filter Pills */}
            <div className="flex gap-1 items-center shrink-0 ml-auto overflow-x-auto no-scrollbar pr-0.5">
              {[
                { id: 'all', label: 'All' },
                { id: 'deposits', label: 'Deposits' },
                { id: 'withdrawals', label: 'Withdrawals' },
                { id: 'earnings', label: 'Earnings' },
              ].map(({ id, label }) => (
                <button
                  key={id}
                  onClick={() => setActiveFilter(id as any)}
                  className={`text-[8.5px] px-1.5 py-0.5 font-bold uppercase rounded-md tracking-tight transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    activeFilter === id
                      ? 'bg-orange-500 text-white'
                      : (theme === 'dark' ? 'bg-neutral-900 text-neutral-400 hover:text-white' : 'bg-neutral-200/60 text-neutral-600 hover:bg-neutral-200')
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          
          {filteredTransactions.length === 0 ? (
            <div className={`rounded-2xl p-6 border text-center transition-colors ${
              theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-neutral-200'
            }`}>
              <RefreshCw className="w-7 h-7 text-neutral-300 mx-auto mb-2 animate-spin-slow" />
              <h5 className={`font-bold text-xs ${theme === 'dark' ? 'text-white' : 'text-black'}`}>No matching transactions</h5>
              <p className="text-[11px] text-neutral-500 mt-0.5">We couldn't find any activities in this ledger category.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredTransactions.map((t) => {
                const isPositive = t.type === 'deposit' || t.type === 'earning';
                const isEarn = t.type === 'earning' || t.description?.toLowerCase().includes('commission') || t.description?.toLowerCase().includes('earning');
                return (
                  <div key={t.id} className={`border rounded-xl p-3 flex justify-between items-center shadow-xs transition-colors ${
                    theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-neutral-200'
                  }`}>
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                        isEarn 
                          ? 'bg-orange-50 text-orange-500 dark:bg-orange-950/20 dark:text-orange-400' 
                          : isPositive 
                            ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400' 
                            : 'bg-red-50 text-red-500 dark:bg-red-950/20 dark:text-red-400'
                      }`}>
                        {isPositive ? <ArrowDownLeft className="w-4.5 h-4.5" /> : <ArrowUpRight className="w-4.5 h-4.5" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <h5 className={`text-xs font-bold truncate leading-tight min-w-0 flex-1 ${theme === 'dark' ? 'text-white' : 'text-black'}`}>{t.description}</h5>
                          {isEarn && (
                            <span className="bg-orange-500/10 text-orange-500 font-bold text-[8px] px-1.5 py-0.5 rounded uppercase tracking-wider shrink-0 whitespace-nowrap">
                              Earnings
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-neutral-400 mt-1 block">{t.date} • Ref: {t.reference}</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className={`text-xs font-extrabold block ${
                        isEarn 
                          ? 'text-orange-500' 
                          : isPositive 
                            ? 'text-emerald-600 dark:text-emerald-400' 
                            : (theme === 'dark' ? 'text-white' : 'text-black')
                      }`}>
                        {isPositive ? '+' : '-'}{selectedCurrency.symbol}{(t.amount * selectedCurrency.rate).toLocaleString(undefined, { minimumFractionDigits: selectedCurrency.code === 'NGN' ? 0 : 2, maximumFractionDigits: 2 })}
                      </span>
                      <span className="text-[9px] text-neutral-400 block">Secured</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        </>
        )}

      </div>

      {/* NEW DIRECT VIRTUAL ACCOUNT DEPOSIT MODAL */}
      {showDepositModal && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end">
          <div className={`rounded-t-[28px] w-full p-6 space-y-4 shadow-2xl transition-colors duration-300 max-h-[85%] overflow-y-auto ${
            theme === 'dark' ? 'bg-[#181818] text-white' : 'bg-white text-black'
          }`}>
            <div className={`flex justify-between items-center border-b pb-3 ${
              theme === 'dark' ? 'border-neutral-800' : 'border-neutral-200'
            }`}>
              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-neutral-400">Fund Your Wallet</h4>
                <p className="text-[11px] text-neutral-500 mt-0.5">Transfer money directly to your Marketplaza virtual account.</p>
              </div>
              <button 
                type="button" 
                onClick={handleCloseDepositModal} 
                className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-500 hover:text-orange-500 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Top-Up via Bachs Gateway */}
            <div className={`rounded-xl p-4 border text-center relative overflow-hidden ${
              theme === 'dark' ? 'bg-[#121212] border-neutral-800' : 'bg-orange-50/60 border-orange-100'
            }`}>
              <div className="flex items-center justify-center gap-1.5 mb-1.5">
                <CreditCard className="w-4 h-4 text-orange-500" />
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-800 dark:text-neutral-200">
                  Instant Top-Up via Bachs
                </span>
              </div>
              <p className="text-[11px] text-neutral-500 leading-relaxed max-w-sm mx-auto">
                Fund your Marketplaza ledger balance instantly using Debit Card, USSD, or Bank Transfer through our secure Bachs payment gateway.
              </p>
            </div>

            {/* DEPOSIT FORM */}
            <form onSubmit={handleDepositSubmit} className="space-y-4 pt-2">
              <div className="border-t border-dashed border-neutral-200 dark:border-neutral-800 pt-3">
                <div className="flex items-center gap-1.5 mb-2">
                  <ArrowDownLeft className="w-3.5 h-3.5 text-orange-500" />
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-orange-500">
                    Deposit Amount
                  </span>
                </div>
                <p className="text-[10px] text-neutral-500 leading-normal mb-3">
                  Select or enter the amount you want to credit to your Marketplaza ledger balance.
                </p>
                
                {errorMessage && (
                  <span className="text-xs text-red-500 font-semibold block mb-2">{errorMessage}</span>
                )}

                {/* Quick amount selectors */}
                <div className="grid grid-cols-4 gap-2 mb-3">
                  {[1000, 2500, 5000, 10000].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setAmountInput(String(val))}
                      className={`py-1.5 rounded-lg text-[10px] font-bold transition-all border cursor-pointer ${
                        Number(amountInput) === val
                          ? 'bg-orange-500 text-white border-orange-500'
                          : (theme === 'dark'
                            ? 'bg-neutral-900 hover:bg-neutral-800 border-neutral-800 text-neutral-200'
                            : 'bg-neutral-50 hover:bg-neutral-100 border-neutral-200 text-neutral-800')
                      }`}
                    >
                      +{currencySymbol}{val.toLocaleString()}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  <div>
                    <label className={`block text-[9px] font-bold uppercase tracking-wider mb-1 ${
                      theme === 'dark' ? 'text-neutral-400' : 'text-neutral-700'
                    }`}>Amount Transferred ({currencySymbol})</label>
                    <input 
                      type="number" 
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      placeholder="e.g. 1000" 
                      className={`w-full px-3 py-2 border rounded-xl text-xs font-bold text-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500/30 focus:border-orange-500 transition-all ${
                        theme === 'dark' 
                          ? 'bg-[#121212] border-neutral-800 text-white placeholder-neutral-500 focus:bg-[#121212]' 
                          : 'bg-neutral-50 border-neutral-200 text-black placeholder-neutral-400 focus:bg-white'
                      }`}
                      required
                    />
                  </div>
                  {Number(amountInput) > 0 && (
                    <div className={`rounded-xl border px-3 py-2 text-[11px] space-y-1 ${theme === 'dark' ? 'border-neutral-800 bg-neutral-900/60' : 'border-neutral-200 bg-neutral-50'}`}>
                      <div className="flex justify-between text-neutral-500">
                        <span>Processing fee</span>
                        <span>-{currencySymbol}{depositFee.toLocaleString()}</span>
                      </div>
                      <div className={`flex justify-between font-bold ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                        <span>Added to your wallet</span>
                        <span>{currencySymbol}{Math.max(0, Number(amountInput) - depositFee).toLocaleString()}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <button 
                type="submit"
                disabled={isProcessing}
                className="w-full h-11 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white rounded-xl font-bold text-xs shadow-xs cursor-pointer transition-all active:scale-[0.98]"
              >
                {isProcessing && processingType === 'deposit' ? 'Processing Deposit...' : `Fund Ledger with ${currencySymbol}${Number(amountInput || 0).toLocaleString()}`}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Withdraw / Send Input & Account Name Verification Modal Overlay */}
      {showWithdrawModal && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end">
          {withdrawStep === 'input' ? (
            <form onSubmit={handleVerifyAccount} className={`rounded-t-[28px] w-full p-6 space-y-4 shadow-2xl transition-colors duration-300 ${
              theme === 'dark' ? 'bg-[#181818] text-white' : 'bg-white text-black'
            }`}>
              <div className={`flex justify-between items-center border-b pb-3 ${
                theme === 'dark' ? 'border-neutral-800' : 'border-neutral-200'
              }`}>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                    {transferActionType === 'send' ? 'Send Money to Bank' : 'Withdraw to Bank'}
                  </h4>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    {transferActionType === 'send' 
                      ? 'Instant transfer to any bank or mobile money account.' 
                      : 'Enter account details for automatic account resolution.'}
                  </p>
                </div>
                <button 
                  type="button" 
                  onClick={() => setShowWithdrawModal(false)} 
                  className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-500 hover:text-orange-500 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {errorMessage && (
                <span className="text-xs text-red-500 font-semibold block">{errorMessage}</span>
              )}

              <div>
                <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${
                  theme === 'dark' ? 'text-neutral-400' : 'text-neutral-700'
                }`}>
                  {transferActionType === 'send' ? 'Transfer Amount' : 'Withdrawal Amount'} ({currencySymbol})
                </label>
                <input 
                  type="number" 
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="e.g. 10000" 
                  className={`w-full px-3.5 py-2.5 border rounded-xl text-sm font-bold text-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500/30 focus:border-orange-500 transition-all ${
                    theme === 'dark' 
                      ? 'bg-[#121212] border-neutral-800 text-white placeholder-neutral-500 focus:bg-[#121212]' 
                      : 'bg-neutral-50 border-neutral-200 text-black placeholder-neutral-400 focus:bg-white'
                  }`}
                  required
                />
                <span className="text-[10px] text-neutral-400 mt-1 block">Maximum available: {currencySymbol}{balance.toLocaleString()}</span>
                {transferActionType === 'withdraw' && Number(amountInput) > 0 && (() => {
                  const amt = Number(amountInput);
                  const fee = earlyWithdrawalCfg.enabled && !earlyWithdrawalCfg.is_payday
                    ? (earlyWithdrawalCfg.fee_type === 'fixed'
                      ? earlyWithdrawalCfg.fee_value
                      : Math.round(amt * (earlyWithdrawalCfg.fee_value / 100) * 100) / 100)
                    : 0;
                  const net = Math.max(0, amt - fee - withdrawalTransferFee);
                  return (
                    <div className={`mt-2 p-2.5 rounded-xl border text-[11px] space-y-1 ${
                      theme === 'dark' ? 'bg-neutral-900 border-neutral-800 text-neutral-300' : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}>
                      <div className="flex justify-between">
                        <span>
                          {earlyWithdrawalCfg.is_payday
                            ? `Scheduled Payday (${ordinalDay(Number(earlyWithdrawalCfg.payout_day) || 1)})`
                            : `Early Withdrawal Charge (${earlyWithdrawalCfg.fee_type === 'fixed' ? `${currencySymbol}${earlyWithdrawalCfg.fee_value}` : `${earlyWithdrawalCfg.fee_value}%`})`}
                        </span>
                        <span className={fee > 0 ? 'text-amber-500 font-bold' : 'text-emerald-500 font-bold'}>
                          {fee > 0 ? `-${currencySymbol}${fee.toLocaleString()}` : `${currencySymbol}0 (Free on the ${ordinalDay(Number(earlyWithdrawalCfg.payout_day) || 1)})`}
                        </span>
                      </div>
                      {withdrawalTransferFee > 0 && (
                        <div className="flex justify-between">
                          <span>Bank transfer fee</span>
                          <span className="font-bold">-{currencySymbol}{withdrawalTransferFee.toLocaleString()}</span>
                        </div>
                      )}
                      <div className="flex justify-between font-bold border-t border-neutral-700/30 pt-1">
                        <span>Net Payout to Bank</span>
                        <span className="text-emerald-500">{currencySymbol}{net.toLocaleString()}</span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="space-y-3 sm:space-y-0 sm:grid sm:grid-cols-2 sm:gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className={`block text-xs font-bold uppercase tracking-wider ${
                      theme === 'dark' ? 'text-neutral-400' : 'text-neutral-700'
                    }`}>Destination Bank</label>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setShowBankPickerModal(true)}
                    className={`w-full px-3.5 py-2.5 border rounded-xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer text-left focus:outline-none focus:ring-1 focus:ring-orange-500/30 focus:border-orange-500 ${
                      theme === 'dark' 
                        ? 'bg-[#121212] border-neutral-800 text-white hover:border-orange-500/50' 
                        : 'bg-neutral-50 border-neutral-200 text-black hover:border-orange-500/50'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 pr-1">
                      <Building2 className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                      <span className="truncate">{selectedProvider || 'Select Bank'}</span>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0 text-orange-500 font-bold text-[10px]">
                      <span>Choose</span>
                      <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
                    </div>
                  </button>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className={`block text-xs font-bold uppercase tracking-wider ${
                      theme === 'dark' ? 'text-neutral-400' : 'text-neutral-700'
                    }`}>Recipient Account No.</label>
                    <span className="text-[10px] font-mono text-neutral-400">10 Digits</span>
                  </div>
                  <input 
                    type="text" 
                    inputMode="numeric"
                    maxLength={10}
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ''))}
                    placeholder="e.g. 0123456789" 
                    className={`w-full px-3.5 py-2.5 border rounded-xl text-xs font-mono tracking-wider focus:outline-none focus:ring-1 focus:ring-orange-500/30 focus:border-orange-500 transition-all ${
                      theme === 'dark' 
                        ? 'bg-[#121212] border-neutral-800 text-white placeholder-neutral-500 caret-orange-500 focus:bg-[#121212]' 
                        : 'bg-neutral-50 border-neutral-200 text-black placeholder-neutral-400 focus:bg-white'
                    }`}
                    required
                  />
                </div>
              </div>

              <button 
                type="submit"
                disabled={isVerifyingAccount}
                className="w-full h-12 rounded-xl font-bold text-xs shadow-xs disabled:opacity-50 cursor-pointer transition-all active:scale-[0.98] bg-orange-500 text-white hover:bg-orange-600 flex items-center justify-center gap-2"
              >
                {isVerifyingAccount ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>Resolving Account Name...</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4" />
                    <span>Verify Account & Continue</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            /* Step 2: Account Name Resolution & Confirmation Screen */
            <form onSubmit={handleWithdrawSubmit} className={`rounded-t-[28px] w-full p-6 space-y-4 shadow-2xl transition-colors duration-300 ${
              theme === 'dark' ? 'bg-[#181818] text-white' : 'bg-white text-black'
            }`}>
              <div className={`flex justify-between items-center border-b pb-3 ${
                theme === 'dark' ? 'border-neutral-800' : 'border-neutral-200'
              }`}>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                    {transferActionType === 'send' ? 'Confirm Recipient & Send' : 'Confirm Recipient Account'}
                  </h4>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    {transferActionType === 'send' 
                      ? 'Please verify recipient details before authorizing transfer.' 
                      : 'Please verify the name found before authorizing payout.'}
                  </p>
                </div>
                <button 
                  type="button" 
                  onClick={() => setShowWithdrawModal(false)} 
                  className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-500 hover:text-orange-500 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Resolved Bank Account Display Card */}
              <div className={`p-4 rounded-2xl border space-y-3 ${
                theme === 'dark' 
                  ? 'bg-emerald-950/20 border-emerald-500/30 text-white' 
                  : 'bg-emerald-50/70 border-emerald-200 text-black'
              }`}>
                <div className="flex items-center justify-between border-b border-emerald-500/20 pb-2.5">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase text-emerald-600 dark:text-emerald-400 block tracking-wider">Account Name Found</span>
                    <h3 className="text-base font-black text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5 mt-0.5">
                      <span>{resolvedAccountName}</span>
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    </h3>
                  </div>
                  <div className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-300 flex items-center gap-1 shrink-0">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Verified</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] text-neutral-500 dark:text-neutral-400 block uppercase">Destination Bank</span>
                    <span className="font-bold">{selectedProvider}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-neutral-500 dark:text-neutral-400 block uppercase">Account Number</span>
                    <span className="font-bold font-mono">{accountNumber}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-neutral-500 dark:text-neutral-400 block uppercase">Transfer Amount</span>
                    <span className="font-black text-orange-500">{currencySymbol}{Number(amountInput).toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-neutral-500 dark:text-neutral-400 block uppercase">Transfer Fee</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">Free (₦0.00)</span>
                  </div>
                </div>
              </div>

              {/* Confirmation Buttons */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button 
                  type="button"
                  onClick={() => setWithdrawStep('input')}
                  className={`h-11 rounded-xl font-bold text-xs border cursor-pointer transition-all active:scale-[0.98] ${
                    theme === 'dark' 
                      ? 'border-neutral-700 bg-neutral-800 text-neutral-200 hover:bg-neutral-700' 
                      : 'border-neutral-200 bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  Change Details
                </button>
                <button 
                  type="submit"
                  disabled={isProcessing}
                  className="h-11 rounded-xl font-bold text-xs shadow-xs disabled:opacity-50 cursor-pointer transition-all active:scale-[0.98] bg-orange-500 text-white hover:bg-orange-600 flex items-center justify-center gap-1.5"
                >
                  <span>{transferActionType === 'send' ? 'Confirm & Send Money' : 'Confirm & Pay Out'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Comprehensive Nigerian Bank Picker Modal */}
      <NigerianBankPickerModal
        isOpen={showBankPickerModal}
        onClose={() => setShowBankPickerModal(false)}
        selectedBank={selectedProvider}
        onSelectBank={(bankName) => {
          setSelectedProvider(bankName);
          setResolvedAccountName('');
        }}
        theme={theme}
      />

      <ProcessingOverlay 
        isOpen={isProcessing}
        title={processingType === 'deposit' ? 'Processing Deposit' : (transferActionType === 'send' ? 'Processing Bank Transfer' : 'Processing Withdrawal')}
        subtitle={
          processingType === 'deposit'
            ? 'Verifying bank transfer and crediting your Marketplaza wallet balance...'
            : `${transferActionType === 'send' ? 'Sending funds to' : 'Submitting payout request to'} ${selectedProvider}...`
        }
        status={processingStatus}
        errorMessage={processingError}
        onRetry={() => {
          if (processingType === 'deposit') handleDepositSubmit({ preventDefault: () => {} } as any);
          else handleWithdrawSubmit({ preventDefault: () => {} } as any);
        }}
        onCancel={() => setIsProcessing(false)}
        theme={theme}
      />

      {/* SHARE PAYOUT PROOF MODAL WITH CUSTOM BRANDED FLYER */}
      {showSharePayoutModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-3.5 sm:p-4 overflow-y-auto">
          <div className={`w-full max-w-sm rounded-3xl p-4 sm:p-5 border shadow-2xl relative space-y-3.5 animate-in zoom-in-95 duration-200 my-auto ${
            theme === 'dark' ? 'bg-[#18181a] border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-900'
          }`}>
            {/* Top Header */}
            <div className="flex items-center justify-between border-b pb-2.5 border-neutral-200 dark:border-neutral-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm">Monthly Payday Payout</h4>
                  <span className="text-[10px] text-neutral-400 font-medium">Claimed & Settled</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSharePayoutModal(false)}
                className="w-7 h-7 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Custom Dynamic Branded Payday Flyer Preview */}
            <div className="relative rounded-2xl overflow-hidden border border-neutral-800 shadow-xl bg-neutral-950">
              {flyerDataUrl ? (
                <div className="relative group">
                  <img
                    src={flyerDataUrl}
                    alt="Marketplaza Payday Payout Receipt"
                    className="w-full aspect-square object-cover rounded-2xl"
                  />
                  <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-md text-[9px] font-black text-amber-400 border border-amber-400/30 shadow-sm flex items-center gap-1">
                    <Sparkles className="w-2.5 h-2.5" />
                    <span>Branded Receipt</span>
                  </div>
                </div>
              ) : (
                <div className="w-full aspect-square flex flex-col items-center justify-center p-6 text-center space-y-2 bg-gradient-to-br from-neutral-900 to-[#12141c]">
                  <Loader2 className="w-8 h-8 text-[#FF6B00] animate-spin" />
                  <span className="text-xs font-bold text-neutral-300">Generating Branded Payday Flyer...</span>
                  <span className="text-[10px] text-neutral-500">Stamping Marketplaza Logo & Payout Amount</span>
                </div>
              )}
            </div>

            {/* Share Actions */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleShareToWhatsApp}
                disabled={isSharing || isGeneratingFlyer}
                className="w-full py-2.5 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] active:scale-98 text-white font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-emerald-950/40 transition-all disabled:opacity-50"
              >
                {isSharing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Preparing Share...</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4" />
                    <span>Share on WhatsApp (Flyer + Caption)</span>
                  </>
                )}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleDownloadFlyer}
                  disabled={!flyerDataUrl}
                  className="py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800/60 font-bold text-[11px] text-neutral-700 dark:text-neutral-200 flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5 text-[#FF6B00]" />
                  <span>Save Image</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyProofText}
                  className="py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800/60 font-bold text-[11px] text-neutral-700 dark:text-neutral-200 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  {copiedShareText ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedShareText ? 'Copied!' : 'Copy Caption'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4-Digit Transaction PIN Authorization Modal for Payouts */}
      <TransactionPinModal
        isOpen={showPinModal}
        onClose={() => setShowPinModal(false)}
        onSuccess={(pin) => {
          setShowPinModal(false);
          executeWithdrawal(pin);
        }}
        title={transferActionType === 'send' ? 'Authorize Bank Transfer' : 'Authorize Payout Transfer'}
        amount={Number(amountInput)}
        currencySymbol={currencySymbol}
        description={`${transferActionType === 'send' ? 'Transfer' : 'Payout'} to ${selectedProvider} (${resolvedAccountName || accountNumber})`}
        theme={theme}
        onForgotPin={() => {
          setShowPinModal(false);
          setChangePinInitialMode('reset');
          setShowChangePinModal(true);
        }}
      />

      {/* Change / Reset PIN Settings Modal */}
      <ChangePinModal
        isOpen={showChangePinModal}
        onClose={() => setShowChangePinModal(false)}
        initialMode={changePinInitialMode}
        theme={theme}
        userEmail={user?.email}
      />

      {/* Seller Withdrawal Bank Payout KYC Verification (BVN/NIN strictly required for external payouts) */}
      {showWithdrawKycModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full relative">
            <WalletActivationModal
              userId={currentUserId}
              userName={currentUserName}
              userEmail={currentUserEmail}
              currentStatus={walletStatus}
              initialFailureReason={walletRecord?.failureReason}
              onClose={() => setShowWithdrawKycModal(false)}
              onActivated={(newWallet) => {
                setWalletRecord(newWallet);
                setWalletStatus('ACTIVE');
                setIsBvnNinVerified(true);
                try { localStorage.setItem('mpz_seller_kyc_verified', 'true'); } catch {}
                setShowWithdrawKycModal(false);
                setShowPinModal(true);
                if (onShowToast) onShowToast('Identity verified. Proceeding with withdrawal...');
              }}
              theme={theme}
            />
          </div>
        </div>
      )}

      {/* Bachs Payment Gateway Modal for Wallet Funding (when require_gateway_for_wallet_funding flag is ON) */}
      <BachsPaymentModal
        isOpen={Boolean(bachsDepositSession)}
        onClose={() => setBachsDepositSession(null)}
        amount={bachsDepositSession?.amount || 0}
        currencySymbol={currencySymbol}
        customerEmail={user?.email || currentUserEmail || 'customer@marketplaza.ng'}
        customerName={user?.name || currentUserName || 'Marketplaza User'}
        orderReference={bachsDepositSession?.reference || ''}
        authorizationUrl={bachsDepositSession?.authorizationUrl}
        paymentPurpose="wallet_funding"
        theme={theme === 'dark' ? 'dark' : 'light'}
        onPaymentSuccess={(verifiedRef) => {
          const fundedAmt = bachsDepositSession?.amount || 0;
          setBachsDepositSession(null);
          setAmountInput('1000');
          // payments/verify already credited the backend wallet idempotently, so pass skipBackendFund=true
          onDeposit(fundedAmt, `Bachs Gateway Top-Up (${verifiedRef})`, true);
          if (onShowToast) {
            onShowToast(`${currencySymbol}${fundedAmt.toLocaleString()} credited to your wallet via Bachs Gateway!`);
          }
        }}
      />

    </div>
  );
}
