import axios, { AxiosError } from 'axios';
import type {
  OtpPurpose,
  User,
  FolderItem,
  FileItem,
  FolderContentsResponse,
  TrashResponse,
} from '@/types';

const TOKEN_KEY = 'searchy_auth_token';

export const getStoredToken = (): string | null => {
  return localStorage.getItem(TOKEN_KEY);
};

export const setStoredToken = (token: string): void => {
  localStorage.setItem(TOKEN_KEY, token);
};

export const removeStoredToken = (): void => {
  localStorage.removeItem(TOKEN_KEY);
};

// Use relative URL so Vite proxy forwards to localhost:3000 seamlessly
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // If token is invalid/expired on authenticated routes, clear it
    if (error?.response?.status === 401 && getStoredToken()) {
      removeStoredToken();
    }
    return Promise.reject(error);
  }
);

export interface ApiResponse<T = any> {
  data?: T;
  message?: string;
  token?: string;
  userId?: string;
  requiresVerification?: boolean;
  user?: User;
}

export const authApi = {
  // POST /api/users/signup
  signup: async (data: { name: string; email: string; password: string }) => {
    const res = await api.post<ApiResponse>('/api/users/signup', data);
    return res.data;
  },

  // POST /api/users/login
  login: async (data: { email: string; password: string }) => {
    const res = await api.post<ApiResponse>('/api/users/login', data);
    return res.data;
  },

  // POST /api/users/verify-otp
  verifyOtp: async (data: { email: string; code: string; purpose: OtpPurpose }) => {
    const res = await api.post<ApiResponse>('/api/users/verify-otp', data);
    return res.data;
  },

  // POST /api/users/resend-otp
  resendOtp: async (data: { email: string; purpose: OtpPurpose }) => {
    const res = await api.post<ApiResponse>('/api/users/resend-otp', data);
    return res.data;
  },

  // POST /api/users/forgot-password
  forgotPassword: async (data: { email: string }) => {
    const res = await api.post<ApiResponse>('/api/users/forgot-password', data);
    return res.data;
  },

  // POST /api/users/reset-password
  resetPassword: async (data: { email: string; code: string; newPassword: string }) => {
    const res = await api.post<ApiResponse>('/api/users/reset-password', data);
    return res.data;
  },

  // POST /api/users/google
  googleSignIn: async (data: { idToken: string }) => {
    const res = await api.post<ApiResponse>('/api/users/google', data);
    return res.data;
  },

  // GET /api/users/me
  getMe: async () => {
    const res = await api.get<{ user: User }>('/api/users/me');
    return res.data.user;
  },

  // PATCH /api/users/me
  updateMe: async (data: { name?: string; email?: string }) => {
    const res = await api.patch<{ user: User }>('/api/users/me', data);
    return res.data.user;
  },

  // DELETE /api/users/me
  deleteMe: async () => {
    const res = await api.delete<{ message: string }>('/api/users/me');
    return res.data;
  },

  // POST /api/users/logout
  logout: async () => {
    const res = await api.post<{ message: string }>('/api/users/logout');
    return res.data;
  },

  // GET /health
  healthCheck: async () => {
    const res = await api.get<{ status: string }>('/health');
    return res.data;
  },
};

export const folderApi = {
  // POST /api/folders
  createFolder: async (data: { name: string; parentId?: string }) => {
    const res = await api.post<{ folder: FolderItem }>('/api/folders', data);
    return res.data.folder;
  },

  // GET /api/folders (root folders)
  getRootFolders: async () => {
    const res = await api.get<{ folders: FolderItem[] }>('/api/folders');
    return res.data.folders;
  },

  // GET /api/folders/:id
  getFolderContents: async (id: string) => {
    const res = await api.get<FolderContentsResponse>(`/api/folders/${id}`);
    return res.data;
  },

  // PATCH /api/folders/:id
  updateFolder: async (id: string, data: { name: string }) => {
    const res = await api.patch<{ folder: FolderItem }>(`/api/folders/${id}`, data);
    return res.data.folder;
  },

  // DELETE /api/folders/:id (moves to trash)
  deleteFolder: async (id: string) => {
    const res = await api.delete<{ message: string }>(`/api/folders/${id}`);
    return res.data;
  },
};

export const fileApi = {
  // POST /api/files/upload
  uploadFile: async (
    file: File,
    folderId?: string,
    onProgress?: (progressPercent: number) => void
  ) => {
    const formData = new FormData();
    formData.append('file', file);
    if (folderId) {
      formData.append('folderId', folderId);
    }

    const res = await api.post<{ file: FileItem }>('/api/files/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onProgress) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percent);
        }
      },
    });
    return res.data.file;
  },

  // GET /api/files (root files)
  getRootFiles: async () => {
    const res = await api.get<{ files: FileItem[] }>('/api/files');
    return res.data.files;
  },

  // GET /api/files/:id/download
  getDownloadUrl: async (id: string) => {
    const res = await api.get<{ file: FileItem; downloadUrl: string }>(
      `/api/files/${id}/download`
    );
    return res.data;
  },

  // DELETE /api/files/:id (moves to trash)
  deleteFile: async (id: string) => {
    const res = await api.delete<{ message: string }>(`/api/files/${id}`);
    return res.data;
  },

  // GET /api/files/search?query=...
  searchFiles: async (query: string) => {
    const res = await api.get<{ files: FileItem[]; count: number }>(
      '/api/files/search',
      { params: { query } }
    );
    return res.data;
  },
};

export const trashApi = {
  // GET /api/trash
  getTrash: async () => {
    const res = await api.get<TrashResponse>('/api/trash');
    return res.data;
  },

  // POST /api/trash/restore
  restoreItem: async (data: { id: string; type: 'file' | 'folder' }) => {
    const res = await api.post<{ message: string }>('/api/trash/restore', data);
    return res.data;
  },

  // DELETE /api/trash
  emptyTrash: async () => {
    const res = await api.delete<{ message: string; deletedFilesCount: number }>(
      '/api/trash'
    );
    return res.data;
  },
};

export const extractErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<{ message?: string; error?: string }>;
    if (axiosErr.response?.data?.message) {
      return axiosErr.response.data.message;
    }
    if (axiosErr.response?.data?.error) {
      return axiosErr.response.data.error;
    }
    if (axiosErr.message === 'Network Error') {
      return 'Unable to reach backend server. Make sure the backend is running on port 5000.';
    }
    return axiosErr.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unexpected error occurred';
};
