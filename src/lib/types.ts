export type TabKey = 'dashboard' | 'models' | 'chat' | 'topup' | 'profile' | 'docs' | 'apikeys';

export type ModelsTierFilter = 'all' | 'top' | 'free';

export type Language = 'id' | 'en';

export type ChatMode = 'fast' | 'balanced' | 'deep';

export type ModelSource = 'gemini' | 'custom';

export interface CerraModel {
  id: string;
  name: string;
  provider: string;
  group?: string;
  source?: ModelSource;
  customProviderId?: string;
  description: string;
  contextLength: number;
  maxOutputTokens: number | null;
  inputPrice: string;
  outputPrice: string;
  requestPrice?: string;
  tier?: 'free' | 'paid';
  status?: 'active' | 'maintenance';
  adminStatus?: 'active' | 'nonactive';
  maintenanceUntil?: string | null;
  inputModalities: string[];
  outputModalities: string[];
  capabilities?: string[];
  created: number;
}

export interface ModelsResponse {
  items: CerraModel[];
  total: number;
  totalAll: number;
  page: number;
  limit: number;
  totalPages: number;
  providers: { name: string; label?: string; count: number }[];
  sources?: { custom?: number; gemini?: number };
  usdToIdr?: number;
  source?: string;
  fetchedAt?: number;
  stale?: boolean;
  warning?: string;
}

export interface DailySpendPoint {
  date: string; // YYYY-MM-DD
  label: string; // e.g. "24 Nov"
  spend: number; // IDR
  requests: number;
}

export interface TopModelUsage {
  id: string;
  name: string;
  provider: string;
  spend: number; // IDR
  requests: number;
  tokens: number;
}

export interface DepositRecord {
  id: string;
  reference: string;
  date: string; // ISO
  method: string;
  amount: number; // IDR
  status: 'completed' | 'pending';
}

export interface ActiveSession {
  id: string;
  device: string;
  browser: string;
  location: string;
  ip: string;
  lastActive: string;
  current: boolean;
}

export interface LoginActivity {
  id: string;
  timestamp: string; // ISO
  device: string;
  location: string;
  ip: string;
  method: string;
  status: 'success' | 'reset';
}

export interface CitationSource {
  id?: string;
  url: string;
  title?: string;
  domain: string;
  favicon?: string;
  snippet?: string;
  verified?: boolean;
}

export interface SearchTrace {
  queries: string[];
  sources: CitationSource[];
  durationMs?: number;
  status?: 'running' | 'done';
}

export type AiToolMode = 'chat' | 'image' | 'video' | 'speech' | 'transcribe' | 'music';

export interface ChatAttachmentMeta {
  name: string;
  kind: 'image' | 'text' | 'audio';
}

export interface ChatMediaAttachment {
  kind: 'image' | 'video' | 'audio' | 'music';
  url: string;
  mimeType: string;
  prompt?: string;
  label?: string;
}

export interface AiMemoryItem {
  id: string;
  text: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  tokens?: number;
  costIdr?: number;
  reasoning?: string;
  sources?: CitationSource[];
  search?: SearchTrace;
  attachments?: ChatAttachmentMeta[];
  media?: ChatMediaAttachment;
  mediaLoading?: 'image' | 'video' | 'audio' | 'music' | 'transcribe';
  feedback?: 'up' | 'down' | null;
  errorCode?: number;
  topupUrl?: string;
  modelId?: string;
  modelName?: string;
  modelProvider?: string;
}

export interface ChatConversation {
  id: string;
  title: string;
  mode: ChatMode;
  focusModel?: string;
  selectedModel?: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export type ThemeMode = 'light' | 'dark';

export interface UserProfile {
  name: string;
  username: string;
  email: string;
  language: Language;
  theme?: ThemeMode;
  avatarUrl: string;
  passwordUpdatedAt: string;
}

export type TelegramVerificationStatus = 'unverified' | 'pending' | 'verified';

export interface WalletSnapshot {
  balance: number;
  totalSpend: number;
  totalRequests: number;
  totalOutputTokens: number;
  tokensRemaining?: number;
  freeTokensLimit?: number;
  freeTokensRemaining?: number;
  freeTokensResetAt?: string;
  bonusTokensRemaining?: number;
  bonusTokensLimit?: number;
  bonusTokensClaimed?: boolean;
  telegramVerified?: boolean;
  telegramStatus?: TelegramVerificationStatus;
  telegramBotUrl?: string;
  email?: string;
  degraded?: boolean;
  deposits: DepositRecord[];
  dailySpend?: DailySpendPoint[];
  topModels?: TopModelUsage[];
  sessions?: ActiveSession[];
  loginActivities?: LoginActivity[];
}

export interface CerraState {
  balance: number; // IDR
  totalSpend: number; // IDR (30d)
  totalRequests: number;
  totalOutputTokens?: number;
  tokensRemaining?: number;
  freeTokensLimit?: number;
  freeTokensRemaining?: number;
  freeTokensResetAt?: string;
  bonusTokensRemaining?: number;
  bonusTokensLimit?: number;
  bonusTokensClaimed?: boolean;
  telegramVerified?: boolean;
  telegramStatus?: TelegramVerificationStatus;
  telegramBotUrl?: string;
  authenticated?: boolean;
  loggedOut?: boolean;
  dailySpend: DailySpendPoint[];
  topModels: TopModelUsage[];
  deposits: DepositRecord[];
  sessions: ActiveSession[];
  loginActivities: LoginActivity[];
  conversations: ChatConversation[];
  profile: UserProfile;
}

export interface ApiKeyRecord {
  id: string;
  name: string;
  prefix: string;
  last4: string;
  rateLimitPerMin: number | null;
  expiresAt: string | null;
  createdAt: string;
  lastUsedAt: string | null;
  requestCount: number;
  revoked: boolean;
  expired: boolean;
  status: 'active' | 'expired' | 'revoked';
}
