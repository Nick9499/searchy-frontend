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

export interface FolderItem {
  id: string;
  name: string;
  userId: string;
  parentId: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FileItem {
  id: string;
  name: string;
  storageKey: string;
  size: number;
  mimeType: string;
  userId: string;
  folderId: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FolderContentsResponse {
  folder: FolderItem;
  subFolder: FolderItem[];
  files: FileItem[];
}

export interface TrashResponse {
  folders: FolderItem[];
  files: FileItem[];
}
