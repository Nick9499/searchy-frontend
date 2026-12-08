export type OtpPurpose = 'VERIFY_EMAIL' | 'RESET_PASSWORD' | 'LOGIN_VERIFICATION';

export type UserRole = 'super_admin' | 'org_admin' | 'member';

export interface User {
  id: string;
  name: string;
  email: string;
  role?: UserRole;
  orgId?: string;
  createdAt?: string;
  isVerified?: boolean;
  twoFactorEnabled?: boolean;
}

export interface UserSession {
  id: string;
  ip: string;
  current: boolean;
  userAgent: string;
  createdAt: string;
  lastActiveAt: string;
}

export interface TwoFactorSetupResponse {
  secret: string;
  qrCodeUrl: string;
  message: string;
}

export interface TwoFactorEnableResponse {
  message: string;
  recoveryCodes: string[];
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

export interface RemoteFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: number;
  isFolder: boolean;
  parentId?: string | null;
}

export interface CloudImportPayload {
  remoteItemId: string;
  targetFolderId?: string | null;
}

export interface CloudImportResponse {
  message: string;
  jobId: string;
}

export type SubscriptionPlan = 'free' | 'pro' | 'team';

export type SubscriptionStatus = 'active' | 'trialing' | 'past_due' | 'canceled';

export interface OrgSubscription {
  id?: string;
  orgId?: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface UpdateOrgPlanPayload {
  plan: SubscriptionPlan;
  status?: SubscriptionStatus;
}

export interface UsageWindowStatus {
  used: number;
  limit: number;
  remaining: number;
  percentage: number;
  resetsAt: string;
}

export interface UserAiLimitsResponse {
  plan: SubscriptionPlan;
  planLabel: string;
  status: SubscriptionStatus;
  daily: UsageWindowStatus;
  weekly: UsageWindowStatus;
  allowedModels: string[];
}

export interface OrgSettingsData {
  id: string;
  orgId: string;
  googleDriveEnabled: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface OrganizationDetails {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
  settings: OrgSettingsData | null;
  subscription?: OrgSubscription | null;
  plan?: SubscriptionPlan;
  status?: SubscriptionStatus;
  memberCount: number;
}

export interface OrganizationMember {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface OrganizationWithDetails {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
  settings: OrgSettingsData | null;
  subscription?: OrgSubscription | null;
  plan?: SubscriptionPlan;
  status?: SubscriptionStatus;
  users: OrganizationMember[];
}

export interface CreateOrgPayload {
  name: string;
  slug: string;
  adminEmail?: string;
}

export type InviteRole = 'org_admin' | 'member';

export interface OrgInvite {
  id: string;
  email: string;
  role: InviteRole;
  expiresAt: string;
  createdAt?: string;
}

export interface CreateInvitePayload {
  email: string;
  role: InviteRole;
}

export interface AcceptInvitePayload {
  token: string;
  name: string;
  password: string;
}

export interface UpdateOrgSettingsPayload {
  googleDriveEnabled: boolean;
}

export interface AssignUserOrgPayload {
  userId: string;
  role?: UserRole;
}

export type ChatRole = 'user' | 'assistant';

export type ChatProvider = 'google' | 'groq';

export interface ChatModelOption {
  id: string;
  label: string;
  provider: ChatProvider | 'auto';
  description: string;
}

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface ChatSource {
  title?: string;
  url: string;
}

export interface ChatToolCallRecord {
  toolName: string;
  args?: unknown;
  result?: unknown;
}

export interface ChatConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface PersistedChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  reasoning?: string | null;
  sources?: ChatSource[] | null;
  toolCalls?: ChatToolCallRecord[] | null;
  model?: string | null;
  createdAt: string;
}

export type ChatStreamEvent =
  | { type: 'conversation'; conversationId: string; title: string; model: string }
  | { type: 'heartbeat'; timestamp: number; status: string }
  | { type: 'reasoning'; content: string }
  | { type: 'tool_call'; toolName: string; args: unknown }
  | { type: 'tool_result'; toolName: string; result: unknown }
  | { type: 'text'; content: string }
  | { type: 'sources'; sources: ChatSource[] }
  | { type: 'done'; finishReason: string }
  | { type: 'error'; message: string };

export type AiUsageRange = '7d' | '30d' | '90d';

export interface AiUsageSummary {
  totalRequests: number;
  todayRequests: number;
  weekRequests: number;
  successRate: number;
  avgLatencyMs: number;
  topFeature: string | null;
  topModel: string | null;
}

export interface AiUsageDailyPoint {
  date: string;
  total: number;
  chat: number;
  tools: number;
}

export interface AiUsageFeatureItem {
  name: string;
  count: number;
}

export interface AiUsageModelItem {
  model: string;
  provider: string;
  count: number;
}

export interface AiUsageLogItem {
  id: string;
  conversationId: string | null;
  feature: string;
  model: string;
  provider: string;
  status: 'success' | 'error';
  latencyMs: number | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface AiUsagePagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AiUsageResponse {
  range: AiUsageRange;
  summary: AiUsageSummary;
  dailySeries: AiUsageDailyPoint[];
  byFeature: AiUsageFeatureItem[];
  byModel: AiUsageModelItem[];
  recentLogs: AiUsageLogItem[];
  pagination: AiUsagePagination;
}
