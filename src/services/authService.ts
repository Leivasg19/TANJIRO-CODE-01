/**
 * ============================================================================
 * AUTHENTICATION SERVICE WITH GOOGLE WORKSPACE OAUTH (authService.ts)
 * Tanjiro - Assistente de Rotina, Estudos & Finanças
 * ============================================================================
 * Gerencia a autenticação com a Conta Google oficial utilizando o Firebase Auth.
 * Obtém os tokens de acesso para Google Calendar v3, Google Tasks v1,
 * Google Sheets v4 e Google Drive v3 (drive.file).
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  signOut,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { setCalendarAuthToken } from './calendarService.js';
import { setTasksAuthToken } from './tasksService.js';
import { setStorageAuthToken } from './storageService.js';

// Inicializa o app do Firebase de forma idempotente
export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);

// Configuração do Google Auth Provider com escopos do Google Workspace
export const SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/tasks',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive.file',
];

const provider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  provider.addScope(scope);
}
// Solicita seleção de conta e consentimento para garantir que todos os escopos (Sheets, Drive, Agenda, Tasks) venham no accessToken
provider.setCustomParameters({
  prompt: 'select_account consent',
  include_granted_scopes: 'true',
});

let isSigningIn = false;
let cachedAccessToken: string | null = null;
type AuthListener = (user: User | null, token: string | null) => void;
const authListeners = new Set<AuthListener>();

export interface GoogleApiDiagnosticItem {
  id: 'oauth' | 'drive' | 'sheets' | 'calendar' | 'tasks';
  label: string;
  ok: boolean;
  statusCode?: number;
  detail: string;
  enableApiUrl?: string;
}

/**
 * Traduz erros do Firebase Auth / Popup OAuth para mensagens claras em português
 */
export function formatGoogleAuthError(error: any): string {
  const code = String(error?.code || '');
  const rawMsg = String(error?.message || error || '');
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';

  if (code === 'auth/unauthorized-domain' || rawMsg.includes('unauthorized-domain')) {
    return `Domínio não autorizado no Firebase Auth (${hostname}). Adicione "${hostname}" em Firebase Console > Authentication > Settings > Authorized domains.`;
  }
  if (code === 'auth/popup-blocked' || rawMsg.includes('popup-blocked')) {
    return 'O navegador bloqueou a janela popup de login do Google. Permita popups para este site e tente novamente.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Login Google cancelado antes da conclusão. Tente novamente e conclua a autorização na janela do Google.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'O provedor Google não está ativado no Firebase Authentication deste projeto.';
  }
  if (rawMsg.includes('access_denied') || rawMsg.includes('403')) {
    return 'Acesso bloqueado pelo Google (OAuth em modo de teste). Adicione gleivas2016@gmail.com em "Usuários de teste" na Tela de Consentimento OAuth do Google Cloud.';
  }
  return rawMsg || 'Não foi possível conectar a Conta Google.';
}

/**
 * Inscreve ouvintes para mudanças no usuário e no accessToken em memória
 */
export function subscribeAuthState(listener: AuthListener): () => void {
  authListeners.add(listener);
  listener(auth.currentUser, cachedAccessToken);
  return () => {
    authListeners.delete(listener);
  };
}

/**
 * Atualiza o token em todos os serviços modulares do Tanjiro (estritamente em memória)
 */
function propagateToken(token: string | null, user: User | null = auth.currentUser) {
  cachedAccessToken = token;
  setCalendarAuthToken(token);
  setTasksAuthToken(token);
  setStorageAuthToken(token);
  authListeners.forEach((listener) => {
    try {
      listener(user, token);
    } catch (e) {
      console.warn('[AuthService] Erro em listener de auth:', e);
    }
  });
}

/**
 * Listener de estado de autenticação (chamar na montagem do app)
 */
export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        propagateToken(cachedAccessToken, user);
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        propagateToken(null, user);
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      propagateToken(null, null);
      if (onAuthFailure) onAuthFailure();
    }
  });
};

/**
 * Realiza o login com o Google com popup nativo seguro
 */
export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);

    if (!credential?.accessToken) {
      throw new Error('Falha ao obter o Access Token da Conta Google.');
    }

    const token = credential.accessToken;
    propagateToken(token, result.user);

    return { user: result.user, accessToken: token };
  } catch (error: any) {
    console.error('Erro de autenticação Google:', error);
    const friendly = new Error(formatGoogleAuthError(error));
    (friendly as any).code = error?.code;
    throw friendly;
  } finally {
    isSigningIn = false;
  }
};

/**
 * Garante um accessToken válido em memória (solicita login se estiver ausente após recarregar)
 */
export const ensureGoogleAccessToken = async (): Promise<string> => {
  if (cachedAccessToken) return cachedAccessToken;
  const res = await googleSignIn();
  if (!res?.accessToken) {
    throw new Error('Conta Google não conectada. Clique em "Conectar Google" para autorizar.');
  }
  return res.accessToken;
};

/**
 * Obtém o token de acesso em cache estritamente na memória
 */
export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

/**
 * Invalida o token em memória quando recebe HTTP 401 para solicitar novo login
 */
export const clearAccessToken = () => {
  propagateToken(null, auth.currentUser);
};

/**
 * Desconecta a conta Google
 */
export const logout = async () => {
  await signOut(auth);
  propagateToken(null, null);
};

export const getCurrentUser = (): User | null => {
  return auth.currentUser;
};

/**
 * Testa em modo somente leitura (GET) o token OAuth e cada API do Google Workspace
 */
export async function verifyGoogleIntegrationsStatus(
  explicitToken?: string | null
): Promise<GoogleApiDiagnosticItem[]> {
  const token = explicitToken || cachedAccessToken;
  const projectId = firebaseConfig.projectId || 'gen-lang-client-0724188855';

  if (!token) {
    return [
      {
        id: 'oauth',
        label: 'Conta Google & Token OAuth',
        ok: false,
        detail: 'Nenhum token ativo na sessão atual. Clique em "Conectar Google" para autorizar.',
      },
      {
        id: 'drive',
        label: 'Google Drive API (drive.file)',
        ok: false,
        detail: 'Aguardando conexão da Conta Google.',
        enableApiUrl: `https://console.cloud.google.com/apis/library/drive.googleapis.com?project=${projectId}`,
      },
      {
        id: 'sheets',
        label: 'Google Sheets API (Planilha)',
        ok: false,
        detail: 'Aguardando conexão da Conta Google.',
        enableApiUrl: `https://console.cloud.google.com/apis/library/sheets.googleapis.com?project=${projectId}`,
      },
      {
        id: 'calendar',
        label: 'Google Agenda API (Calendar)',
        ok: false,
        detail: 'Aguardando conexão da Conta Google.',
        enableApiUrl: `https://console.cloud.google.com/apis/library/calendar-json.googleapis.com?project=${projectId}`,
      },
      {
        id: 'tasks',
        label: 'Google Tasks API (Tarefas)',
        ok: false,
        detail: 'Aguardando conexão da Conta Google.',
        enableApiUrl: `https://console.cloud.google.com/apis/library/tasks.googleapis.com?project=${projectId}`,
      },
    ];
  }

  const results: GoogleApiDiagnosticItem[] = [];
  let grantedScopes: string[] = [];

  // 1. Verificar tokeninfo e escopos reais concedidos
  try {
    const infoRes = await fetch(
      `https://www.googleapis.com/oauth2/v3/tokeninfo?access_token=${encodeURIComponent(token)}`
    );
    const infoData = await infoRes.json().catch(() => ({}));
    if (infoRes.ok) {
      grantedScopes = String(infoData.scope || '')
        .split(/\s+/)
        .filter(Boolean);
      const missing = SCOPES.filter((s) => !grantedScopes.includes(s));
      results.push({
        id: 'oauth',
        label: 'Conta Google & Escopos OAuth',
        ok: missing.length === 0,
        statusCode: infoRes.status,
        detail:
          missing.length === 0
            ? `Token ativo (${infoData.email || 'conectado'}). Todos os 4 escopos autorizados.`
            : `Token ativo, porém faltam permissões: ${missing.map((m) => m.split('/').pop()).join(', ')}. Reconecte e marque todas as caixas de permissão.`,
      });
    } else {
      results.push({
        id: 'oauth',
        label: 'Conta Google & Escopos OAuth',
        ok: false,
        statusCode: infoRes.status,
        detail: `Token inválido ou expirado (${infoRes.status}). Clique em Reconectar Google.`,
      });
    }
  } catch (e: any) {
    results.push({
      id: 'oauth',
      label: 'Conta Google & Escopos OAuth',
      ok: false,
      detail: `Erro de rede ao validar token: ${e?.message || e}`,
    });
  }

  const checkEndpoint = async (
    id: GoogleApiDiagnosticItem['id'],
    label: string,
    url: string,
    enableApiUrl: string,
    requiredScope: string
  ): Promise<GoogleApiDiagnosticItem> => {
    try {
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        return {
          id,
          label,
          ok: true,
          statusCode: res.status,
          detail: 'API ativa e respondendo normalmente.',
          enableApiUrl,
        };
      }
      const errJson = await res.json().catch(() => ({}));
      const reason = errJson?.error?.errors?.[0]?.reason || '';
      const msg = errJson?.error?.message || res.statusText;
      const scopeMissing = grantedScopes.length > 0 && !grantedScopes.includes(requiredScope);

      let detail = `HTTP ${res.status}: ${msg}`;
      if (res.status === 403 && (reason === 'accessNotConfigured' || msg.includes('has not been used in project') || msg.includes('is disabled'))) {
        detail = `API desativada no projeto ${projectId}. Clique em "Ativar no Google Cloud" e depois teste novamente.`;
      } else if (scopeMissing || reason === 'insufficientPermissions') {
        detail = `Permissão "${requiredScope.split('/').pop()}" não foi concedida no login. Reconecte e marque todas as permissões.`;
      }
      return {
        id,
        label,
        ok: false,
        statusCode: res.status,
        detail,
        enableApiUrl,
      };
    } catch (e: any) {
      return {
        id,
        label,
        ok: false,
        detail: `Falha de rede: ${e?.message || e}`,
        enableApiUrl,
      };
    }
  };

  const [driveDiag, calendarDiag, tasksDiag] = await Promise.all([
    checkEndpoint(
      'drive',
      'Google Drive API (drive.file)',
      'https://www.googleapis.com/drive/v3/files?pageSize=1&fields=files(id,name)',
      `https://console.cloud.google.com/apis/library/drive.googleapis.com?project=${projectId}`,
      'https://www.googleapis.com/auth/drive.file'
    ),
    checkEndpoint(
      'calendar',
      'Google Agenda API (Calendar)',
      'https://www.googleapis.com/calendar/v3/calendars/primary',
      `https://console.cloud.google.com/apis/library/calendar-json.googleapis.com?project=${projectId}`,
      'https://www.googleapis.com/auth/calendar.events'
    ),
    checkEndpoint(
      'tasks',
      'Google Tasks API (Tarefas)',
      'https://tasks.googleapis.com/tasks/v1/users/@me/lists?maxResults=1',
      `https://console.cloud.google.com/apis/library/tasks.googleapis.com?project=${projectId}`,
      'https://www.googleapis.com/auth/tasks'
    ),
  ]);

  // Para o Sheets API: testa leitura na planilha em cache ou busca leitura segura
  let sheetsDiag: GoogleApiDiagnosticItem;
  const cachedSheetId =
    typeof window !== 'undefined' ? localStorage.getItem('leivas_sync_spreadsheet_id') : null;
  if (cachedSheetId) {
    sheetsDiag = await checkEndpoint(
      'sheets',
      'Google Sheets API (Planilha)',
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(cachedSheetId)}?fields=spreadsheetId,properties.title`,
      `https://console.cloud.google.com/apis/library/sheets.googleapis.com?project=${projectId}`,
      'https://www.googleapis.com/auth/spreadsheets'
    );
  } else {
    // Faz um GET com ID sintético: 404 significa que a Sheets API está HABILITADA e autorizada; 403/401 indica API desabilitada ou sem escopo
    const sheetsRes = await fetch(
      'https://sheets.googleapis.com/v4/spreadsheets/tanjiro_health_probe_nonexistent?fields=spreadsheetId',
      { headers: { Authorization: `Bearer ${token}` } }
    ).catch((e) => ({ ok: false, status: 0, _err: e } as any));

    if (sheetsRes.status === 404 || sheetsRes.ok) {
      sheetsDiag = {
        id: 'sheets',
        label: 'Google Sheets API (Planilha)',
        ok: true,
        statusCode: sheetsRes.status,
        detail: 'Sheets API ativa e pronta (a planilha será criada no primeiro salvamento ou leitura).',
        enableApiUrl: `https://console.cloud.google.com/apis/library/sheets.googleapis.com?project=${projectId}`,
      };
    } else if (sheetsRes._err) {
      sheetsDiag = {
        id: 'sheets',
        label: 'Google Sheets API (Planilha)',
        ok: false,
        detail: `Falha de rede: ${sheetsRes._err?.message || sheetsRes._err}`,
        enableApiUrl: `https://console.cloud.google.com/apis/library/sheets.googleapis.com?project=${projectId}`,
      };
    } else {
      const errJson = await sheetsRes.json().catch(() => ({}));
      const reason = errJson?.error?.errors?.[0]?.reason || '';
      const msg = errJson?.error?.message || sheetsRes.statusText;
      let detail = `HTTP ${sheetsRes.status}: ${msg}`;
      if (sheetsRes.status === 403 && (reason === 'accessNotConfigured' || msg.includes('has not been used in project') || msg.includes('is disabled'))) {
        detail = `Google Sheets API desativada no projeto ${projectId}. Clique em "Ativar no Google Cloud".`;
      } else if (reason === 'insufficientPermissions') {
        detail = 'Permissão "spreadsheets" não foi concedida. Reconecte e marque todas as caixas de permissão.';
      }
      sheetsDiag = {
        id: 'sheets',
        label: 'Google Sheets API (Planilha)',
        ok: false,
        statusCode: sheetsRes.status,
        detail,
        enableApiUrl: `https://console.cloud.google.com/apis/library/sheets.googleapis.com?project=${projectId}`,
      };
    }
  }

  results.push(driveDiag, sheetsDiag, calendarDiag, tasksDiag);
  return results;
}

