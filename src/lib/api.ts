import type {
  OtpPurpose,
  User,
  UserSession,
  TwoFactorSetupResponse,
  TwoFactorEnableResponse,
  FolderItem,
  FileItem,
  FolderContentsResponse,
  TrashResponse,
  RemoteFileItem,
  CloudImportResponse,
  OrganizationDetails,
  OrganizationWithDetails,
  CreateOrgPayload,
  UpdateOrgSettingsPayload,
  AssignUserOrgPayload,
  UpdateOrgPlanPayload,
  OrgSubscription,
  OrgSettingsData,
  OrganizationMember,
  OrgInvite,
  CreateInvitePayload,
  AcceptInvitePayload,
  ChatModelOption,
  ChatConversation,
  PersistedChatMessage,
  AiUsageRange,
  AiUsageResponse,
  UserAiLimitsResponse,
} from '@/types';
import {
  http,
  apiFetch,
  buildUrl,
  ApiError,
  extractErrorMessage,
  AUTH_EXPIRED_EVENT,
  notifyAuthExpired,
  BACKEND_DOWN_EVENT,
  BACKEND_UP_EVENT,
  notifyBackendDown,
  notifyBackendUp,
} from './fetcher';
import { getStoredToken, setStoredToken, removeStoredToken } from './token';

export {
  http,
  apiFetch,
  ApiError,
  extractErrorMessage,
  AUTH_EXPIRED_EVENT,
  notifyAuthExpired,
  BACKEND_DOWN_EVENT,
  BACKEND_UP_EVENT,
  notifyBackendDown,
  notifyBackendUp,
  getStoredToken,
  setStoredToken,
  removeStoredToken,
};

// Re-export `api` as alias to `http` for full backward compatibility across the app
export const api = http;

export interface HandshakeResponse {
  nonce: string;
  requiresCaptcha: boolean;
}

export interface ApiResponse<T = any> {
  data?: T;
  message?: string;
  token?: string;
  tempToken?: string;
  requires2FA?: boolean;
  requiresCaptcha?: boolean;
  userId?: string;
  requiresVerification?: boolean;
  user?: User;
}

const postWithBotProtection = async <T = ApiResponse>(
  endpoint: string,
  body: any,
  captchaToken?: string
): Promise<T> => {
  const handshakeRes = await api.get<HandshakeResponse>('/api/users/handshake');
  const headers: Record<string, string> = {
    'x-handshake-nonce': handshakeRes.data.nonce,
  };
  if (captchaToken) {
    headers['x-captcha-token'] = captchaToken;
  }
  const res = await api.post<T>(endpoint, body, { headers });
  return res.data;
};

export const authApi = {
  // GET /api/users/handshake
  getHandshake: async () => {
    const res = await api.get<HandshakeResponse>('/api/users/handshake');
    return res.data;
  },

  // POST /api/users/signup
  signup: async (
    data: { name: string; email: string; password: string },
    captchaToken?: string
  ) => {
    return postWithBotProtection<ApiResponse>('/api/users/signup', data, captchaToken);
  },

  // POST /api/users/login
  login: async (
    data: { email: string; password: string },
    captchaToken?: string
  ) => {
    return postWithBotProtection<ApiResponse>('/api/users/login', data, captchaToken);
  },

  // POST /api/users/verify-otp
  verifyOtp: async (
    data: { email: string; code: string; purpose: OtpPurpose },
    captchaToken?: string
  ) => {
    return postWithBotProtection<ApiResponse>('/api/users/verify-otp', data, captchaToken);
  },

  // POST /api/users/resend-otp
  resendOtp: async (
    data: { email: string; purpose: OtpPurpose },
    captchaToken?: string
  ) => {
    return postWithBotProtection<ApiResponse>('/api/users/resend-otp', data, captchaToken);
  },

  // POST /api/users/forgot-password
  forgotPassword: async (data: { email: string }, captchaToken?: string) => {
    return postWithBotProtection<ApiResponse>('/api/users/forgot-password', data, captchaToken);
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

  // POST /api/users/logout-all
  logoutAll: async () => {
    const res = await api.post<{ message: string }>('/api/users/logout-all');
    return res.data;
  },

  // POST /api/users/2fa/verify
  verify2FA: async (data: { tempToken: string; code: string }) => {
    const res = await api.post<{ token: string; message: string }>('/api/users/2fa/verify', data);
    return res.data;
  },

  // POST /api/users/2fa/setup
  setup2FA: async () => {
    const res = await api.post<TwoFactorSetupResponse>('/api/users/2fa/setup');
    return res.data;
  },

  // POST /api/users/2fa/enable
  enable2FA: async (data: { code: string }) => {
    const res = await api.post<TwoFactorEnableResponse>('/api/users/2fa/enable', data);
    return res.data;
  },

  // POST /api/users/2fa/disable
  disable2FA: async (data: { password: string; code: string }) => {
    const res = await api.post<{ message: string }>('/api/users/2fa/disable', data);
    return res.data;
  },

  // GET /api/users/sessions
  listSessions: async () => {
    const res = await api.get<{ sessions: UserSession[] }>('/api/users/sessions');
    return res.data.sessions;
  },

  // DELETE /api/users/sessions/:sessionId
  revokeSession: async (sessionId: string) => {
    const res = await api.delete<{ message: string }>(`/api/users/sessions/${sessionId}`);
    return res.data;
  },

  // GET /health
  healthCheck: async () => {
    const res = await api.get<{ status: string }>('/health');
    return res.data;
  },
};

export const inviteApi = {
  // GET /api/invites
  listInvites: async () => {
    const res = await api.get<{ invites: OrgInvite[] }>('/api/invites');
    return res.data.invites;
  },

  // POST /api/invites
  createInvite: async (data: CreateInvitePayload) => {
    const res = await api.post<{ message: string; invite: OrgInvite }>(
      '/api/invites',
      data
    );
    return res.data;
  },

  // DELETE /api/invites/:inviteId
  revokeInvite: async (inviteId: string) => {
    const res = await api.delete<{ message: string }>(
      `/api/invites/${inviteId}`
    );
    return res.data;
  },

  // POST /api/invites/accept
  acceptInvite: async (data: AcceptInvitePayload, captchaToken?: string) => {
    return postWithBotProtection<{
      message: string;
      token: string;
      user: User;
    }>('/api/invites/accept', data, captchaToken);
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
      onProgress,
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

  // GET /api/files/:id/content
  getFileContent: async (id: string): Promise<string> => {
    const res = await api.get<unknown>(`/api/files/${id}/content`);
    return typeof res.data === 'string'
      ? res.data
      : JSON.stringify(res.data, null, 2);
  },

  // GET /api/files/:id/content (binary ArrayBuffer)
  getFileArrayBuffer: async (id: string): Promise<ArrayBuffer> => {
    const token = getStoredToken();
    const headers: Record<string, string> = {};
    if (token && token !== 'cookie-session') {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(buildUrl(`/api/files/${id}/content`), {
      method: 'GET',
      headers,
      credentials: 'include',
    });

    if (res.status === 401) {
      const errData = await res.json().catch(() => ({}));
      notifyAuthExpired(errData?.message);
      throw new ApiError(errData?.message || 'Unauthorized', 401, errData);
    }

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new ApiError(
        errData?.message || errData?.error || 'Failed to load file content',
        res.status,
        errData
      );
    }

    return res.arrayBuffer();
  },

  // GET /api/files/:id/content (binary Blob)
  getFileBlob: async (id: string): Promise<Blob> => {
    const token = getStoredToken();
    const headers: Record<string, string> = {};
    if (token && token !== 'cookie-session') {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(buildUrl(`/api/files/${id}/content`), {
      method: 'GET',
      headers,
      credentials: 'include',
    });

    if (res.status === 401) {
      const errData = await res.json().catch(() => ({}));
      notifyAuthExpired(errData?.message);
      throw new ApiError(errData?.message || 'Unauthorized', 401, errData);
    }

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new ApiError(
        errData?.message || errData?.error || 'Failed to load file content',
        res.status,
        errData
      );
    }

    return res.blob();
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

export const integrationApi = {
  // GET /api/integrations/:provider/auth-url
  getAuthUrl: async (provider = 'google') => {
    const res = await api.get<{ authUrl: string }>(
      `/api/integrations/${provider}/auth-url`
    );
    return res.data;
  },

  // GET /api/integrations/:provider/files?folderId=...
  getRemoteFiles: async (provider = 'google', folderId?: string) => {
    const res = await api.get<{ items: RemoteFileItem[] }>(
      `/api/integrations/${provider}/files`,
      { params: folderId ? { folderId } : undefined }
    );
    return res.data;
  },

  // POST /api/integrations/:provider/import
  startImport: async (
    data: { remoteItemId: string; targetFolderId?: string | null },
    provider = 'google'
  ) => {
    const res = await api.post<CloudImportResponse>(
      `/api/integrations/${provider}/import`,
      data
    );
    return res.data;
  },
};

export const organizationApi = {
  // GET /api/admin/organizations
  listOrganizations: async () => {
    const res = await api.get<{ organizations: OrganizationDetails[] }>(
      '/api/admin/organizations'
    );
    return res.data.organizations;
  },

  // GET /api/admin/organizations/:orgId
  getOrganization: async (orgId: string) => {
    const res = await api.get<{ organization: OrganizationWithDetails }>(
      `/api/admin/organizations/${orgId}`
    );
    return res.data.organization;
  },

  // POST /api/admin/organizations
  createOrganization: async (data: CreateOrgPayload) => {
    const res = await api.post<{
      message: string;
      organizations: OrganizationWithDetails;
    }>('/api/admin/organizations', data);
    return res.data;
  },

  // PATCH /api/admin/organizations/:orgId/settings
  updateSettings: async (orgId: string, data: UpdateOrgSettingsPayload) => {
    const res = await api.patch<{
      message: string;
      settings: OrgSettingsData;
    }>(`/api/admin/organizations/${orgId}/settings`, data);
    return res.data;
  },

  // PATCH /api/admin/organizations/:orgId/plan
  updatePlan: async (orgId: string, data: UpdateOrgPlanPayload) => {
    const res = await api.patch<{
      message: string;
      subscription: OrgSubscription;
    }>(`/api/admin/organizations/${orgId}/plan`, data);
    return res.data;
  },

  // DELETE /api/admin/organizations/:orgId
  deleteOrganization: async (orgId: string) => {
    const res = await api.delete<{ message: string }>(
      `/api/admin/organizations/${orgId}`
    );
    return res.data;
  },

  // POST /api/admin/organizations/:orgId/users
  assignUser: async (orgId: string, data: AssignUserOrgPayload) => {
    const res = await api.post<{
      message: string;
      user: OrganizationMember;
    }>(`/api/admin/organizations/${orgId}/users`, data);
    return res.data;
  },
};

export const chatApi = {
  // GET /api/chat/models
  listModels: async () => {
    const res = await api.get<{ models: ChatModelOption[] }>('/api/chat/models');
    return res.data.models;
  },

  // GET /api/chat/conversations
  listConversations: async () => {
    const res = await api.get<{ conversations: ChatConversation[] }>(
      '/api/chat/conversations'
    );
    return res.data.conversations;
  },

  // GET /api/chat/conversations/:id
  getConversation: async (id: string) => {
    const res = await api.get<{
      conversation: ChatConversation;
      messages: PersistedChatMessage[];
    }>(`/api/chat/conversations/${id}`);
    return res.data;
  },

  // PATCH /api/chat/conversations/:id
  renameConversation: async (id: string, title: string) => {
    const res = await api.patch<{ conversation: ChatConversation }>(
      `/api/chat/conversations/${id}`,
      { title }
    );
    return res.data.conversation;
  },

  // DELETE /api/chat/conversations/:id
  deleteConversation: async (id: string) => {
    const res = await api.delete<{ message: string }>(
      `/api/chat/conversations/${id}`
    );
    return res.data;
  },
};

export const aiUsageApi = {
  // GET /api/ai/usage
  getUsage: async (params?: {
    range?: AiUsageRange;
    page?: number;
    limit?: number;
  }) => {
    const res = await api.get<AiUsageResponse>('/api/ai/usage', { params });
    return res.data;
  },

  // GET /api/ai/limits
  getLimits: async () => {
    const res = await api.get<UserAiLimitsResponse>('/api/ai/limits');
    return res.data;
  },
};
