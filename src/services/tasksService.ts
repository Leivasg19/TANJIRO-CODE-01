/**
 * ============================================================================
 * GOOGLE TASKS API SERVICE (tasksService.ts)
 * Tanjiro - Assistente de Rotina, Estudos & Finanças
 * ============================================================================
 * Métodos modulares e reutilizáveis para interagir com a Google Tasks API v1:
 * - Leitura da lista de tarefas (geral ou filtrada por pendentes/concluídas).
 * - Criação de tarefas individuais ou em lote com data de vencimento RFC 3339.
 * - Atualização de status de conclusão (concluída vs needsAction).
 * - Criação automática da lista dedicada "Tanjiro - Rotina & Estudos".
 * - Sincronização bidirecional entre as tarefas do app local e a conta Google.
 * - Métricas e estatísticas rápidas de tarefas concluídas vs pendentes.
 */

export interface GoogleTaskList {
  id: string;
  title: string;
  updated?: string;
  selfLink?: string;
}

export interface GoogleTask {
  id?: string;
  title: string;
  notes?: string;
  status: 'needsAction' | 'completed';
  due?: string; // RFC 3339 UTC midnight (ex: '2026-11-10T00:00:00.000Z')
  completed?: string; // RFC 3339 timestamp
  deleted?: boolean;
  hidden?: boolean;
  updated?: string;
  position?: string;
}

export interface CreateTaskParams {
  title: string;
  notes?: string;
  due?: string; // Data YYYY-MM-DD ou ISO
  taskListId?: string;
}

export interface AppTaskToSync {
  id: string;
  title: string;
  category?: string;
  priority?: string;
  completed: boolean;
  date?: string;
  notes?: string;
  googleTaskId?: string;
}

export interface TaskStats {
  total: number;
  completed: number;
  pending: number;
  completionRatePercent: number;
}

const TASKS_API_BASE = 'https://tasks.googleapis.com/tasks/v1';
export const TANJIRO_DEFAULT_LIST_TITLE = 'Tanjiro - Rotina & Estudos';

// Cache em memória do token de acesso e callback dinâmico
let cachedTasksAccessToken: string | null = null;
let tasksTokenProviderCallback: (() => Promise<string | null>) | null = null;

/**
 * Define o token de autenticação manualmente
 */
export function setTasksAuthToken(token: string | null): void {
  cachedTasksAccessToken = token;
}

/**
 * Define o provedor dinâmico de token
 */
export function setTasksTokenProvider(provider: () => Promise<string | null>): void {
  tasksTokenProviderCallback = provider;
}

/**
 * Recupera o token de acesso ativo
 */
export async function getTasksAccessToken(): Promise<string | null> {
  if (cachedTasksAccessToken) return cachedTasksAccessToken;

  if (tasksTokenProviderCallback) {
    try {
      const token = await tasksTokenProviderCallback();
      if (token) {
        cachedTasksAccessToken = token;
        return token;
      }
    } catch (err) {
      console.warn('[TasksService] Erro ao obter token via callback:', err);
    }
  }

  return null;
}

/**
 * Requisição autenticada à Google Tasks API com tratamento de erros HTTP
 */
async function fetchTasksApi(endpoint: string, options: RequestInit = {}): Promise<any> {
  const token = await getTasksAccessToken();
  if (!token) {
    throw new Error(
      'Autenticação necessária: Token de acesso do Google Tasks ausente. Conecte sua Conta Google no topo da tela.'
    );
  }

  const headers = new Headers(options.headers || {});
  headers.set('Authorization', `Bearer ${token}`);
  headers.set('Content-Type', 'application/json');

  const url = endpoint.startsWith('http') ? endpoint : `${TASKS_API_BASE}${endpoint}`;

  let response: Response;
  try {
    response = await fetch(url, { ...options, headers });
  } catch (networkError: any) {
    throw new Error(`Falha de conexão com a API do Google Tasks: ${networkError?.message || networkError}`);
  }

  if (response.status === 401) {
    cachedTasksAccessToken = null;
    throw new Error('Sessão expirada no Google Tasks (HTTP 401). Reconecte sua Conta Google.');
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
        `Google Tasks API desativada no projeto Google Cloud (HTTP 403). Ative "Google Tasks API" no console ou abra o Diagnóstico Google no topo. (${googleMsg})`
      );
    }
    throw new Error(
      'Permissão negada no Google Tasks (HTTP 403): clique em "Conectar Google" e autorize a permissão de Tarefas.'
    );
  }

  if (response.status === 404) {
    throw new Error('Lista de tarefas ou item não encontrado no Google Tasks (HTTP 404).');
  }

  if (response.status === 204) {
    return true; // Sucesso sem conteúdo (DELETE)
  }

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '');
    throw new Error(`Erro na API do Google Tasks (${response.status}): ${errorBody || response.statusText}`);
  }

  return await response.json();
}

/**
 * 1. LISTAR TODAS AS LISTAS DE TAREFAS DO USUÁRIO
 */
export async function listTaskLists(): Promise<GoogleTaskList[]> {
  const data = await fetchTasksApi('/users/@me/lists');
  return (data.items || []).map((item: any) => ({
    id: item.id,
    title: item.title || '(Lista sem título)',
    updated: item.updated,
    selfLink: item.selfLink,
  }));
}

/**
 * 2. OBTER OU CRIAR A LISTA DEDICADA "Tanjiro - Rotina & Estudos"
 * Mantém as tarefas de foco do Leivas organizadas separadamente na sua Conta Google.
 */
export async function getOrCreateTanjiroTaskList(): Promise<GoogleTaskList> {
  const lists = await listTaskLists();
  const existing = lists.find(
    (l) => l.title.toLowerCase().includes('tanjiro') || l.title === TANJIRO_DEFAULT_LIST_TITLE
  );

  if (existing) {
    return existing;
  }

  // Cria a nova lista se não encontrada
  const newList = await fetchTasksApi('/users/@me/lists', {
    method: 'POST',
    body: JSON.stringify({
      title: TANJIRO_DEFAULT_LIST_TITLE,
    }),
  });

  return {
    id: newList.id,
    title: newList.title,
    updated: newList.updated,
  };
}

/**
 * 3. LER TAREFAS DE UMA LISTA ESPECÍFICA (OU LISTA PADRÃO)
 */
export async function getTasks(
  taskListId: string = '@default',
  options: {
    showCompleted?: boolean;
    showHidden?: boolean;
    dueMin?: string;
    dueMax?: string;
    maxResults?: number;
  } = {}
): Promise<GoogleTask[]> {
  const params = new URLSearchParams();
  if (options.showCompleted !== undefined) params.append('showCompleted', String(options.showCompleted));
  if (options.showHidden !== undefined) params.append('showHidden', String(options.showHidden));
  if (options.maxResults) params.append('maxResults', String(options.maxResults));
  if (options.dueMin) params.append('dueMin', new Date(options.dueMin).toISOString());
  if (options.dueMax) params.append('dueMax', new Date(options.dueMax).toISOString());

  const queryString = params.toString() ? `?${params.toString()}` : '';
  const data = await fetchTasksApi(`/lists/${encodeURIComponent(taskListId)}/tasks${queryString}`);

  return (data.items || []).map((item: any) => ({
    id: item.id,
    title: item.title || '(Sem título)',
    notes: item.notes,
    status: item.status as 'needsAction' | 'completed',
    due: item.due,
    completed: item.completed,
    deleted: item.deleted,
    updated: item.updated,
    position: item.position,
  }));
}

/**
 * 4. CRIAR NOVA TAREFA NO GOOGLE TASKS
 */
export async function createGoogleTask(params: CreateTaskParams): Promise<GoogleTask> {
  const { title, notes = '', due, taskListId = '@default' } = params;

  if (!title || !title.trim()) {
    throw new Error('O título da tarefa é obrigatório.');
  }

  const payload: any = {
    title: title.trim(),
    status: 'needsAction',
  };

  if (notes) payload.notes = notes;

  if (due) {
    // A API Google Tasks exige formato RFC 3339 com hora zerada em UTC
    const dueDate = new Date(due);
    dueDate.setUTCHours(0, 0, 0, 0);
    payload.due = dueDate.toISOString();
  }

  const result = await fetchTasksApi(`/lists/${encodeURIComponent(taskListId)}/tasks`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return {
    id: result.id,
    title: result.title,
    notes: result.notes,
    status: result.status,
    due: result.due,
    updated: result.updated,
  };
}

/**
 * 5. ATUALIZAR STATUS DE CONCLUSÃO (CONCLUÍDA / PENDENTE)
 */
export async function updateTaskStatus(
  taskId: string,
  completed: boolean,
  taskListId: string = '@default'
): Promise<GoogleTask> {
  if (!taskId) throw new Error('O ID da tarefa é obrigatório para atualização.');

  const payload: any = {
    status: completed ? 'completed' : 'needsAction',
    completed: completed ? new Date().toISOString() : null,
  };

  const result = await fetchTasksApi(
    `/lists/${encodeURIComponent(taskListId)}/tasks/${encodeURIComponent(taskId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );

  return {
    id: result.id,
    title: result.title,
    status: result.status,
    completed: result.completed,
  };
}

/**
 * 6. ATUALIZAR CONTEÚDO DE UMA TAREFA (TÍTULO, NOTAS, DATA)
 */
export async function updateGoogleTask(
  taskId: string,
  updates: Partial<CreateTaskParams>,
  taskListId: string = '@default'
): Promise<GoogleTask> {
  if (!taskId) throw new Error('O ID da tarefa é obrigatório para edição.');

  const payload: any = {};
  if (updates.title) payload.title = updates.title.trim();
  if (updates.notes !== undefined) payload.notes = updates.notes;
  if (updates.due) {
    const dueDate = new Date(updates.due);
    dueDate.setUTCHours(0, 0, 0, 0);
    payload.due = dueDate.toISOString();
  }

  const result = await fetchTasksApi(
    `/lists/${encodeURIComponent(taskListId)}/tasks/${encodeURIComponent(taskId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );

  return {
    id: result.id,
    title: result.title,
    notes: result.notes,
    status: result.status,
    due: result.due,
  };
}

/**
 * 7. EXCLUIR TAREFA
 */
export async function deleteGoogleTask(taskId: string, taskListId: string = '@default'): Promise<boolean> {
  if (!taskId) throw new Error('ID da tarefa é obrigatório para exclusão.');
  await fetchTasksApi(`/lists/${encodeURIComponent(taskListId)}/tasks/${encodeURIComponent(taskId)}`, {
    method: 'DELETE',
  });
  return true;
}

/**
 * 8. SINCRONIZAR TAREFAS DO APP COM O GOOGLE TASKS
 * Cria tarefas não existentes e atualiza o status das tarefas já vinculadas.
 */
export async function syncTasksWithGoogle(
  localTasks: AppTaskToSync[],
  taskListId?: string
): Promise<{
  synced: Array<{ localId: string; googleTaskId: string; title: string }>;
  errors: Array<{ localTaskId: string; title: string; error: string }>;
}> {
  let targetListId = taskListId;
  if (!targetListId) {
    try {
      const tanjiroList = await getOrCreateTanjiroTaskList();
      targetListId = tanjiroList.id;
    } catch {
      targetListId = '@default';
    }
  }

  const synced: Array<{ localId: string; googleTaskId: string; title: string }> = [];
  const errors: Array<{ localTaskId: string; title: string; error: string }> = [];

  for (const task of localTasks) {
    try {
      if (task.googleTaskId) {
        // Tarefa já sincronizada: atualiza status de conclusão
        await updateTaskStatus(task.googleTaskId, task.completed, targetListId);
        synced.push({
          localId: task.id,
          googleTaskId: task.googleTaskId,
          title: task.title,
        });
      } else {
        // Nova tarefa a ser criada no Google Tasks
        const notesFormatted = [
          task.category ? `Categoria: [${task.category.toUpperCase()}]` : '',
          task.priority ? `Prioridade: ${task.priority}` : '',
          task.notes ? `Notas: ${task.notes}` : '',
          'Sincronizado automaticamente via Tanjiro Assistente',
        ]
          .filter(Boolean)
          .join('\n');

        const created = await createGoogleTask({
          title: task.title,
          notes: notesFormatted,
          due: task.date,
          taskListId: targetListId,
        });

        if (task.completed && created.id) {
          await updateTaskStatus(created.id, true, targetListId);
        }

        if (created.id) {
          synced.push({
            localId: task.id,
            googleTaskId: created.id,
            title: task.title,
          });
        }
      }
    } catch (err: any) {
      errors.push({
        localTaskId: task.id,
        title: task.title,
        error: err?.message || String(err),
      });
    }
  }

  return { synced, errors };
}

/**
 * 9. OBTER ESTATÍSTICAS RÁPIDAS DE TAREFAS
 */
export async function getTaskStats(taskListId: string = '@default'): Promise<TaskStats> {
  try {
    const tasks = await getTasks(taskListId, { showCompleted: true });
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === 'completed').length;
    const pending = total - completed;
    const completionRatePercent = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { total, completed, pending, completionRatePercent };
  } catch (err) {
    console.warn('[TasksService] Erro ao calcular estatísticas:', err);
    return { total: 0, completed: 0, pending: 0, completionRatePercent: 0 };
  }
}
