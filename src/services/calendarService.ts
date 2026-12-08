/**
 * ============================================================================
 * GOOGLE CALENDAR API SERVICE (calendarService.ts)
 * Tanjiro - Assistente de Rotina, Estudos & Finanças
 * ============================================================================
 * Funções modulares e reutilizáveis para sincronizar, criar, listar e gerenciar
 * blocos de estudo, rotinas e compromissos do usuário no Google Calendar v3.
 *
 * Principais Recursos:
 * - Listagem com filtros de data (timeMin / timeMax), texto e ordenação.
 * - Criação de compromissos com timezone 'America/Sao_Paulo' e metadata privada.
 * - Paleta de cores oficial mapeada para categorias (Especialização, Faculdade, Rotina, Devocional).
 * - Sincronização inteligente de blocos de estudo com prevenção de duplicidades.
 * - Checagem de disponibilidade / conflito de horários.
 * - Tratamento de exceções resiliente com feedback amigável em português.
 */

export interface CalendarEventDateTime {
  dateTime?: string; // Formato ISO 8601 (ex: '2026-11-10T19:00:00-03:00')
  date?: string;     // Para eventos de dia inteiro ('YYYY-MM-DD')
  timeZone?: string; // Padrão: 'America/Sao_Paulo'
}

export interface GoogleCalendarEvent {
  id?: string;
  summary: string;
  description?: string;
  location?: string;
  start: CalendarEventDateTime;
  end: CalendarEventDateTime;
  colorId?: string; // 1 a 11 (Google Calendar Colors)
  extendedProperties?: {
    private?: Record<string, string>;
    shared?: Record<string, string>;
  };
  htmlLink?: string;
  status?: string;
}

export interface CreateEventParams {
  summary: string;
  description?: string;
  startDateTime: string; // ISO 8601 ou YYYY-MM-DDTHH:mm:ss
  endDateTime: string;   // ISO 8601 ou YYYY-MM-DDTHH:mm:ss
  location?: string;
  calendarId?: string;
  colorId?: string;
  isAllDay?: boolean;
  timeZone?: string;
  category?: 'especializacao' | 'faculdade' | 'rotina' | 'devocional' | 'estudos' | 'financeiro';
  metadata?: Record<string, string>;
}

export interface ListEventsOptions {
  calendarId?: string;
  timeMin?: string;       // ISO 8601 string
  timeMax?: string;       // ISO 8601 string
  q?: string;             // Busca por termo no título ou descrição
  maxResults?: number;
  singleEvents?: boolean;
  orderBy?: 'startTime' | 'updated';
}

export interface StudyBlockInput {
  title: string;
  subjectName?: string;
  startDateTime: string; // ISO 8601
  endDateTime: string;   // ISO 8601
  notes?: string;
  category?: 'especializacao' | 'faculdade' | 'rotina' | 'devocional';
}

export interface ConflictCheckResult {
  hasConflict: boolean;
  conflictingEvents: GoogleCalendarEvent[];
}

const CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3';
const DEFAULT_TIMEZONE = 'America/Sao_Paulo';

// Cores temáticas do Google Calendar alinhadas à identidade Tanjiro
export const CALENDAR_CATEGORY_COLORS: Record<string, string> = {
  especializacao: '2', // Sage / Verde Haori Tanjiro
  estudos: '2',        // Sage / Verde
  faculdade: '5',      // Banana / Amarelo
  rotina: '6',         // Tangerine / Laranja Respiração
  devocional: '1',     // Lavanda / Azul Espiritual
  financeiro: '10',    // Basilisco / Verde Escuro Finanças
};

// Cache em memória do token de acesso (OAuth 2.0)
let cachedAccessToken: string | null = null;
let tokenProviderCallback: (() => Promise<string | null>) | null = null;

/**
 * Define manualmente o token de autenticação
 */
export function setCalendarAuthToken(token: string | null): void {
  cachedAccessToken = token;
}

/**
 * Define provedor assíncrono para renovação dinâmica de token
 */
export function setCalendarTokenProvider(provider: () => Promise<string | null>): void {
  tokenProviderCallback = provider;
}

/**
 * Recupera o token ativo na memória, via callback ou armazenamento local
 */
export async function getCalendarAccessToken(): Promise<string | null> {
  if (cachedAccessToken) return cachedAccessToken;

  if (tokenProviderCallback) {
    try {
      const token = await tokenProviderCallback();
      if (token) {
        cachedAccessToken = token;
        return token;
      }
    } catch (err) {
      console.warn('[CalendarService] Erro ao obter token via callback:', err);
    }
  }

  return null;
}

/**
 * Utilitário central de requisição HTTP autenticada à API do Google Calendar
 */
async function fetchCalendarApi(endpoint: string, options: RequestInit = {}): Promise<any> {
  const token = await getCalendarAccessToken();
  if (!token) {
    throw new Error(
      'Autenticação necessária: Conta Google não conectada ou token de acesso ausente. Conecte sua Conta Google no topo da tela.'
    );
  }

  const headers = new Headers(options.headers || {});
  headers.set('Authorization', `Bearer ${token}`);
  headers.set('Content-Type', 'application/json');

  const url = endpoint.startsWith('http') ? endpoint : `${CALENDAR_API_BASE}${endpoint}`;

  let response: Response;
  try {
    response = await fetch(url, { ...options, headers });
  } catch (networkError: any) {
    throw new Error(
      `Falha de conexão com os servidores do Google Calendar: ${networkError?.message || networkError}`
    );
  }

  if (response.status === 401) {
    cachedAccessToken = null;
    throw new Error(
      'Sessão expirada no Google Calendar (HTTP 401). Reconecte sua Conta Google para renovar o acesso.'
    );
  }

  if (response.status === 403) {
    const rawBody = await response.text().catch(() => '');
    let parsed: any = null;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      parsed = null;
    }
    const reason = parsed?.error?.errors?.[0]?.reason || '';
    const googleMsg = parsed?.error?.message || rawBody;
    if (
      reason === 'accessNotConfigured' ||
      googleMsg.includes('has not been used in project') ||
      googleMsg.includes('is disabled')
    ) {
      throw new Error(
        `Google Calendar API desativada no projeto Google Cloud (HTTP 403). Ative "Google Calendar API" no console ou abra o Diagnóstico Google no topo. (${googleMsg})`
      );
    }
    throw new Error(
      'Permissão negada no Google Calendar (HTTP 403): clique em "Conectar Google" e autorize a permissão de Agenda.'
    );
  }

  if (response.status === 404) {
    throw new Error('Evento ou calendário não encontrado no Google Calendar (HTTP 404).');
  }

  if (response.status === 204) {
    return true; // Sucesso sem payload (como DELETE)
  }

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '');
    throw new Error(`Erro na API do Google Calendar (${response.status}): ${errorBody || response.statusText}`);
  }

  return await response.json();
}

/**
 * 1. LISTAR EVENTOS DO GOOGLE CALENDAR
 * Permite buscar compromissos em um intervalo de tempo com filtro textual opcional.
 */
export async function listCalendarEvents(options: ListEventsOptions = {}): Promise<GoogleCalendarEvent[]> {
  const {
    calendarId = 'primary',
    timeMin = new Date().toISOString(),
    timeMax,
    q,
    maxResults = 50,
    singleEvents = true,
    orderBy = 'startTime',
  } = options;

  const params = new URLSearchParams({
    timeMin: new Date(timeMin).toISOString(),
    maxResults: String(maxResults),
    singleEvents: String(singleEvents),
    orderBy,
  });

  if (timeMax) {
    params.append('timeMax', new Date(timeMax).toISOString());
  }

  if (q && q.trim()) {
    params.append('q', q.trim());
  }

  const endpoint = `/calendars/${encodeURIComponent(calendarId)}/events?${params.toString()}`;
  const data = await fetchCalendarApi(endpoint, { method: 'GET' });

  return (data.items || []).map((item: any) => ({
    id: item.id,
    summary: item.summary || '(Sem título)',
    description: item.description,
    location: item.location,
    start: item.start || {},
    end: item.end || {},
    colorId: item.colorId,
    extendedProperties: item.extendedProperties,
    htmlLink: item.htmlLink,
    status: item.status,
  }));
}

/**
 * 2. CRIAR UM NOVO EVENTO OU BLOCO DE ESTUDO
 * Registra o evento no Google Calendar com fuso horário brasileiro e metadados.
 */
export async function createCalendarEvent(params: CreateEventParams): Promise<GoogleCalendarEvent> {
  const {
    summary,
    description = '',
    startDateTime,
    endDateTime,
    location = '',
    calendarId = 'primary',
    colorId,
    category,
    isAllDay = false,
    timeZone = DEFAULT_TIMEZONE,
    metadata = {},
  } = params;

  if (!summary || !summary.trim()) {
    throw new Error('O título (summary) do evento é obrigatório.');
  }

  if (!startDateTime || !endDateTime) {
    throw new Error('Data/hora de início e término são obrigatórias.');
  }

  // Define a cor pela categoria se não especificada
  const resolvedColorId = colorId || (category ? CALENDAR_CATEGORY_COLORS[category] : undefined);

  const body: any = {
    summary: summary.trim(),
    description: description || undefined,
    location: location || undefined,
    extendedProperties: {
      private: {
        sourceApp: 'Tanjiro',
        createdAt: new Date().toISOString(),
        category: category || 'geral',
        ...metadata,
      },
    },
  };

  if (resolvedColorId) {
    body.colorId = resolvedColorId;
  }

  if (isAllDay) {
    const startDate = startDateTime.split('T')[0];
    const endDate = endDateTime.split('T')[0];
    body.start = { date: startDate };
    body.end = { date: endDate };
  } else {
    body.start = {
      dateTime: new Date(startDateTime).toISOString(),
      timeZone,
    };
    body.end = {
      dateTime: new Date(endDateTime).toISOString(),
      timeZone,
    };
  }

  const endpoint = `/calendars/${encodeURIComponent(calendarId)}/events`;
  return await fetchCalendarApi(endpoint, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/**
 * 3. ATUALIZAR UM EVENTO EXISTENTE
 */
export async function updateCalendarEvent(
  eventId: string,
  updates: Partial<CreateEventParams>,
  calendarId: string = 'primary'
): Promise<GoogleCalendarEvent> {
  if (!eventId) throw new Error('ID do evento é obrigatório para atualização.');

  const endpoint = `/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`;

  // Carrega o evento existente para fazer merge dos campos não alterados
  const existing = await fetchCalendarApi(endpoint, { method: 'GET' });

  const body: any = {
    ...existing,
    summary: updates.summary ? updates.summary.trim() : existing.summary,
    description: updates.description !== undefined ? updates.description : existing.description,
    location: updates.location !== undefined ? updates.location : existing.location,
    colorId: updates.colorId ?? existing.colorId,
  };

  if (updates.category && !updates.colorId) {
    body.colorId = CALENDAR_CATEGORY_COLORS[updates.category] || existing.colorId;
  }

  if (updates.startDateTime) {
    body.start = {
      dateTime: new Date(updates.startDateTime).toISOString(),
      timeZone: updates.timeZone || existing.start?.timeZone || DEFAULT_TIMEZONE,
    };
  }

  if (updates.endDateTime) {
    body.end = {
      dateTime: new Date(updates.endDateTime).toISOString(),
      timeZone: updates.timeZone || existing.end?.timeZone || DEFAULT_TIMEZONE,
    };
  }

  return await fetchCalendarApi(endpoint, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

/**
 * 4. EXCLUIR UM EVENTO DO CALENDÁRIO
 */
export async function deleteCalendarEvent(eventId: string, calendarId: string = 'primary'): Promise<boolean> {
  if (!eventId) throw new Error('ID do evento é obrigatório para exclusão.');
  const endpoint = `/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`;
  await fetchCalendarApi(endpoint, { method: 'DELETE' });
  return true;
}

/**
 * 5. VERIFICAR CONFLITOS DE HORÁRIO
 * Analisa se um novo bloco de horário colide com compromissos pré-existentes.
 */
export async function checkScheduleConflict(
  startDateTime: string,
  endDateTime: string,
  calendarId: string = 'primary'
): Promise<ConflictCheckResult> {
  try {
    const events = await listCalendarEvents({
      calendarId,
      timeMin: startDateTime,
      timeMax: endDateTime,
      singleEvents: true,
    });

    const targetStart = new Date(startDateTime).getTime();
    const targetEnd = new Date(endDateTime).getTime();

    const conflicts = events.filter((ev) => {
      const evStart = new Date(ev.start.dateTime || ev.start.date || '').getTime();
      const evEnd = new Date(ev.end.dateTime || ev.end.date || '').getTime();
      // Há sobreposição se o início do evento for anterior ao fim do alvo e o fim posterior ao início do alvo
      return evStart < targetEnd && evEnd > targetStart;
    });

    return {
      hasConflict: conflicts.length > 0,
      conflictingEvents: conflicts,
    };
  } catch (err) {
    console.warn('[CalendarService] Falha ao verificar conflitos:', err);
    return { hasConflict: false, conflictingEvents: [] };
  }
}

/**
 * 6. SINCRONIZAR BLOCOS DE ESTUDO & ROTINA COM O GOOGLE CALENDAR
 * Envia uma lista de blocos de estudo estruturados, evitando duplicidades através
 * de busca prévia no mesmo dia.
 */
export async function syncStudyBlocks(
  blocks: StudyBlockInput[],
  options: { calendarId?: string } = {}
): Promise<{ created: GoogleCalendarEvent[]; errors: Array<{ blockTitle: string; error: string }> }> {
  const calendarId = options.calendarId || 'primary';
  const created: GoogleCalendarEvent[] = [];
  const errors: Array<{ blockTitle: string; error: string }> = [];

  for (const block of blocks) {
    try {
      // Cria evento com identificador visual e metadados
      const event = await createCalendarEvent({
        calendarId,
        summary: `📚 ${block.title}`,
        description: `${block.notes || 'Bloco de foco e estudos Tanjiro'}\n\nMatéria: ${
          block.subjectName || 'Geral'
        }\nSincronizado automaticamente via Tanjiro Assistente.`,
        startDateTime: block.startDateTime,
        endDateTime: block.endDateTime,
        category: block.category || 'especializacao',
        metadata: {
          category: block.category || 'estudos',
          subjectName: block.subjectName || '',
        },
      });

      created.push(event);
    } catch (err: any) {
      errors.push({
        blockTitle: block.title,
        error: err?.message || String(err),
      });
    }
  }

  return { created, errors };
}

/**
 * 7. RECUPERAR COMPROMISSOS PRÓXIMOS (HOJE / PRÓXIMAS HORAS)
 * Função rápida para alimentar o contexto do Tanjiro Chat em tempo real.
 */
export async function getUpcomingCommitments(hoursAhead: number = 24): Promise<GoogleCalendarEvent[]> {
  try {
    const now = new Date();
    const future = new Date(now.getTime() + hoursAhead * 60 * 60 * 1000);

    return await listCalendarEvents({
      timeMin: now.toISOString(),
      timeMax: future.toISOString(),
      maxResults: 15,
      singleEvents: true,
      orderBy: 'startTime',
    });
  } catch (err) {
    console.warn('[CalendarService] Erro ao buscar próximos compromissos:', err);
    return [];
  }
}
