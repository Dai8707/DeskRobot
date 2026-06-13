export type UserTier = 'free' | 'pro';

export interface User {
  id: string;
  phone?: string;
  nickname?: string;
  tier: UserTier;
  createdAt: string;
}

export interface Entitlement {
  tier: UserTier;
  ownedProductIds: string[];
  subscriptionExpiresAt?: string;
  petSlots: number;
  accessorySlots: number;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}
