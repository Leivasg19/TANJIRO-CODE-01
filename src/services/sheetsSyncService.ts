/**
 * ============================================================================
 * GOOGLE SHEETS SHARED SYNC & DEVICE IDENTITY SERVICE (sheetsSyncService.ts)
 * Tanjiro - Assistente de Rotina, Estudos & Finanças
 * ============================================================================
 * Substitui a simulação em memória/SSE por sincronização real compartilhada
 * via Google Sheets API v4 + Google Drive API v3 (escopo drive.file).
 *
 * Princípios:
 * 1. Identidade local única persistida em localStorage ('leivas_device_id') via crypto.randomUUID().
 * 2. Detecção real de tipo de dispositivo (PWA mobile vs navegador desktop/mobile) — sem IP.
 * 3. Toda comparação "ESTE APARELHO" compara estritamente device.id === localDeviceId.
 * 4. Merge determinístico por timestamp ISO (updatedAt) entre Notebook e Celular.
 * 5. Operações de gravação/exclusão no Google Sheets exigem confirmação explícita do usuário.
 */

import {
  Task,
  Subject,
  MonthlyExpense,
  WishlistItem,
  FinanceGoal,
  IncomeIdea,
  RecurringCommitment,
  DailyNote,
  CalendarEvent,
} from '../types';
import { clearAccessToken } from './authService.js';

export type DeviceType = 'mobile_pwa' | 'mobile_web' | 'desktop_pwa' | 'desktop_web';

export interface ConnectedDevice {
  id: string;
  serialCode?: string;
  name: string;
  role: 'notebook' | 'mobile';
  deviceType: DeviceType;
  platform: DeviceType;
  userAgentSummary?: string;
  updatedAt: string;
  lastActive: string;
  isCurrent?: boolean;
  registeredInSheet?: boolean;
}

export interface SheetSyncStatePayload {
  tasks: Task[];
  commitments: RecurringCommitment[];
  calendarEvents: CalendarEvent[];
  subjects: Subject[];
  monthlyExpenses: MonthlyExpense[];
  wishlistItems: WishlistItem[];
  financeGoals: FinanceGoal[];
  incomeIdeas: IncomeIdea[];
  dailyNotes: DailyNote[];
  monthlyIncome: number;
  availableBalanceToday: number;
  sectionUpdatedAt: Record<string, string>;
  deletedRecords: {
    tasks: Record<string, string>;
    expenses: Record<string, string>;
    wishlist: Record<string, string>;
    goals: Record<string, string>;
    incomeIdeas: Record<string, string>;
    notes: Record<string, string>;
  };
}

export interface RemoteSheetSnapshot {
  spreadsheetId: string;
  spreadsheetUrl: string;
  fetchedAt: string;
  devices: ConnectedDevice[];
  deletedDeviceIds: Record<string, string>;
  tasks: Task[];
  deletedTasks: Record<string, string>;
  monthlyExpenses: MonthlyExpense[];
  deletedExpenses: Record<string, string>;
  wishlistItems: WishlistItem[];
  deletedWishlist: Record<string, string>;
  financeGoals: FinanceGoal[];
  deletedGoals: Record<string, string>;
  incomeIdeas: IncomeIdea[];
  deletedIncomeIdeas: Record<string, string>;
  monthlyIncome?: { value: number; updatedAt: string };
  availableBalanceToday?: { value: number; updatedAt: string };
  dailyNotes: DailyNote[];
  deletedNotes: Record<string, string>;
  commitments?: { value: RecurringCommitment[]; updatedAt: string };
  calendarEvents?: { value: CalendarEvent[]; updatedAt: string };
  subjects?: { value: Subject[]; updatedAt: string };
}

export const DEVICE_ID_STORAGE_KEY = 'leivas_device_id';
export const DEVICE_TYPE_STORAGE_KEY = 'leivas_device_type';
export const DEVICE_NAME_STORAGE_KEY = 'leivas_device_name';
export const DEVICE_NAME_UPDATED_AT_KEY = 'leivas_device_name_updated_at';
export const DEVICE_DETECTED_MODEL_KEY = 'leivas_detected_device_model';
export const SPREADSHEET_ID_CACHE_KEY = 'leivas_sync_spreadsheet_id';
export const SPREADSHEET_TITLE = 'Tanjiro - Base Sincronizada (Leivas)';

export const SHEET_TABS = {
  DEVICES: 'Dispositivos',
  TASKS: 'Tarefas',
  FINANCES: 'Financas',
  NOTES: 'Notas',
  APP_STATE: 'EstadoApp',
} as const;

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const SHEETS_API_BASE = 'https://sheets.googleapis.com/v4';

const SHEET_HEADERS: Record<string, string[]> = {
  [SHEET_TABS.DEVICES]: ['id', 'name', 'role', 'deviceType', 'userAgentSummary', 'updatedAt', 'deleted'],
  [SHEET_TABS.TASKS]: ['id', 'payloadJson', 'updatedAt', 'deleted'],
  [SHEET_TABS.FINANCES]: ['id', 'section', 'payloadJson', 'updatedAt', 'deleted'],
  [SHEET_TABS.NOTES]: ['id', 'date', 'payloadJson', 'updatedAt', 'deleted'],
  [SHEET_TABS.APP_STATE]: ['key', 'payloadJson', 'updatedAt'],
};

/* ============================================================================
   1. IDENTIDADE LOCAL REAL DO DISPOSITIVO (SEM IP!)
   ============================================================================ */

export function generateDeviceUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // RFC 4122 v4 fallback using crypto.getRandomValues when available
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  return `00000000-0000-4000-8000-${Date.now().toString(16).padStart(12, '0').slice(-12)}`;
}

export function detectDeviceType(userAgent: string, isStandalone: boolean): DeviceType {
  const ua = (userAgent || '').toLowerCase();
  const isMobile = /android|iphone|ipad|ipod|mobile|windows phone/i.test(ua);
  if (isMobile) {
    return isStandalone ? 'mobile_pwa' : 'mobile_web';
  }
  return isStandalone ? 'desktop_pwa' : 'desktop_web';
}

export function getDeviceTypeLabel(deviceType: DeviceType): string {
  switch (deviceType) {
    case 'mobile_pwa':
      return 'App PWA Mobile';
    case 'mobile_web':
      return 'Navegador Mobile';
    case 'desktop_pwa':
      return 'App PWA Desktop';
    case 'desktop_web':
    default:
      return 'Navegador Desktop';
  }
}

export function summarizeUserAgent(userAgent: string): string {
  const ua = userAgent || '';
  const os = /android/i.test(ua)
    ? 'Android'
    : /iphone|ipad|ipod/i.test(ua)
    ? 'iOS'
    : /windows/i.test(ua)
    ? 'Windows'
    : /mac os|macintosh/i.test(ua)
    ? 'macOS'
    : /linux/i.test(ua)
    ? 'Linux'
    : 'Sistema';

  const browser = /edg\//i.test(ua)
    ? 'Edge'
    : /firefox\//i.test(ua)
    ? 'Firefox'
    : /chrome\//i.test(ua)
    ? 'Chrome'
    : /safari\//i.test(ua)
    ? 'Safari'
    : 'WebView';

  return `${os} • ${browser}`;
}

export function isStandaloneDisplayMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const standaloneMedia = window.matchMedia?.('(display-mode: standalone)')?.matches ?? false;
    const iosStandalone = Boolean((navigator as any)?.standalone);
    return standaloneMedia || iosStandalone;
  } catch {
    return false;
  }
}

interface NavigatorUAData {
  mobile?: boolean;
  platform?: string;
  getHighEntropyValues?: (hints: string[]) => Promise<{
    model?: string;
    platform?: string;
    platformVersion?: string;
  }>;
}

/**
 * Formata um identificador curto estilo número de série a partir do deviceId UUID persistente.
 * Ex: "a3f91b2c-4d5e-..." -> "#A3F9-1B2C"
 */
export function formatDeviceSerialId(deviceId: string): string {
  const clean = (deviceId || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  if (clean.length >= 8) {
    return `#${clean.slice(0, 4)}-${clean.slice(4, 8)}`;
  }
  const padded = clean.padEnd(8, '0');
  return `#${padded.slice(0, 4)}-${padded.slice(4, 8)}`;
}

function normalizeMobileModelName(rawModel: string): string {
  const trimmed = rawModel.trim();
  if (!trimmed) return '';
  if (/^moto\b/i.test(trimmed)) {
    const formatted = trimmed.replace(/^moto\b/i, 'Moto');
    return `Motorola ${formatted}`;
  }
  if (/^motorola\b/i.test(trimmed)) {
    return trimmed.replace(/^motorola\b/i, 'Motorola');
  }
  if (/^sm-/i.test(trimmed)) {
    return `Samsung ${trimmed.toUpperCase()}`;
  }
  return trimmed;
}

/**
 * Determina o nome/modelo inicial do aparelho usando User-Agent Client Hints (model, platform)
 * com fallback para análise de navigator.userAgent.
 */
export function buildInitialDeviceName(options: {
  userAgent: string;
  model?: string;
  platform?: string;
  isMobile?: boolean;
}): string {
  const ua = options.userAgent || '';
  const isMobile =
    options.isMobile ?? /android|iphone|ipad|ipod|mobile|windows phone/i.test(ua);

  if (isMobile) {
    const hintModel = (options.model || '').trim();
    if (hintModel && !/^(k|unknown|generic)$/i.test(hintModel)) {
      return normalizeMobileModelName(hintModel);
    }

    if (/iphone/i.test(ua)) return 'iPhone';
    if (/ipad/i.test(ua)) return 'iPad';

    // Extrai modelo do User-Agent Android (ignorando o token genérico "K" do UA Reduction)
    const androidMatch = ua.match(/Android[^;)]*;\s*([^;)]+?)\s*(?:Build\/|\))/i);
    const uaModel = androidMatch?.[1]?.trim() || '';
    if (uaModel && !/^(k|wv|linux|android)$/i.test(uaModel)) {
      return normalizeMobileModelName(uaModel);
    }

    return /android/i.test(ua) ? 'Celular Android' : 'Celular Mobile';
  }

  const plat = (options.platform || '').toLowerCase();
  if (plat.includes('mac') || /macintosh|mac os x/i.test(ua)) {
    return 'MacBook';
  }
  return 'Notebook Windows';
}

/**
 * Obtém ou gera o UUID único persistente deste aparelho em localStorage ('leivas_device_id')
 * junto com o tipo real detectado pelo navegador ('leivas_device_type').
 */
export function getDeviceId(): string {
  if (typeof window === 'undefined') return 'server';
  let id = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!id || !uuidRegex.test(id)) {
    id = generateDeviceUuid();
    localStorage.setItem(DEVICE_ID_STORAGE_KEY, id);
  }
  const detectedType = detectDeviceType(navigator.userAgent || '', isStandaloneDisplayMode());
  localStorage.setItem(DEVICE_TYPE_STORAGE_KEY, detectedType);
  return id;
}

export function getCustomDeviceName(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(DEVICE_NAME_STORAGE_KEY);
}

export function setCustomDeviceName(name: string, updatedAt?: string): void {
  if (typeof window === 'undefined') return;
  if (!name || !name.trim()) {
    localStorage.removeItem(DEVICE_NAME_STORAGE_KEY);
    localStorage.removeItem(DEVICE_NAME_UPDATED_AT_KEY);
  } else {
    localStorage.setItem(DEVICE_NAME_STORAGE_KEY, name.trim());
    localStorage.setItem(DEVICE_NAME_UPDATED_AT_KEY, updatedAt || new Date().toISOString());
  }
}

export async function resolveDeviceModelInfo(): Promise<ConnectedDevice> {
  if (typeof window === 'undefined') return getDeviceInfo();

  const ua = navigator.userAgent || '';
  const deviceType = detectDeviceType(ua, isStandaloneDisplayMode());
  const isMobile = deviceType === 'mobile_pwa' || deviceType === 'mobile_web';

  let highEntropyModel: string | undefined;
  let highEntropyPlatform: string | undefined;

  try {
    const navWithUAData = navigator as Navigator & { userAgentData?: NavigatorUAData };
    if (navWithUAData.userAgentData?.getHighEntropyValues) {
      const hints = await navWithUAData.userAgentData.getHighEntropyValues(['model', 'platform']);
      highEntropyModel = hints?.model;
      highEntropyPlatform = hints?.platform || navWithUAData.userAgentData.platform;
    } else if (navWithUAData.userAgentData?.platform) {
      highEntropyPlatform = navWithUAData.userAgentData.platform;
    }
  } catch {
    // Fallback automático para navigator.userAgent abaixo
  }

  const detectedName = buildInitialDeviceName({
    userAgent: ua,
    model: highEntropyModel,
    platform: highEntropyPlatform,
    isMobile,
  });

  localStorage.setItem(DEVICE_DETECTED_MODEL_KEY, detectedName);
  return getDeviceInfo();
}

export function getDeviceInfo(): ConnectedDevice {
  if (typeof window === 'undefined') {
    const nowIso = new Date().toISOString();
    return {
      id: 'server',
      serialCode: formatDeviceSerialId('server00'),
      name: 'Servidor',
      role: 'notebook',
      deviceType: 'desktop_web',
      platform: 'desktop_web',
      userAgentSummary: 'Node.js',
      updatedAt: nowIso,
      lastActive: nowIso,
      isCurrent: false,
    };
  }

  const id = getDeviceId();
  const ua = navigator.userAgent || '';
  const deviceType = detectDeviceType(ua, isStandaloneDisplayMode());
  localStorage.setItem(DEVICE_TYPE_STORAGE_KEY, deviceType);

  const isMobile = deviceType === 'mobile_pwa' || deviceType === 'mobile_web';
  const role: 'notebook' | 'mobile' = isMobile ? 'mobile' : 'notebook';
  const cachedDetectedModel = localStorage.getItem(DEVICE_DETECTED_MODEL_KEY);
  const fallbackName = buildInitialDeviceName({ userAgent: ua, isMobile });
  const customName = getCustomDeviceName();
  const nowIso = new Date().toISOString();

  return {
    id,
    serialCode: formatDeviceSerialId(id),
    name: customName || cachedDetectedModel || fallbackName,
    role,
    deviceType,
    platform: deviceType,
    userAgentSummary: summarizeUserAgent(ua),
    updatedAt: nowIso,
    lastActive: nowIso,
    isCurrent: true,
  };
}

/**
 * Marca exclusivamente o card cujo id é igual ao localDeviceId como "ESTE APARELHO".
 * Nunca compara por IP, role ou plataforma.
 */
export function markCurrentDevice<T extends { id: string }>(
  devices: T[],
  localDeviceId: string
): Array<T & { isCurrent: boolean }> {
  return devices.map((device) => ({
    ...device,
    isCurrent: Boolean(localDeviceId) && device.id === localDeviceId,
  }));
}

/* ============================================================================
   2. MERGE DETERMINÍSTICO POR TIMESTAMP ISO (updatedAt)
   ============================================================================ */

export function parseIsoTimestamp(iso?: string): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

export function mergeRecordsByUpdatedAt<T extends { id: string; updatedAt?: string }>(
  localItems: T[],
  remoteItems: T[],
  remoteDeleted: Record<string, string> = {},
  localDeleted: Record<string, string> = {}
): T[] {
  const byId = new Map<string, T>();

  for (const item of localItems) {
    byId.set(item.id, item);
  }

  for (const remote of remoteItems) {
    const existing = byId.get(remote.id);
    if (!existing) {
      const localDelMs = parseIsoTimestamp(localDeleted[remote.id]);
      const remoteMs = parseIsoTimestamp(remote.updatedAt);
      if (localDelMs > remoteMs) {
        continue;
      }
      byId.set(remote.id, remote);
      continue;
    }

    const localMs = parseIsoTimestamp(existing.updatedAt);
    const remoteMs = parseIsoTimestamp(remote.updatedAt);
    if (remoteMs > localMs) {
      byId.set(remote.id, remote);
    }
  }

  const merged: T[] = [];
  for (const [id, item] of byId.entries()) {
    const itemMs = parseIsoTimestamp(item.updatedAt);
    const remoteDelMs = parseIsoTimestamp(remoteDeleted[id]);
    const localDelMs = parseIsoTimestamp(localDeleted[id]);
    if (remoteDelMs > itemMs || localDelMs > itemMs) {
      continue;
    }
    merged.push(item);
  }

  return merged;
}

export function pickNewerSection<T>(
  localValue: T,
  localUpdatedAt: string | undefined,
  remoteValue: T | undefined,
  remoteUpdatedAt: string | undefined
): { value: T; updatedAt: string; fromRemote: boolean } {
  if (remoteValue === undefined) {
    return {
      value: localValue,
      updatedAt: localUpdatedAt || new Date().toISOString(),
      fromRemote: false,
    };
  }
  const localMs = parseIsoTimestamp(localUpdatedAt);
  const remoteMs = parseIsoTimestamp(remoteUpdatedAt);
  if (remoteMs > localMs) {
    return {
      value: remoteValue,
      updatedAt: remoteUpdatedAt || new Date().toISOString(),
      fromRemote: true,
    };
  }
  return {
    value: localValue,
    updatedAt: localUpdatedAt || new Date().toISOString(),
    fromRemote: false,
  };
}

/* ============================================================================
   3. GOOGLE DRIVE & GOOGLE SHEETS API CLIENT
   ============================================================================ */

async function fetchGoogleApi(url: string, accessToken: string, options: RequestInit = {}): Promise<any> {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (res.status === 401) {
    clearAccessToken();
    throw new Error('Sessão Google expirada (401). Conecte sua Conta Google novamente.');
  }

  if (!res.ok) {
    const rawText = await res.text().catch(() => '');
    let parsedErr: any = null;
    try {
      parsedErr = JSON.parse(rawText);
    } catch {
      parsedErr = null;
    }

    const googleMsg = parsedErr?.error?.message || rawText || res.statusText;
    const reason = parsedErr?.error?.errors?.[0]?.reason || '';

    let friendlyMsg = `Google API HTTP ${res.status}: ${googleMsg}`;
    if (
      res.status === 403 &&
      (reason === 'accessNotConfigured' ||
        googleMsg.includes('has not been used in project') ||
        googleMsg.includes('is disabled'))
    ) {
      friendlyMsg = `API do Google Sheets/Drive desativada no projeto Google Cloud (HTTP 403). Abra o botão de diagnóstico no topo para ativar a API em 1 clique. Detalhe: ${googleMsg}`;
    } else if (
      res.status === 403 &&
      (reason === 'insufficientPermissions' ||
        googleMsg.includes('insufficient authentication scopes'))
    ) {
      friendlyMsg =
        'Permissões insuficientes (HTTP 403): clique em "Conectar Google" e marque TODAS as caixas de permissão (Planilhas, Drive, Agenda e Tarefas).';
    }

    const err: any = new Error(friendlyMsg);
    err.status = res.status;
    err.reason = reason;
    throw err;
  }

  if (res.status === 204) return null;
  return res.json();
}

function getSpreadsheetUrl(spreadsheetId: string): string {
  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}`;
}

async function ensureRequiredTabs(
  accessToken: string,
  spreadsheetId: string,
  existingTitles: string[]
): Promise<string[]> {
  const requiredTabs = Object.values(SHEET_TABS);
  const missingTabs = requiredTabs.filter((tab) => !existingTitles.includes(tab));

  if (missingTabs.length > 0) {
    await fetchGoogleApi(`${SHEETS_API_BASE}/spreadsheets/${spreadsheetId}:batchUpdate`, accessToken, {
      method: 'POST',
      body: JSON.stringify({
        requests: missingTabs.map((title) => ({
          addSheet: {
            properties: { title },
          },
        })),
      }),
    });

    // Escreve cabeçalhos nas abas recém-criadas
    await fetchGoogleApi(`${SHEETS_API_BASE}/spreadsheets/${spreadsheetId}/values:batchUpdate`, accessToken, {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'RAW',
        data: missingTabs.map((title) => ({
          range: `'${title}'!A1`,
          values: [SHEET_HEADERS[title]],
        })),
      }),
    });
  }

  return Array.from(new Set([...existingTitles, ...missingTabs]));
}

/**
 * Localiza a planilha compartilhada do Tanjiro no Google Drive do usuário
 * (ou cria na primeira execução) e verifica dinamicamente as abas pela metadata.
 */
export async function findOrCreateTanjiroSpreadsheet(accessToken: string): Promise<{
  spreadsheetId: string;
  sheetTitles: string[];
  createdNew: boolean;
}> {
  if (typeof window !== 'undefined') {
    const cachedId = localStorage.getItem(SPREADSHEET_ID_CACHE_KEY);
    if (cachedId) {
      try {
        const meta = await fetchGoogleApi(
          `${SHEETS_API_BASE}/spreadsheets/${encodeURIComponent(cachedId)}?fields=properties.title,sheets.properties.title`,
          accessToken
        );
        const existingTitles: string[] = (meta?.sheets || [])
          .map((s: any) => s?.properties?.title)
          .filter(Boolean);
        const sheetTitles = await ensureRequiredTabs(accessToken, cachedId, existingTitles);
        return { spreadsheetId: cachedId, sheetTitles, createdNew: false };
      } catch (err: any) {
        if (err?.reason === 'accessNotConfigured' || err?.reason === 'insufficientPermissions') {
          throw err;
        }
        if (err?.status !== 404 && err?.status !== 403) {
          throw err;
        }
        localStorage.removeItem(SPREADSHEET_ID_CACHE_KEY);
      }
    }
  }

  // Busca no Drive pela planilha com o nome oficial
  const query = `name='${SPREADSHEET_TITLE}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`;
  const searchRes = await fetchGoogleApi(
    `${DRIVE_API_BASE}/files?q=${encodeURIComponent(query)}&fields=files(id,name,modifiedTime)&orderBy=modifiedTime desc`,
    accessToken
  );

  const foundFile = Array.isArray(searchRes?.files) && searchRes.files.length > 0 ? searchRes.files[0] : null;

  if (foundFile?.id) {
    const spreadsheetId: string = foundFile.id;
    if (typeof window !== 'undefined') {
      localStorage.setItem(SPREADSHEET_ID_CACHE_KEY, spreadsheetId);
    }
    const meta = await fetchGoogleApi(
      `${SHEETS_API_BASE}/spreadsheets/${encodeURIComponent(spreadsheetId)}?fields=properties.title,sheets.properties.title`,
      accessToken
    );
    const existingTitles: string[] = (meta?.sheets || [])
      .map((s: any) => s?.properties?.title)
      .filter(Boolean);
    const sheetTitles = await ensureRequiredTabs(accessToken, spreadsheetId, existingTitles);
    return { spreadsheetId, sheetTitles, createdNew: false };
  }

  // Cria uma nova planilha com todas as abas estruturadas
  const requiredTabs = Object.values(SHEET_TABS);
  const created = await fetchGoogleApi(`${SHEETS_API_BASE}/spreadsheets`, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      properties: {
        title: SPREADSHEET_TITLE,
        locale: 'pt_BR',
      },
      sheets: requiredTabs.map((title) => ({
        properties: { title },
      })),
    }),
  });

  const newId: string = created.spreadsheetId;
  if (typeof window !== 'undefined') {
    localStorage.setItem(SPREADSHEET_ID_CACHE_KEY, newId);
  }

  await fetchGoogleApi(`${SHEETS_API_BASE}/spreadsheets/${encodeURIComponent(newId)}/values:batchUpdate`, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      valueInputOption: 'RAW',
      data: requiredTabs.map((title) => ({
        range: `'${title}'!A1`,
        values: [SHEET_HEADERS[title]],
      })),
    }),
  });

  return { spreadsheetId: newId, sheetTitles: requiredTabs, createdNew: true };
}

function safeJsonParse<T>(raw: string | undefined): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/**
 * Lê todos os dados compartilhados diretamente do Google Sheets (leitura não-destrutiva).
 */
export async function pullFromGoogleSheets(accessToken: string): Promise<RemoteSheetSnapshot> {
  const { spreadsheetId, sheetTitles } = await findOrCreateTanjiroSpreadsheet(accessToken);
  const localDeviceId = getDeviceId();

  const ranges = [
    SHEET_TABS.DEVICES,
    SHEET_TABS.TASKS,
    SHEET_TABS.FINANCES,
    SHEET_TABS.NOTES,
    SHEET_TABS.APP_STATE,
  ]
    .filter((t) => sheetTitles.includes(t))
    .map((t) => `ranges=${encodeURIComponent(`'${t}'!A2:Z`)}`)
    .join('&');

  const batchRes = await fetchGoogleApi(
    `${SHEETS_API_BASE}/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchGet?${ranges}`,
    accessToken
  );

  const valueRanges: Array<{ range: string; values?: string[][] }> = batchRes?.valueRanges || [];
  const getRowsForTab = (tabName: string): string[][] => {
    const match = valueRanges.find((vr) => vr.range?.startsWith(`'${tabName}'`) || vr.range?.startsWith(tabName));
    return match?.values || [];
  };

  // 1. Dispositivos
  const devices: ConnectedDevice[] = [];
  const deletedDeviceIds: Record<string, string> = {};
  for (const row of getRowsForTab(SHEET_TABS.DEVICES)) {
    const [id, name, role, deviceType, userAgentSummary, updatedAt, deleted] = row;
    if (!id) continue;
    if (deleted === 'true') {
      deletedDeviceIds[id] = updatedAt || '';
      continue;
    }
    const validType: DeviceType =
      deviceType === 'mobile_pwa' ||
      deviceType === 'mobile_web' ||
      deviceType === 'desktop_pwa' ||
      deviceType === 'desktop_web'
        ? deviceType
        : role === 'mobile'
        ? 'mobile_web'
        : 'desktop_web';

    const resolvedName =
      name || (role === 'mobile' ? 'Celular Android' : 'Notebook Windows');

    if (id === localDeviceId && typeof window !== 'undefined' && name) {
      const localNameUpdatedAt = localStorage.getItem(DEVICE_NAME_UPDATED_AT_KEY) || undefined;
      if (parseIsoTimestamp(updatedAt) > parseIsoTimestamp(localNameUpdatedAt)) {
        setCustomDeviceName(name, updatedAt || new Date().toISOString());
      }
    }

    devices.push({
      id,
      serialCode: formatDeviceSerialId(id),
      name: resolvedName,
      role: role === 'mobile' ? 'mobile' : 'notebook',
      deviceType: validType,
      platform: validType,
      userAgentSummary: userAgentSummary || '',
      updatedAt: updatedAt || new Date().toISOString(),
      lastActive: updatedAt || new Date().toISOString(),
      isCurrent: id === localDeviceId,
      registeredInSheet: true,
    });
  }

  // 2. Tarefas
  const tasks: Task[] = [];
  const deletedTasks: Record<string, string> = {};
  for (const row of getRowsForTab(SHEET_TABS.TASKS)) {
    const [id, payloadJson, updatedAt, deleted] = row;
    if (!id) continue;
    if (deleted === 'true') {
      deletedTasks[id] = updatedAt || '';
      continue;
    }
    const parsed = safeJsonParse<Task>(payloadJson);
    if (parsed && parsed.id) {
      tasks.push({ ...parsed, updatedAt: parsed.updatedAt || updatedAt });
    }
  }

  // 3. Finanças
  const monthlyExpenses: MonthlyExpense[] = [];
  const deletedExpenses: Record<string, string> = {};
  const wishlistItems: WishlistItem[] = [];
  const deletedWishlist: Record<string, string> = {};
  const financeGoals: FinanceGoal[] = [];
  const deletedGoals: Record<string, string> = {};
  const incomeIdeas: IncomeIdea[] = [];
  const deletedIncomeIdeas: Record<string, string> = {};
  let monthlyIncome: { value: number; updatedAt: string } | undefined;
  let availableBalanceToday: { value: number; updatedAt: string } | undefined;

  for (const row of getRowsForTab(SHEET_TABS.FINANCES)) {
    const [id, section, payloadJson, updatedAt, deleted] = row;
    if (!id || !section) continue;

    if (section === 'scalar_monthly_income') {
      const parsed = safeJsonParse<{ value: number }>(payloadJson);
      if (parsed && typeof parsed.value === 'number') {
        monthlyIncome = { value: parsed.value, updatedAt: updatedAt || '' };
      }
      continue;
    }
    if (section === 'scalar_balance_today') {
      const parsed = safeJsonParse<{ value: number }>(payloadJson);
      if (parsed && typeof parsed.value === 'number') {
        availableBalanceToday = { value: parsed.value, updatedAt: updatedAt || '' };
      }
      continue;
    }

    if (deleted === 'true') {
      if (section === 'expense') deletedExpenses[id] = updatedAt || '';
      else if (section === 'wishlist') deletedWishlist[id] = updatedAt || '';
      else if (section === 'goal') deletedGoals[id] = updatedAt || '';
      else if (section === 'income_idea') deletedIncomeIdeas[id] = updatedAt || '';
      continue;
    }

    if (section === 'expense') {
      const parsed = safeJsonParse<MonthlyExpense>(payloadJson);
      if (parsed?.id) monthlyExpenses.push({ ...parsed, updatedAt: parsed.updatedAt || updatedAt });
    } else if (section === 'wishlist') {
      const parsed = safeJsonParse<WishlistItem>(payloadJson);
      if (parsed?.id) wishlistItems.push({ ...parsed, updatedAt: parsed.updatedAt || updatedAt });
    } else if (section === 'goal') {
      const parsed = safeJsonParse<FinanceGoal>(payloadJson);
      if (parsed?.id) financeGoals.push({ ...parsed, updatedAt: parsed.updatedAt || updatedAt });
    } else if (section === 'income_idea') {
      const parsed = safeJsonParse<IncomeIdea>(payloadJson);
      if (parsed?.id) incomeIdeas.push({ ...parsed, updatedAt: parsed.updatedAt || updatedAt });
    }
  }

  // 4. Notas Diárias
  const dailyNotes: DailyNote[] = [];
  const deletedNotes: Record<string, string> = {};
  for (const row of getRowsForTab(SHEET_TABS.NOTES)) {
    const [id, _date, payloadJson, updatedAt, deleted] = row;
    if (!id) continue;
    if (deleted === 'true') {
      deletedNotes[id] = updatedAt || '';
      continue;
    }
    const parsed = safeJsonParse<DailyNote>(payloadJson);
    if (parsed?.id) {
      dailyNotes.push({ ...parsed, updatedAt: parsed.updatedAt || updatedAt || new Date().toISOString() });
    }
  }

  // 5. Estado Geral do App (Compromissos, Eventos, Matérias)
  let commitments: { value: RecurringCommitment[]; updatedAt: string } | undefined;
  let calendarEvents: { value: CalendarEvent[]; updatedAt: string } | undefined;
  let subjects: { value: Subject[]; updatedAt: string } | undefined;

  for (const row of getRowsForTab(SHEET_TABS.APP_STATE)) {
    const [key, payloadJson, updatedAt] = row;
    if (!key) continue;
    if (key === 'commitments') {
      const parsed = safeJsonParse<RecurringCommitment[]>(payloadJson);
      if (Array.isArray(parsed)) commitments = { value: parsed, updatedAt: updatedAt || '' };
    } else if (key === 'calendarEvents') {
      const parsed = safeJsonParse<CalendarEvent[]>(payloadJson);
      if (Array.isArray(parsed)) calendarEvents = { value: parsed, updatedAt: updatedAt || '' };
    } else if (key === 'subjects') {
      const parsed = safeJsonParse<Subject[]>(payloadJson);
      if (Array.isArray(parsed)) subjects = { value: parsed, updatedAt: updatedAt || '' };
    }
  }

  return {
    spreadsheetId,
    spreadsheetUrl: getSpreadsheetUrl(spreadsheetId),
    fetchedAt: new Date().toISOString(),
    devices: markCurrentDevice(devices, localDeviceId),
    deletedDeviceIds,
    tasks,
    deletedTasks,
    monthlyExpenses,
    deletedExpenses,
    wishlistItems,
    deletedWishlist,
    financeGoals,
    deletedGoals,
    incomeIdeas,
    deletedIncomeIdeas,
    monthlyIncome,
    availableBalanceToday,
    dailyNotes,
    deletedNotes,
    commitments,
    calendarEvents,
    subjects,
  };
}

/**
 * Grava o estado mesclado e o registro deste dispositivo no Google Sheets.
 * DEVE ser chamado apenas após confirmação explícita do usuário.
 */
export async function pushToGoogleSheets(
  accessToken: string,
  payload: SheetSyncStatePayload
): Promise<{
  spreadsheetId: string;
  spreadsheetUrl: string;
  syncedAt: string;
  devices: ConnectedDevice[];
}> {
  const { spreadsheetId } = await findOrCreateTanjiroSpreadsheet(accessToken);
  const currentRemote = await pullFromGoogleSheets(accessToken);
  const localDevice = getDeviceInfo();
  const nowIso = new Date().toISOString();

  // Mescla dispositivos preservando outros aparelhos cadastrados (nunca apaga o outro dispositivo!)
  const deviceMap = new Map<string, ConnectedDevice & { deleted?: boolean }>();
  for (const remDev of currentRemote.devices) {
    deviceMap.set(remDev.id, { ...remDev, deleted: false });
  }
  const remoteSelf = currentRemote.devices.find((d) => d.id === localDevice.id);
  const localNameUpdatedAt =
    typeof window !== 'undefined' ? localStorage.getItem(DEVICE_NAME_UPDATED_AT_KEY) || undefined : undefined;
  const resolvedLocalName =
    remoteSelf && parseIsoTimestamp(remoteSelf.updatedAt) > parseIsoTimestamp(localNameUpdatedAt)
      ? remoteSelf.name
      : localDevice.name;

  deviceMap.set(localDevice.id, {
    ...localDevice,
    name: resolvedLocalName,
    updatedAt: nowIso,
    lastActive: nowIso,
    registeredInSheet: true,
    deleted: false,
  });

  const deviceRows: string[][] = [
    SHEET_HEADERS[SHEET_TABS.DEVICES],
    ...Array.from(deviceMap.values()).map((d) => [
      d.id,
      d.name,
      d.role,
      d.deviceType,
      d.userAgentSummary || '',
      d.updatedAt || nowIso,
      d.deleted ? 'true' : 'false',
    ]),
  ];

  // Tarefas (mescla antes de gravar para não perder edições mais recentes do outro aparelho)
  const mergedTasks = mergeRecordsByUpdatedAt(
    payload.tasks,
    currentRemote.tasks,
    currentRemote.deletedTasks,
    payload.deletedRecords.tasks
  );
  const taskRows: string[][] = [
    SHEET_HEADERS[SHEET_TABS.TASKS],
    ...mergedTasks.map((t) => [t.id, JSON.stringify(t), t.updatedAt || nowIso, 'false']),
    ...Object.entries(payload.deletedRecords.tasks).map(([id, delAt]) => [id, '', delAt, 'true']),
  ];

  // Finanças
  const mergedExpenses = mergeRecordsByUpdatedAt(
    payload.monthlyExpenses,
    currentRemote.monthlyExpenses,
    currentRemote.deletedExpenses,
    payload.deletedRecords.expenses
  );
  const mergedWishlist = mergeRecordsByUpdatedAt(
    payload.wishlistItems,
    currentRemote.wishlistItems,
    currentRemote.deletedWishlist,
    payload.deletedRecords.wishlist
  );
  const mergedGoals = mergeRecordsByUpdatedAt(
    payload.financeGoals,
    currentRemote.financeGoals,
    currentRemote.deletedGoals,
    payload.deletedRecords.goals
  );
  const mergedIdeas = mergeRecordsByUpdatedAt(
    payload.incomeIdeas,
    currentRemote.incomeIdeas,
    currentRemote.deletedIncomeIdeas,
    payload.deletedRecords.incomeIdeas
  );
  const resolvedMonthlyIncome = pickNewerSection(
    payload.monthlyIncome,
    payload.sectionUpdatedAt.monthlyIncome,
    currentRemote.monthlyIncome?.value,
    currentRemote.monthlyIncome?.updatedAt
  );
  const resolvedBalanceToday = pickNewerSection(
    payload.availableBalanceToday,
    payload.sectionUpdatedAt.availableBalanceToday,
    currentRemote.availableBalanceToday?.value,
    currentRemote.availableBalanceToday?.updatedAt
  );

  const financeRows: string[][] = [
    SHEET_HEADERS[SHEET_TABS.FINANCES],
    [
      'monthlyIncome',
      'scalar_monthly_income',
      JSON.stringify({ value: resolvedMonthlyIncome.value }),
      resolvedMonthlyIncome.updatedAt,
      'false',
    ],
    [
      'availableBalanceToday',
      'scalar_balance_today',
      JSON.stringify({ value: resolvedBalanceToday.value }),
      resolvedBalanceToday.updatedAt,
      'false',
    ],
    ...mergedExpenses.map((e) => [e.id, 'expense', JSON.stringify(e), e.updatedAt || nowIso, 'false']),
    ...Object.entries(payload.deletedRecords.expenses).map(([id, delAt]) => [id, 'expense', '', delAt, 'true']),
    ...mergedWishlist.map((w) => [w.id, 'wishlist', JSON.stringify(w), w.updatedAt || nowIso, 'false']),
    ...Object.entries(payload.deletedRecords.wishlist).map(([id, delAt]) => [id, 'wishlist', '', delAt, 'true']),
    ...mergedGoals.map((g) => [g.id, 'goal', JSON.stringify(g), g.updatedAt || nowIso, 'false']),
    ...Object.entries(payload.deletedRecords.goals).map(([id, delAt]) => [id, 'goal', '', delAt, 'true']),
    ...mergedIdeas.map((i) => [i.id, 'income_idea', JSON.stringify(i), i.updatedAt || nowIso, 'false']),
    ...Object.entries(payload.deletedRecords.incomeIdeas).map(([id, delAt]) => [id, 'income_idea', '', delAt, 'true']),
  ];

  // Notas Diárias
  const mergedNotes = mergeRecordsByUpdatedAt(
    payload.dailyNotes,
    currentRemote.dailyNotes,
    currentRemote.deletedNotes,
    payload.deletedRecords.notes
  );
  const noteRows: string[][] = [
    SHEET_HEADERS[SHEET_TABS.NOTES],
    ...mergedNotes.map((n) => [n.id, n.date, JSON.stringify(n), n.updatedAt || nowIso, 'false']),
    ...Object.entries(payload.deletedRecords.notes).map(([id, delAt]) => [id, '', '', delAt, 'true']),
  ];

  // Estado Geral (Compromissos, Calendário, Estudos)
  const resolvedCommitments = pickNewerSection(
    payload.commitments,
    payload.sectionUpdatedAt.commitments,
    currentRemote.commitments?.value,
    currentRemote.commitments?.updatedAt
  );
  const resolvedCalendarEvents = pickNewerSection(
    payload.calendarEvents,
    payload.sectionUpdatedAt.calendarEvents,
    currentRemote.calendarEvents?.value,
    currentRemote.calendarEvents?.updatedAt
  );
  const resolvedSubjects = pickNewerSection(
    payload.subjects,
    payload.sectionUpdatedAt.subjects,
    currentRemote.subjects?.value,
    currentRemote.subjects?.updatedAt
  );

  const appStateRows: string[][] = [
    SHEET_HEADERS[SHEET_TABS.APP_STATE],
    ['commitments', JSON.stringify(resolvedCommitments.value), resolvedCommitments.updatedAt],
    ['calendarEvents', JSON.stringify(resolvedCalendarEvents.value), resolvedCalendarEvents.updatedAt],
    ['subjects', JSON.stringify(resolvedSubjects.value), resolvedSubjects.updatedAt],
  ];

  // Limpa linhas anteriores de cada aba para evitar sobras obsoletas
  await fetchGoogleApi(`${SHEETS_API_BASE}/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchClear`, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      ranges: [
        `'${SHEET_TABS.DEVICES}'!A1:G`,
        `'${SHEET_TABS.TASKS}'!A1:D`,
        `'${SHEET_TABS.FINANCES}'!A1:E`,
        `'${SHEET_TABS.NOTES}'!A1:E`,
        `'${SHEET_TABS.APP_STATE}'!A1:C`,
      ],
    }),
  });

  await fetchGoogleApi(`${SHEETS_API_BASE}/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      valueInputOption: 'RAW',
      data: [
        { range: `'${SHEET_TABS.DEVICES}'!A1`, values: deviceRows },
        { range: `'${SHEET_TABS.TASKS}'!A1`, values: taskRows },
        { range: `'${SHEET_TABS.FINANCES}'!A1`, values: financeRows },
        { range: `'${SHEET_TABS.NOTES}'!A1`, values: noteRows },
        { range: `'${SHEET_TABS.APP_STATE}'!A1`, values: appStateRows },
      ],
    }),
  });

  const savedDevices = markCurrentDevice(
    Array.from(deviceMap.values()).map((d) => ({ ...d, isCurrent: undefined })),
    localDevice.id
  );

  return {
    spreadsheetId,
    spreadsheetUrl: getSpreadsheetUrl(spreadsheetId),
    syncedAt: nowIso,
    devices: savedDevices,
  };
}

/**
 * Remove um dispositivo cadastrado da aba Dispositivos no Google Sheets.
 * DEVE ser chamado apenas após confirmação explícita do usuário.
 */
export async function removeDeviceFromGoogleSheets(
  accessToken: string,
  targetDeviceId: string
): Promise<ConnectedDevice[]> {
  const { spreadsheetId } = await findOrCreateTanjiroSpreadsheet(accessToken);
  const remote = await pullFromGoogleSheets(accessToken);
  const remaining = remote.devices.filter((d) => d.id !== targetDeviceId);
  const nowIso = new Date().toISOString();

  const deviceRows: string[][] = [
    SHEET_HEADERS[SHEET_TABS.DEVICES],
    ...remaining.map((d) => [
      d.id,
      d.name,
      d.role,
      d.deviceType,
      d.userAgentSummary || '',
      d.updatedAt || nowIso,
      'false',
    ]),
  ];

  await fetchGoogleApi(`${SHEETS_API_BASE}/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchClear`, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      ranges: [`'${SHEET_TABS.DEVICES}'!A1:G`],
    }),
  });

  await fetchGoogleApi(`${SHEETS_API_BASE}/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      valueInputOption: 'RAW',
      data: [{ range: `'${SHEET_TABS.DEVICES}'!A1`, values: deviceRows }],
    }),
  });

  return markCurrentDevice(remaining, getDeviceId());
}

/**
 * Atualiza o nome personalizado de qualquer dispositivo na aba Dispositivos do Google Sheets.
 * DEVE ser chamado apenas após confirmação explícita do usuário.
 */
export async function renameDeviceInGoogleSheets(
  accessToken: string,
  targetDeviceId: string,
  newName: string
): Promise<ConnectedDevice[]> {
  const cleanName = newName.trim();
  if (!cleanName) {
    throw new Error('O nome do dispositivo não pode ficar vazio.');
  }

  const { spreadsheetId } = await findOrCreateTanjiroSpreadsheet(accessToken);
  const remote = await pullFromGoogleSheets(accessToken);
  const localDevice = getDeviceInfo();
  const nowIso = new Date().toISOString();

  if (targetDeviceId === localDevice.id) {
    setCustomDeviceName(cleanName, nowIso);
  }

  const updatedMap = new Map<string, ConnectedDevice>();
  for (const dev of remote.devices) {
    updatedMap.set(dev.id, dev);
  }

  const existingTarget = updatedMap.get(targetDeviceId);
  if (existingTarget) {
    updatedMap.set(targetDeviceId, {
      ...existingTarget,
      name: cleanName,
      updatedAt: nowIso,
      lastActive: nowIso,
      registeredInSheet: true,
    });
  } else if (targetDeviceId === localDevice.id) {
    updatedMap.set(localDevice.id, {
      ...localDevice,
      name: cleanName,
      updatedAt: nowIso,
      lastActive: nowIso,
      registeredInSheet: true,
    });
  }

  const updatedList = Array.from(updatedMap.values());
  const deviceRows: string[][] = [
    SHEET_HEADERS[SHEET_TABS.DEVICES],
    ...updatedList.map((d) => [
      d.id,
      d.name,
      d.role,
      d.deviceType,
      d.userAgentSummary || '',
      d.updatedAt || nowIso,
      'false',
    ]),
  ];

  await fetchGoogleApi(`${SHEETS_API_BASE}/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchClear`, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      ranges: [`'${SHEET_TABS.DEVICES}'!A1:G`],
    }),
  });

  await fetchGoogleApi(`${SHEETS_API_BASE}/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      valueInputOption: 'RAW',
      data: [{ range: `'${SHEET_TABS.DEVICES}'!A1`, values: deviceRows }],
    }),
  });

  return markCurrentDevice(updatedList, localDevice.id);
}
