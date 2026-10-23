export type OtpPurpose = 'VERIFY_EMAIL' | 'RESET_PASSWORD' | 'LOGIN_VERIFICATION';

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt?: string;
  isVerified?: boolean;
}

export interface AuthResponse {
  token?: string;
  message?: string;
  userId?: string;
  requiresVerification?: boolean;
  user?: User;
}

export interface ApiError {
  message: string;
  errors?: Record<string, string[]>;
}

export interface SearchItem {
  id: string;
  title: string;
  category: 'document' | 'file' | 'note' | 'code' | 'query';
  snippet: string;
  updatedAt: string;
  tags: string[];
  relevanceScore?: number;
}
