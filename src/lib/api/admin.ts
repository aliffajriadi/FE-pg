import { fetchApi, fetchBlob, toQuery } from './client';
import type { MerchantTier, TierBasis } from './merchant';
import type { MypgNotification, MypgOrder, MypgProvider, MypgQrisSource } from './mypg';
import type { BalanceLogParams, DailyRecap, SubadminBalanceLog, SubadminBalanceSummary } from './subadmin';
import type {
  AdminLog,
  ApiResponse,
  BalanceLog,
  BankAccount,
  FeeType,
  IntegrationMode,
  ManualQris,
  Order,
  PaginatedResponse,
  Pagination,
  ProjectRequest,
  Store,
  StoreStatus,
  SystemSetting,
  User,
  Withdrawal,
} from '@/types';

type Msg = ApiResponse<unknown>;

export type AdminProjectRequest = ProjectRequest & {
  store: { id: number; name: string; user: { name: string; email: string } };
};

export interface ListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  type?: string;
}

export interface DashboardStats {
  totalOrders: number;
  paidOrders: number;
  totalVolume: number;
  totalFee: number;
  totalWdFee: number;
}

export interface AdminDashboard {
  allTime: DashboardStats;
  range: DashboardStats;
  merchantBalance: { totalBalance: number };
}

export type AdminUser = User & {
  isActive: boolean;
  apiKeyLimit: number;
  webhookLimit: number;
  createdAt: string;
};
export type AdminStore = Store & {
  balance: number;
  user: Pick<User, 'id' | 'name' | 'email' | 'phone'>;
  /** Batas efektif per hari (0 = tanpa batas) dan jumlah transaksi hari ini. */
  effectiveDailyTxLimit: number;
  dailyTxUsed: number;
};

export interface MypgStats {
  totalOrders: number;
  paidOrders: number;
  /** Uang yang dibayar pembeli, termasuk biaya admin & kode unik */
  totalVolume: number;
  /** Nominal pesanan saja */
  totalAmount: number;
}

export interface MypgTopStore {
  id: number;
  name: string;
  mypgActiveUntil: string;
  paidOrders: number;
  totalVolume: number;
  /** limit null = tanpa batas */
  quota: { limit: number | null; used: number; remaining: number | null };
}

export interface AdminMypgMerchant {
  id: number;
  name: string;
  status: string;
  mypgActiveUntil: string | null;
  user: { name: string; email: string };
  activeQris: { name: string; provider: MypgQrisSource } | null;
  deviceCount: number;
  onlineDevices: number;
  lastNotificationAt: string | null;
  paidCount: number;
  paidVolume: number;
  todayCount: number;
  todayVolume: number;
}
/** Template notifikasi uang masuk per provider: {nominal} = angka, * = teks bebas. */
export type MypgNotifPatterns = Record<MypgProvider, string[]>;

export interface MypgAppConfig {
  latestVersionCode: number;
  latestVersionName: string;
  minVersionCode: number;
  downloadUrl: string;
  changelog: string;
  announcement: string;
  announcementTone: 'info' | 'warning' | 'success';
}

export interface ExternalApp {
  id: number;
  slug: string;
  name: string;
  packageName: string | null;
  isActive: boolean;
  latestVersion: string;
  minVersion: string;
  downloadUrl: string;
  changelog: string;
  announcement: string;
  announcementTone: 'info' | 'warning' | 'success';
  announcementStartsAt: string | null;
  announcementEndsAt: string | null;
  ssoRedirectUri: string;
  hasSsoSecret: boolean;
  createdAt: string;
  updatedAt: string;
  /** Jumlah pengecekan dalam 7 hari terakhir (hanya di daftar) */
  recentChecks?: number;
}
export type ExternalAppInput = Partial<Omit<ExternalApp, 'id' | 'createdAt' | 'updatedAt' | 'recentChecks' | 'hasSsoSecret'>>;
export interface ExternalAppStats {
  days: number;
  total: number;
  versions: { version: string; checks: number }[];
}

export type MypgLicenseStatus = 'UNUSED' | 'REDEEMED' | 'REVOKED';
export interface MypgLicense {
  id: number;
  code: string;
  durationDays: number;
  maxAmount: number | null;
  status: MypgLicenseStatus;
  note: string | null;
  redeemedAt: string | null;
  activeFrom: string | null;
  activeUntil: string | null;
  createdAt: string;
  store: { id: number; name: string } | null;
  createdBy?: { name: string };
}

export type AdminMypgOrder = MypgOrder & {
  customerContact?: string | null;
  netAmount?: number;
  store: { id: number; name: string };
};

export type RankingPeriod = 'today' | '7d' | '30d' | 'all';

export interface QrisStatsValues {
  totalOrders: number;
  paidCount: number;
  pendingCount: number;
  /** Kedaluwarsa, dibatalkan, atau gagal. */
  failedCount: number;
  /** Total uang masuk ke QRIS (invoice dibayar). */
  volume: number;
  /** Bagian platform: fee + kode unik. */
  revenue: number;
  lastPaidAt: string | null;
}

export interface QrisStatsItem extends QrisStatsValues {
  id: number;
  name: string;
  provider: 'DANA' | 'SHOPEEPAY' | 'GOPAY' | null;
  isDefault: boolean;
  storesCustom: number;
  storesDefault: number;
}

export interface QrisStats {
  period: RankingPeriod;
  items: QrisStatsItem[];
  /** Invoice yang QRIS-nya sudah dihapus / tidak dikenali. */
  unknown: QrisStatsValues | null;
  totals: QrisStatsValues;
}
export type RankingSort = 'count' | 'volume' | 'fee' | 'average';
export interface MerchantRankingRow {
  rank: number;
  store: {
    id: number;
    name: string;
    status: string;
    user: { name: string; email: string };
  };
  paidCount: number;
  totalVolume: number;
  totalFee: number;
  averageAmount: number;
  lastPaidAt: string | null;
}

export interface TrackedTransaction {
  id: number;
  invoiceCode: string;
  productName: string;
  amount: number;
  platformFee: number;
  totalAmount: number;
  paymentMethod: string | null;
  paidAt: string | null;
  store: { id: number; name: string; user: { email: string } };
}
export interface TrackingSummary {
  count: number;
  totalVolume: number;
  totalFee: number;
  maxAmount: number;
  maxFee: number;
}

export type WebhookLogAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'REGENERATE_SECRET';
export interface WebhookChangeLog {
  id: number;
  storeId: number;
  webhookId: number | null;
  webhookName: string;
  action: WebhookLogAction;
  changes: Record<string, { from: string | boolean | null; to: string | boolean | null }> | null;
  actorId: number | null;
  actorName: string | null;
  ipAddress: string | null;
  createdAt: string;
  store: { id: number; name: string; user: { name: string; email: string } };
}
export type AdminOrder = Order & { store: Store | null };
export type AdminWithdrawal = Withdrawal & {
  store: Store & { user?: User; balance: number; totalBalance: number };
  /** Sub admin yang ditugaskan mentransfer penarikan ini. */
  assignedSubadmin: { id: number; name: string } | null;
  assignedAt: string | null;
  /** true = ditransfer sub admin dari saldonya. */
  paidBySubadmin: boolean;
};
export type AdminBankAccount = BankAccount & { store: Store };

export interface IntegrationCount {
  total: number;
  active: number;
}

export interface GrowtopiaScript {
  script: string;
  updatedAt: string | null;
}

export interface AdminIntegrationRow {
  id: number;
  name: string;
  status: StoreStatus;
  user: { name: string; email: string };
  projectCount: number;
  apiKeys: { live: IntegrationCount; sandbox: IntegrationCount };
  webhooks: { live: IntegrationCount; sandbox: IntegrationCount };
  lastKeyUsedAt: string | null;
  hasLegacyWebhook: boolean;
}

export interface AdminIntegrationKey {
  id: number;
  name: string;
  key: string;
  isActive: boolean;
  isSandbox: boolean;
  lastUsedAt: string | null;
  projectId: number | null;
  createdAt: string;
}

export interface AdminIntegrationWebhook {
  id: number;
  name: string;
  url: string;
  secret: string;
  isActive: boolean;
  mode: IntegrationMode;
  projectId: number | null;
  createdAt: string;
}

export interface AdminIntegrationDelivery {
  id: number;
  event: string;
  url: string;
  status: 'PENDING' | 'SUCCESS' | 'FAILED';
  responseStatus: number | null;
  lastError: string | null;
  isSandbox: boolean;
  createdAt: string;
}

export interface DeliveryStats {
  success: number;
  failed: number;
  pending: number;
}

export interface AdminIntegrationDetail {
  store: {
    id: number;
    name: string;
    slug: string;
    status: StoreStatus;
    createdAt: string;
    user: { name: string; email: string };
  };
  legacyWebhookUrl: string | null;
  legacyWebhookSecret: string | null;
  projects: {
    id: number;
    name: string;
    isActive: boolean;
    apiKeys: AdminIntegrationKey[];
    webhooks: AdminIntegrationWebhook[];
  }[];
  global: {
    apiKeys: AdminIntegrationKey[];
    webhooks: AdminIntegrationWebhook[];
  };
  deliveryStats: { live: DeliveryStats; sandbox: DeliveryStats };
  recentDeliveries: AdminIntegrationDelivery[];
}

/** Data dialog "Tarik Sekarang": nominal default = maxAmount (saldo tersedia, dibatasi maks. per transaksi). */
export interface StoreWithdrawNowPreview {
  availableBalance: number;
  maxAmount: number;
  minAmount: number;
  /** Rekening tujuan auto penarikan; null bila belum ada yang disetujui. */
  bankAccount: BankAccount | null;
}

export interface StoreBalance {
  availableBalance: number;
  pendingBalance: number;
  totalBalance: number;
  recentLogs: BalanceLog[];
}

export interface AdminSettings {
  banner: SystemSetting;
  qrisMaintenance: SystemSetting;
  notifMethod: SystemSetting;
  waNumber: SystemSetting;
  discordWebhook: SystemSetting;
  telegramChatId: SystemSetting;
  manualPaymentMethod: SystemSetting;
  defaultApiKeyLimit: SystemSetting;
  defaultWebhookLimit: SystemSetting;
  defaultDailyTxLimit: SystemSetting;
  defaultPaymentGateway: SystemSetting;
  defaultManualQris: SystemSetting;
  minInvoiceAmount: SystemSetting;
  autoWdEnabled: SystemSetting;
  autoWdMaxHours: SystemSetting;
  /** value = id sub admin tujuan, kosong = mati */
  autoAssignSubadmin: SystemSetting;
  /** Akses awal toko baru */
  newStoreAccess: { liveEnabled: boolean; mypgEnabled: boolean };
  merchantTiers: { basis: TierBasis; tiers: MerchantTier[] };
  manualQrisList: ManualQris[];
}

export interface FeePayload {
  feeType: FeeType;
  feeValue: number;
  feeThreshold: number | null;
  extraFeeType: FeeType | null;
  extraFeeValue: number | null;
}

export interface WdSettingsPayload {
  wdFeeType: FeeType;
  wdFeeValue: number;
  wdFeeThreshold: number | null;
  wdExtraFeeType: FeeType | null;
  wdExtraFeeValue: number | null;
  wdMaxAmount: number | null;
}

export type ManualGateway = 'DANA_MANUAL' | 'SHOPEEPAY_MANUAL' | 'GOPAY_MANUAL';

export interface AgentKey {
  id: number;
  name: string;
  key: string;
  isActive: boolean;
  lastUsedAt: string | null;
  createdAt: string;
  manualQris: { id: number; name: string };
  createdBy: { id: number; name: string } | null;
}

export interface AgentKeysData {
  keys: AgentKey[];
  /** Apikey lama .env masih diterima. */
  legacyEnabled: boolean;
  /** Gateway yang apikey lamanya terisi di .env server. */
  legacyConfigured: Record<ManualGateway, boolean>;
}

export interface Subadmin {
  id: number;
  name: string;
  email: string;
  isActive: boolean;
  createdAt: string;
  qris: { id: number; name: string }[];
  /** Uang yang dipegang dari semua QRIS-nya. */
  balance: number;
  todayIncome: number;
  /** Saldo pendapatan: fee + kode unik + biaya admin penarikan, dikurangi pengurangan admin. */
  income: number;
}

export interface SubadminIncomeLog {
  id: number;
  amount: number;
  description: string | null;
  createdAt: string;
  createdBy: { name: string } | null;
}

export interface SubadminIncomeDetail {
  income: number;
  earned: { fee: number; unique: number; withdrawalFee: number; total: number };
  deducted: number;
  logs: SubadminIncomeLog[];
}

export interface SubadminBalanceDetail extends SubadminBalanceSummary {
  logs: SubadminBalanceLog[];
}

export interface SubadminBalanceAdjustment {
  type: 'ADD' | 'SUBTRACT';
  amount: number;
  description?: string;
}

export interface SubadminPayload {
  name?: string;
  email?: string;
  password?: string;
  qrisIds?: number[];
  isActive?: boolean;
}

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});

export const adminApi = {
  // Dashboard
  getDashboard: (params: { startDate?: string; endDate?: string }) =>
    fetchApi<ApiResponse<AdminDashboard>>(`/admin/dashboard${toQuery({ ...params })}`),

  // Pengguna
  getUsers: (params: ListParams) => fetchApi<PaginatedResponse<AdminUser>>(`/admin/users${toQuery({ ...params })}`),
  createUser: (body: { name: string; email: string; password: string }) => fetchApi<Msg>('/admin/users', json('POST', body)),
  suspendUser: (id: number) => fetchApi<Msg>(`/admin/users/${id}/suspend`, json('PATCH', {})),
  activateUser: (id: number) => fetchApi<Msg>(`/admin/users/${id}/activate`, json('PATCH', {})),
  changeUserPassword: (id: number, password: string) => fetchApi<Msg>(`/admin/users/${id}/change-password`, json('PATCH', { password })),
  updateApiKeyLimit: (id: number, apiKeyLimit: number) => fetchApi<Msg>(`/admin/users/${id}/api-key-limit`, json('PATCH', { apiKeyLimit })),
  updateWebhookLimit: (id: number, webhookLimit: number) =>
    fetchApi<Msg>(`/admin/users/${id}/webhook-limit`, json('PATCH', { webhookLimit })),

  // Toko
  getStores: (params: ListParams) => fetchApi<PaginatedResponse<AdminStore>>(`/admin/stores${toQuery({ ...params })}`),
  approveStore: (id: number) => fetchApi<Msg>(`/admin/stores/${id}/approve`, json('PATCH', {})),
  suspendStore: (id: number) => fetchApi<Msg>(`/admin/stores/${id}/suspend`, json('PATCH', {})),
  activateStore: (id: number) => fetchApi<Msg>(`/admin/stores/${id}/activate`, json('PATCH', {})),
  updateStoreFee: (id: number, body: FeePayload) => fetchApi<Msg>(`/admin/stores/${id}/fee`, json('PATCH', body)),
  updateStoreWdSettings: (id: number, body: WdSettingsPayload) => fetchApi<Msg>(`/admin/stores/${id}/wd-settings`, json('PATCH', body)),
  updateStorePaymentGateway: (id: number, body: { paymentGateway: string | null; manualQris: string | null }) =>
    fetchApi<Msg>(`/admin/stores/${id}/payment-gateway`, json('PATCH', body)),
  updateStoreHoldHours: (id: number, holdHours: number) => fetchApi<Msg>(`/admin/stores/${id}/hold-hours`, json('PATCH', { holdHours })),
  updateStoreAutoWd: (id: number, excluded: boolean) => fetchApi<Msg>(`/admin/stores/${id}/auto-wd`, json('PATCH', { excluded })),
  getStoreWithdrawNowPreview: (id: number) => fetchApi<ApiResponse<StoreWithdrawNowPreview>>(`/admin/stores/${id}/auto-wd/preview`),
  runStoreWithdrawNow: (id: number, amount?: number) => fetchApi<Msg>(`/admin/stores/${id}/auto-wd/run`, json('POST', { amount })),
  getProjectRequests: (status?: string) => fetchApi<ApiResponse<AdminProjectRequest[]>>(`/admin/project-requests${toQuery({ status })}`),
  approveProjectRequest: (id: number, note?: string) => fetchApi<Msg>(`/admin/project-requests/${id}/approve`, json('PATCH', { note })),
  rejectProjectRequest: (id: number, note: string) => fetchApi<Msg>(`/admin/project-requests/${id}/reject`, json('PATCH', { note })),
  updateStoreDailyTxLimit: (id: number, dailyTxLimit: number | null) =>
    fetchApi<Msg>(`/admin/stores/${id}/daily-tx-limit`, json('PATCH', { dailyTxLimit })),
  updateStoreLive: (id: number, enabled: boolean) => fetchApi<Msg>(`/admin/stores/${id}/live`, json('PATCH', { enabled })),
  updateStoreWaOptional: (id: number, optional: boolean) => fetchApi<Msg>(`/admin/stores/${id}/wa-optional`, json('PATCH', { optional })),
  updateStoreMypg: (id: number, enabled: boolean) => fetchApi<Msg>(`/admin/stores/${id}/mypg`, json('PATCH', { enabled })),
  updateAllStoresAccess: (field: 'live' | 'mypg', enabled: boolean) =>
    fetchApi<Msg>(`/admin/stores-access/${field}`, json('PATCH', { enabled })),
  getMypgOverview: (params: { startDate?: string; endDate?: string }) =>
    fetchApi<ApiResponse<{ allTime: MypgStats; range: MypgStats }>>(`/admin/mypg/overview${toQuery({ ...params })}`),
  getMypgTopStores: () => fetchApi<ApiResponse<MypgTopStore[]>>('/admin/mypg/top-stores'),
  getMypgMerchants: () => fetchApi<ApiResponse<AdminMypgMerchant[]>>('/admin/mypg/merchants'),
  getMypgAppConfig: () =>
    fetchApi<
      ApiResponse<{
        config: MypgAppConfig;
        versions: { code: number; name: string | null; devices: number }[];
      }>
    >('/admin/mypg/app-config'),
  updateMypgAppConfig: (body: Partial<MypgAppConfig>) => fetchApi<ApiResponse<MypgAppConfig>>('/admin/mypg/app-config', json('PUT', body)),
  getMypgNotifPatterns: () =>
    fetchApi<ApiResponse<{ patterns: MypgNotifPatterns; defaults: MypgNotifPatterns }>>('/admin/mypg/notif-patterns'),
  updateMypgNotifPatterns: (patterns: MypgNotifPatterns) =>
    fetchApi<ApiResponse<MypgNotifPatterns>>('/admin/mypg/notif-patterns', json('PUT', { patterns })),
  testMypgNotifPattern: (body: { text: string; app?: string; patterns: MypgNotifPatterns }) =>
    fetchApi<ApiResponse<{ provider: MypgProvider; amount: number } | null>>('/admin/mypg/notif-patterns/test', json('POST', body)),
  getExternalApps: () => fetchApi<ApiResponse<ExternalApp[]>>('/admin/external-apps'),
  getExternalApp: (id: number) => fetchApi<ApiResponse<{ app: ExternalApp; stats: ExternalAppStats }>>(`/admin/external-apps/${id}`),
  createExternalApp: (body: ExternalAppInput) => fetchApi<ApiResponse<ExternalApp>>('/admin/external-apps', json('POST', body)),
  updateExternalApp: (id: number, body: ExternalAppInput) => fetchApi<ApiResponse<ExternalApp>>(`/admin/external-apps/${id}`, json('PUT', body)),
  createSsoSecret: (id: number) => fetchApi<ApiResponse<{ secret: string }>>(`/admin/external-apps/${id}/sso-secret`, json('POST')),
  deleteExternalApp: (id: number) => fetchApi<Msg>(`/admin/external-apps/${id}`, json('DELETE')),
  getMypgLicenses: (params: ListParams & { status?: MypgLicenseStatus }) =>
    fetchApi<
      PaginatedResponse<MypgLicense> & {
        counts: Partial<Record<MypgLicenseStatus, number>>;
      }
    >(`/admin/mypg/licenses${toQuery({ ...params })}`),
  generateMypgLicenses: (body: { durationDays: number; count: number; maxAmount?: number | null; note?: string }) =>
    fetchApi<ApiResponse<MypgLicense[]>>('/admin/mypg/licenses', json('POST', body)),
  updateMypgLicense: (id: number, body: { durationDays?: number; maxAmount?: number | null; note?: string }) =>
    fetchApi<ApiResponse<MypgLicense>>(`/admin/mypg/licenses/${id}`, json('PATCH', body)),
  revokeMypgLicense: (id: number) => fetchApi<Msg>(`/admin/mypg/licenses/${id}/revoke`, json('POST')),
  getMypgOrders: (params: ListParams & { status?: string; storeId?: number }) =>
    fetchApi<PaginatedResponse<AdminMypgOrder>>(`/admin/mypg/orders${toQuery({ ...params })}`),
  getMypgNotifications: (params: { page?: number; status?: string; search?: string; storeId?: number }) =>
    fetchApi<PaginatedResponse<MypgNotification>>(`/admin/mypg/notifications${toQuery({ ...params })}`),
  updateStoreManualInvoice: (id: number, enabled: boolean) =>
    fetchApi<Msg>(`/admin/stores/${id}/manual-invoice`, json('PATCH', { enabled })),
  getStoreBalance: (id: number, params: { page?: number; limit?: number } = {}) =>
    fetchApi<ApiResponse<StoreBalance> & { pagination: Pagination }>(`/admin/stores/${id}/balance${toQuery({ ...params })}`),
  adjustStoreBalance: (id: number, body: { type: 'CREDIT' | 'DEBIT'; amount: number; description?: string }) =>
    fetchApi<Msg>(`/admin/stores/${id}/balance-adjustment`, json('POST', body)),

  // Template script Lua Growtopia (satu untuk semua, diambil app lain)
  getGrowtopiaScript: () => fetchApi<ApiResponse<GrowtopiaScript>>('/admin/growtopia-script'),
  saveGrowtopiaScript: (script: string) => fetchApi<ApiResponse<GrowtopiaScript>>('/admin/growtopia-script', json('PUT', { script })),

  // Integrasi API merchant (read-only)
  getIntegrations: (params: ListParams) => fetchApi<PaginatedResponse<AdminIntegrationRow>>(`/admin/integrations${toQuery({ ...params })}`),
  getIntegration: (storeId: number) => fetchApi<ApiResponse<AdminIntegrationDetail>>(`/admin/integrations/${storeId}`),

  // Transaksi
  getTransactions: (
    params: ListParams & {
      storeId?: number;
      startDate?: string;
      endDate?: string;
    },
  ) => fetchApi<PaginatedResponse<AdminOrder>>(`/admin/transactions${toQuery({ ...params })}`),
  markTransactionPaid: (id: number) => fetchApi<Msg>(`/admin/transactions/${id}/mark-paid`, json('POST')),
  cancelTransaction: (id: number) => fetchApi<Msg>(`/admin/transactions/${id}/cancel`, json('POST')),

  // Penarikan (multipart karena bisa upload foto bukti)
  getWithdrawals: (params: ListParams) => fetchApi<PaginatedResponse<AdminWithdrawal>>(`/admin/withdrawals${toQuery({ ...params })}`),
  markWithdrawalPaid: (id: number, body: FormData) =>
    fetchApi<Msg>(`/admin/withdrawals/${id}/mark-paid`, {
      method: 'POST',
      body,
    }),
  assignWithdrawal: (id: number, subadminId: number | null) => fetchApi<Msg>(`/admin/withdrawals/${id}/assign`, json('POST', { subadminId })),
  rejectWithdrawal: (id: number, body: FormData) => fetchApi<Msg>(`/admin/withdrawals/${id}/reject`, { method: 'POST', body }),
  updateWithdrawalStatus: (id: number, body: FormData) => fetchApi<Msg>(`/admin/withdrawals/${id}/status`, { method: 'POST', body }),
  runAutoWithdrawals: () => fetchApi<ApiResponse<Record<string, number | boolean>>>('/admin/auto-withdrawals/run', json('POST')),

  // Rekening bank
  getBankAccounts: (params: ListParams) => fetchApi<PaginatedResponse<AdminBankAccount>>(`/admin/bank-accounts${toQuery({ ...params })}`),
  approveBankAccount: (id: number) => fetchApi<Msg>(`/admin/bank-accounts/${id}/approve`, json('PATCH')),
  rejectBankAccount: (id: number) => fetchApi<Msg>(`/admin/bank-accounts/${id}/reject`, json('PATCH')),
  deleteBankAccount: (id: number) => fetchApi<Msg>(`/admin/bank-accounts/${id}`, json('DELETE')),

  // QRIS manual
  getManualQris: () => fetchApi<ApiResponse<ManualQris[]>>('/admin/manual-qris'),
  getQrisStats: (period: RankingPeriod) => fetchApi<ApiResponse<QrisStats>>(`/admin/manual-qris/stats${toQuery({ period })}`),
  createManualQris: (body: { name: string; qrisString: string }) => fetchApi<Msg>('/admin/manual-qris', json('POST', body)),
  deleteManualQris: (id: number) => fetchApi<Msg>(`/admin/manual-qris/${id}`, json('DELETE')),

  // API key HP agent
  getAgentKeys: () => fetchApi<ApiResponse<AgentKeysData>>('/admin/agent-keys'),
  createAgentKey: (body: { name: string; manualQrisId: number }) =>
    fetchApi<ApiResponse<AgentKey>>('/admin/agent-keys', json('POST', body)),
  updateAgentKey: (id: number, body: { name?: string; manualQrisId?: number; isActive?: boolean }) =>
    fetchApi<ApiResponse<AgentKey>>(`/admin/agent-keys/${id}`, json('PATCH', body)),
  regenerateAgentKey: (id: number) => fetchApi<ApiResponse<AgentKey>>(`/admin/agent-keys/${id}/regenerate`, json('POST')),
  deleteAgentKey: (id: number) => fetchApi<Msg>(`/admin/agent-keys/${id}`, json('DELETE')),
  setLegacyAgentKeys: (enabled: boolean) => fetchApi<Msg>('/admin/agent-keys/legacy', json('PUT', { enabled })),

  // Sub admin
  getSubadmins: () => fetchApi<ApiResponse<Subadmin[]>>('/admin/subadmins'),
  createSubadmin: (body: Required<Omit<SubadminPayload, 'isActive'>>) =>
    fetchApi<ApiResponse<Subadmin>>('/admin/subadmins', json('POST', body)),
  updateSubadmin: (id: number, body: SubadminPayload) => fetchApi<ApiResponse<Subadmin>>(`/admin/subadmins/${id}`, json('PATCH', body)),
  deleteSubadmin: (id: number) => fetchApi<Msg>(`/admin/subadmins/${id}`, json('DELETE')),
  getSubadminBalance: (id: number, params: BalanceLogParams) =>
    fetchApi<ApiResponse<SubadminBalanceDetail> & { pagination: Pagination }>(`/admin/subadmins/${id}/balance${toQuery({ ...params })}`),
  getSubadminBalanceLogs: (id: number, params: BalanceLogParams) =>
    fetchApi<PaginatedResponse<SubadminBalanceLog>>(`/admin/subadmins/${id}/balance/logs${toQuery({ ...params })}`),
  getSubadminDailyRecap: (id: number, range: { from: string; to: string }) =>
    fetchApi<ApiResponse<DailyRecap>>(`/admin/subadmins/${id}/balance/daily${toQuery(range)}`),
  getSubadminIncome: (id: number, params: { page?: number; limit?: number }) =>
    fetchApi<ApiResponse<SubadminIncomeDetail> & { pagination: Pagination }>(`/admin/subadmins/${id}/income${toQuery({ ...params })}`),
  deductSubadminIncome: (id: number, body: { amount: number; description?: string }) =>
    fetchApi<Msg>(`/admin/subadmins/${id}/income`, json('POST', body)),
  adjustSubadminBalance: (id: number, body: SubadminBalanceAdjustment) =>
    fetchApi<Msg>(`/admin/subadmins/${id}/balance`, json('POST', body)),

  // Pengaturan sistem
  getSettings: () => fetchApi<ApiResponse<AdminSettings>>('/admin/settings'),
  getSendwaConfig: () =>
    fetchApi<ApiResponse<{ apiKey: string | null; webhookSecret: string | null; webhookUrl: string }>>('/admin/sendwa-config'),
  updateSendwaConfig: (body: { apiKey?: string; webhookSecret?: string }) => fetchApi<Msg>('/admin/sendwa-config', json('PUT', body)),
  updateSettings: (body: Record<string, unknown>) => fetchApi<Msg>('/admin/settings', json('PATCH', body)),
  backupDatabase: () => fetchBlob('/admin/backup-db'),

  // Tracking transaksi
  getTransactionTracking: (params: ListParams & { period?: RankingPeriod; sortBy?: 'amount' | 'fee' }) =>
    fetchApi<PaginatedResponse<TrackedTransaction> & { summary: TrackingSummary }>(`/admin/transaction-tracking${toQuery({ ...params })}`),
  // Ringkasan per merchant
  getMerchantRanking: (params: ListParams & { period?: RankingPeriod; sortBy?: RankingSort }) =>
    fetchApi<PaginatedResponse<MerchantRankingRow>>(`/admin/merchant-ranking${toQuery({ ...params })}`),

  // Log perubahan webhook live oleh merchant
  getWebhookLogs: (params: ListParams & { action?: WebhookLogAction }) =>
    fetchApi<PaginatedResponse<WebhookChangeLog>>(`/admin/webhook-logs${toQuery({ ...params })}`),

  // Log aktivitas
  getLogs: (params: { page?: number; limit?: number }) =>
    fetchApi<ApiResponse<AdminLog[]> & { total: number; page: number }>(`/admin/logs${toQuery({ ...params })}`),
  createLog: (body: FormData) => fetchApi<Msg>('/admin/logs', { method: 'POST', body }),
};
