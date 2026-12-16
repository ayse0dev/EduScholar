import api from './axios';

// Student GCash / Maya payout wallets, as the scholarship office sees them (treasury and admin only).

export type WalletStatus = 'verified' | 'pending' | 'identity_mismatch' | 'unlinked' | 'change_pending_review';
export type WalletReviewFilter = 'pending' | 'change_pending_review' | 'all';
export type WalletDecision = 'verify' | 'reject' | 'approve';

export interface ReviewWallet {
  id: number;
  studentId: number;
  provider: 'gcash' | 'maya';
  providerName: 'GCash' | 'Maya';
  linkingMethod: 'provider_oauth' | 'manual_fallback';
  verificationStatus: WalletStatus;
  walletMobileMasked: string | null;
  accountHolderMasked: string | null;
  identityMatchDetails: {
    mobileStatus?: 'matched' | 'different_from_profile_phone' | 'not_compared';
    discrepancies?: string[];
    kycVerified?: boolean;
  };
  reviewNotes?: string | null;
  createdAt?: string;
  updatedAt?: string;
  studentName: string;
  studentEmail: string;
  schoolStudentId: string | null;
}

export interface WalletDetails {
  walletId: number;
  providerName: string;
  verificationStatus: WalletStatus;
  linkingMethod: string;
  walletMobile: string;
  accountHolderName: string;
  disbursementId: string | null;
}

export const getWalletsForReview = (status: WalletReviewFilter) =>
  api.get<{ wallets: ReviewWallet[] }>('/wallets/review', { params: { status } });

export const reviewWallet = (walletId: number, decision: WalletDecision, notes?: string) =>
  api.post<{ wallet: ReviewWallet }>(`/wallets/${walletId}/review`, { decision, notes });

// Shows the full number and name. Every call is written to the audit log.
export const getWalletDetails = (walletId: number) => api.get<WalletDetails>(`/wallets/${walletId}/details`);
