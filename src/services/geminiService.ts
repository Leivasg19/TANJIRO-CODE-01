/**
 * ============================================================================
 * GEMINI API FUNCTION CALLING SERVICE (geminiService.ts)
 * Tanjiro - Assistente de Rotina, Estudos & Finanças
 * ============================================================================
 * Implementação avançada de Function Calling conectada aos serviços do
 * Google Calendar, Google Tasks e Storage (Google Keep / Firestore).
 *
 * O modelo interpreta a linguagem natural do usuário (por voz ou texto)
 * e dispara as chamadas de função correspondentes de forma transparente:
 * - Agendar blocos de estudo e compromissos no Google Calendar
 * - Listar e verificar disponibilidade na agenda
 * - Criar e gerenciar tarefas pendentes no Google Tasks
 * - Marcar tarefas como concluídas
 * - Salvar anotações no Bloco de Notas Diário / Firestore
 * - Recomendar ações práticas acionáveis em 1 clique (suggested_actions)
 */

import { GoogleGenAI, Type, type Tool } from '@google/genai';
import {
  createCalendarEvent,
  listCalendarEvents,
  deleteCalendarEvent,
  checkScheduleConflict,
  type GoogleCalendarEvent,
} from './calendarService.js';
import {
  createGoogleTask,
  getTasks,
  updateTaskStatus,
  deleteGoogleTask,
  type GoogleTask,
} from './tasksService.js';
import {
  saveQuickNote,
  getQuickNotes,
  type QuickNote,
} from './storageService.js';

export interface ChatMessage {
  role: 'user' | 'assistant' | 'model';
  content: string;
}

export interface ExecutedToolResult {
  toolName: string;
  args: Record<string, any>;
  result: any;
  success: boolean;
  timestamp: string;
}

export interface TanjiroActionSuggestion {
  title: string;
  category: 'rotina' | 'estudos' | 'financas';
  priority: 'alta' | 'media' | 'baixa';
  estimatedMinutes?: number;
}

export interface TanjiroAgentResponse {
  reply: string;
  toolCallsExecuted: ExecutedToolResult[];
  suggestedActions: TanjiroActionSuggestion[];
  rawReply?: string;
}

/**
 * 1. DECLARAÇÃO DE TOOLS PARA FUNCTION CALLING NO @google/genai
 * Esquemas rigorosos com Type.OBJECT, Type.STRING, Type.BOOLEAN
 */
export const tanjiroToolDeclarations: Tool[] = [
  {
    functionDeclarations: [
      {
        name: 'criarEventoCalendario',
        description:
          'Cria um novo evento, compromisso ou bloco de estudo/rotina no Google Calendar do Leivas com data e hora.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description:
                'Título claro do evento (ex: "Estudo de Python: Pandas", "Devocional Matinal", "Revisão de Redes").',
            },
            startDateTime: {
              type: Type.STRING,
              description:
                'Data e hora de início no formato ISO 8601 (ex: "2026-11-10T19:00:00-03:00").',
            },
            endDateTime: {
              type: Type.STRING,
              description:
                'Data e hora de término no formato ISO 8601 (ex: "2026-11-10T20:30:00-03:00").',
            },
            description: {
              type: Type.STRING,
              description: 'Notas, tópicos a estudar ou detalhes do compromisso.',
            },
            location: {
              type: Type.STRING,
              description: 'Local do evento (ex: "Mesa de Estudos", "Academia", "Faculdade").',
            },
            category: {
              type: Type.STRING,
              description:
                'Categoria visual: "especializacao", "faculdade", "rotina", "devocional" ou "estudos".',
            },
          },
          required: ['summary', 'startDateTime', 'endDateTime'],
        },
      },
      {
        name: 'listarEventosCalendario',
        description:
          'Consulta os compromissos e blocos agendados no Google Calendar do Leivas para um determinado período.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            timeMin: {
              type: Type.STRING,
              description: 'Data/hora de início mínima para consulta em formato ISO 8601.',
            },
            timeMax: {
              type: Type.STRING,
              description: 'Data/hora de término máxima para consulta em formato ISO 8601.',
            },
            query: {
              type: Type.STRING,
              description: 'Termo de busca opcional para filtrar pelo título ou anotação.',
            },
          },
        },
      },
      {
        name: 'verificarDisponibilidade',
        description:
          'Verifica se há conflitos ou se um determinado intervalo de horário está livre na agenda do Leivas.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            startDateTime: {
              type: Type.STRING,
              description: 'Data/hora de início em formato ISO 8601.',
            },
            endDateTime: {
              type: Type.STRING,
              description: 'Data/hora de término em formato ISO 8601.',
            },
          },
          required: ['startDateTime', 'endDateTime'],
        },
      },
      {
        name: 'cancelarEventoCalendario',
        description: 'Exclui ou cancela um evento do Google Calendar pelo ID.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            eventId: {
              type: Type.STRING,
              description: 'ID do evento a ser removido.',
            },
          },
          required: ['eventId'],
        },
      },
      {
        name: 'criarTarefaGoogle',
        description:
          'Cria uma nova tarefa pendente na lista do Google Tasks do Leivas.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            title: {
              type: Type.STRING,
              description:
                'Título objetivo da tarefa (ex: "Resolver 5 exercícios de Lógica", "Pagar fatura internet").',
            },
            notes: {
              type: Type.STRING,
              description: 'Detalhes complementares, passos ou notas da tarefa.',
            },
            dueDate: {
              type: Type.STRING,
              description: 'Data limite para conclusão no formato YYYY-MM-DD.',
            },
          },
          required: ['title'],
        },
      },
      {
        name: 'listarTarefasGoogle',
        description:
          'Consulta as tarefas cadastradas no Google Tasks do Leivas.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            showCompleted: {
              type: Type.BOOLEAN,
              description: 'Se true, inclui tarefas já finalizadas.',
            },
          },
        },
      },
      {
        name: 'concluirTarefaGoogle',
        description:
          'Marca uma tarefa do Google Tasks como concluída no sistema do Google.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            taskId: {
              type: Type.STRING,
              description: 'ID da tarefa no Google Tasks a ser marcada como concluída.',
            },
          },
          required: ['taskId'],
        },
      },
      {
        name: 'salvarNotaRapida',
        description:
          'Salva uma reflexão, anotação de devocional, resumo ou consideração diária no Bloco de Notas / Firestore.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            title: {
              type: Type.STRING,
              description: 'Título da anotação.',
            },
            content: {
              type: Type.STRING,
              description: 'Conteúdo textual completo da anotação.',
            },
            category: {
              type: Type.STRING,
              description: 'Categoria da nota: "devocional", "estudos", "rotina" ou "insight_renda".',
            },
            tags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Lista de tags ou palavras-chave relacionadas à anotação.',
            },
          },
          required: ['title', 'content'],
        },
      },
      {
        name: 'consultarNotasRapidas',
        description:
          'Lê as considerações diárias e anotações do Leivas salvas no Bloco de Notas.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            category: {
              type: Type.STRING,
              description: 'Filtrar por categoria específica (ex: "devocional", "estudos").',
            },
          },
        },
      },
    ],
  },
];

/**
 * 2. EXECUTOR DINÂMICO DE FUNCTION CALLS
 * Despacha cada chamada gerada pelo Gemini para o serviço modular correspondente
 */
export async function executeToolCall(toolName: string, args: Record<string, any>): Promise<any> {
  const timestamp = new Date().toISOString();

  switch (toolName) {
    case 'criarEventoCalendario': {
      const event: GoogleCalendarEvent = await createCalendarEvent({
        summary: args.summary,
        description: args.description || '',
        startDateTime: args.startDateTime,
        endDateTime: args.endDateTime,
        location: args.location || '',
        category: args.category || 'especializacao',
        metadata: {
          origin: 'Tanjiro_Gemini_FunctionCalling',
          scheduledAt: timestamp,
        },
      });

      return {
        status: 'success',
        message: `Evento "${args.summary}" agendado com sucesso no Google Calendar.`,
        eventId: event.id,
        htmlLink: event.htmlLink,
        start: event.start,
        end: event.end,
      };
    }

    case 'listarEventosCalendario': {
      const events = await listCalendarEvents({
        timeMin: args.timeMin,
        timeMax: args.timeMax,
        q: args.query,
        maxResults: 25,
      });

      return {
        status: 'success',
        total: events.length,
        events: events.map((e) => ({
          id: e.id,
          summary: e.summary,
          start: e.start.dateTime || e.start.date,
          end: e.end.dateTime || e.end.date,
          location: e.location,
        })),
      };
    }

    case 'verificarDisponibilidade': {
      const check = await checkScheduleConflict(args.startDateTime, args.endDateTime);
      return {
        status: 'success',
        isAvailable: !check.hasConflict,
        conflictsCount: check.conflictingEvents.length,
        conflictingEvents: check.conflictingEvents.map((c) => ({
          id: c.id,
          summary: c.summary,
          start: c.start.dateTime || c.start.date,
          end: c.end.dateTime || c.end.date,
        })),
      };
    }

    case 'cancelarEventoCalendario': {
      await deleteCalendarEvent(args.eventId);
      return {
        status: 'success',
        message: `Evento com ID ${args.eventId} foi removido do Google Calendar.`,
        eventId: args.eventId,
      };
    }

    case 'criarTarefaGoogle': {
      const task: GoogleTask = await createGoogleTask({
        title: args.title,
        notes: args.notes || '',
        due: args.dueDate,
      });

      return {
        status: 'success',
        message: `Tarefa "${args.title}" adicionada com sucesso ao Google Tasks.`,
        taskId: task.id,
        due: task.due,
      };
    }

    case 'listarTarefasGoogle': {
      const tasks = await getTasks('@default', {
        showCompleted: args.showCompleted ?? false,
      });

      return {
        status: 'success',
        total: tasks.length,
        tasks: tasks.map((t) => ({
          id: t.id,
          title: t.title,
          status: t.status,
          due: t.due,
          notes: t.notes,
        })),
      };
    }

    case 'concluirTarefaGoogle': {
      const updated = await updateTaskStatus(args.taskId, true);
      return {
        status: 'success',
        message: `Tarefa "${updated.title || args.taskId}" concluída com sucesso no Google Tasks.`,
        taskId: updated.id,
      };
    }

    case 'salvarNotaRapida': {
      const todayDate = new Date().toISOString().split('T')[0];
      const note: QuickNote = await saveQuickNote({
        title: args.title,
        content: args.content,
        date: todayDate,
        category: args.category || 'geral',
        tags: args.tags || [],
      });

      return {
        status: 'success',
        message: `Anotação "${note.title}" salva com sucesso no Bloco de Notas / Nuvem.`,
        noteId: note.id,
        date: note.date,
      };
    }

    case 'consultarNotasRapidas': {
      const notes = getQuickNotes(args.category);
      return {
        status: 'success',
        total: notes.length,
        notes: notes.slice(0, 10).map((n) => ({
          id: n.id,
          title: n.title,
          content: n.content,
          date: n.date,
          category: n.category,
        })),
      };
    }

    default:
      throw new Error(`Ferramenta solicitada desconhecida: "${toolName}".`);
  }
}

/**
 * 3. DIRETRIZES DE SISTEMA DO AGENTE TANJIRO
 */
const AGENT_SYSTEM_INSTRUCTION = `Você é o Tanjiro, mentor e assistente pessoal de IA do Leivas.
Seu papel é ser o braço direito do Leivas em sua rotina diária, estudos acadêmicos da faculdade, especialização em Dados/IA, devocional matinal de 40 minutos e planejamento financeiro.

Trate-o sempre como Leivas com respeito, firmeza, energia motivadora e disciplina.

Conectores e Ferramentas Nativas:
Você possui Function Calling integrado com:
- Google Calendar: criarEventoCalendario, listarEventosCalendario, verificarDisponibilidade, cancelarEventoCalendario.
- Google Tasks: criarTarefaGoogle, listarTarefasGoogle, concluirTarefaGoogle.
- Bloco de Notas / Firestore: salvarNotaRapida, consultarNotasRapidas.

Regras de Operação:
1. Dispare as funções imediatamente quando a intenção do Leivas envolver agendar estudos, criar tarefas ou salvar notas.
2. Não peça confirmação desnecessária se os dados principais (título e horário/data) foram fornecidos.
3. Responda em Português do Brasil com ótima diagramação: use títulos em negrito, tópicos bem estruturados e marcadores objetivos.
4. Quando relevante, inclua no final o bloco JSON de ações sugeridas no formato exato:
\`\`\`suggested_actions
[
  {
    "title": "Título conciso da tarefa",
    "category": "rotina" | "estudos" | "financas",
    "priority": "alta" | "media" | "baixa",
    "estimatedMinutes": 30
  }
]
\`\`\``;

/**
 * 4. EXECUÇÃO MULTI-TURN DO AGENTE TANJIRO COM FUNCTION CALLING AUTOMATIZADO
 */
export async function executeTanjiroAgentWithTools(options: {
  userPrompt: string;
  chatHistory?: ChatMessage[];
  context?: any;
  apiKey?: string;
}): Promise<TanjiroAgentResponse> {
  const { userPrompt, chatHistory = [], context, apiKey } = options;
  const toolCallsExecuted: ExecutedToolResult[] = [];

  const activeKey = apiKey || (typeof process !== 'undefined' ? process.env?.GEMINI_API_KEY : undefined);

  // Se a chave não estiver acessível no cliente, usa o proxy `/api/chat`
  if (!activeKey) {
    return await executeViaBackendProxy(userPrompt, chatHistory, context);
  }

  const ai = new GoogleGenAI({
    apiKey: activeKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const contents: any[] = [];

  // Contexto rico da rotina do Leivas
  if (context) {
    contents.push({
      role: 'user',
      parts: [
        {
          text: `[DADOS DE CONTEXTO DO LEIVAS]
Referência de data/hora atual: ${new Date().toISOString()}
Compromissos Cadastrados: ${JSON.stringify(context.commitments || [])}
Tarefas Hoje: ${JSON.stringify(context.tasks || [])}
Matérias & Especializações: ${JSON.stringify(context.subjects || [])}
Finanças: Saldo R$ ${context.currentBalance || 1270}, Renda Fixa R$ ${context.monthlyIncome || 1600}`,
        },
      ],
    });
    contents.push({
      role: 'model',
      parts: [
        {
          text: 'Contexto assimilado perfeitamente, Leivas! Pronto para coordenar sua rotina, agenda e estudos.',
        },
      ],
    });
  }

  // Histórico anterior
  for (const msg of chatHistory) {
    contents.push({
      role: msg.role === 'assistant' || msg.role === 'model' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    });
  }

  // Entrada atual
  contents.push({
    role: 'user',
    parts: [{ text: userPrompt }],
  });

  // 1ª Chamada: Interpretação de Intenção e Disparo de Tools
  const response = await ai.models.generateContent({
    model: 'gemini-3.8-flash',
    contents,
    config: {
      systemInstruction: AGENT_SYSTEM_INSTRUCTION,
      tools: tanjiroToolDeclarations,
      temperature: 0.7,
    },
  });

  const functionCalls = response.functionCalls;

  // Se o modelo invocou tools, executa e devolve os resultados para síntese
  if (functionCalls && functionCalls.length > 0) {
    contents.push(
      response.candidates?.[0]?.content || {
        role: 'model',
        parts: functionCalls.map((fc) => ({ functionCall: fc })),
      }
    );

    const functionResponseParts: any[] = [];

    for (const fc of functionCalls) {
      const toolName = fc.name || 'unknown';
      const toolArgs = fc.args || {};

      try {
        const result = await executeToolCall(toolName, toolArgs);
        toolCallsExecuted.push({
          toolName,
          args: toolArgs,
          result,
          success: true,
          timestamp: new Date().toISOString(),
        });

        functionResponseParts.push({
          functionResponse: {
            name: toolName,
            response: result,
          },
        });
      } catch (err: any) {
        const errorResult = { error: err?.message || String(err) };
        toolCallsExecuted.push({
          toolName,
          args: toolArgs,
          result: errorResult,
          success: false,
          timestamp: new Date().toISOString(),
        });

        functionResponseParts.push({
          functionResponse: {
            name: toolName,
            response: errorResult,
          },
        });
      }
    }

    contents.push({
      role: 'user',
      parts: functionResponseParts,
    });

    // 2ª Chamada: Síntese amigável e estruturada com base nos resultados das funções
    const followUpResponse = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents,
      config: {
        systemInstruction: AGENT_SYSTEM_INSTRUCTION,
        temperature: 0.7,
      },
    });

    return parseAgentReply(followUpResponse.text || '', toolCallsExecuted);
  }

  return parseAgentReply(response.text || '', toolCallsExecuted);
}

/**
 * Fallback para o endpoint de backend `/api/chat`
 */
async function executeViaBackendProxy(
  userPrompt: string,
  chatHistory: ChatMessage[],
  context: any
): Promise<TanjiroAgentResponse> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [...chatHistory, { role: 'user', content: userPrompt }],
      context,
    }),
  });

  if (!res.ok) {
    const errorText = await res.text().catch(() => '');
    throw new Error(`Erro na API Tanjiro (${res.status}): ${errorText || res.statusText}`);
  }

  const data = await res.json();
  return {
    reply: data.reply || 'Operação processada.',
    toolCallsExecuted: [],
    suggestedActions: data.suggestedActions || [],
    rawReply: data.rawReply || data.reply,
  };
}

/**
 * Extrai bloco formatado de ações sugeridas
 */
function parseAgentReply(
  rawText: string,
  toolCallsExecuted: ExecutedToolResult[]
): TanjiroAgentResponse {
  let suggestedActions: TanjiroActionSuggestion[] = [];
  let cleanReply = rawText;

  const jsonMatch = rawText.match(/```suggested_actions\s*([\s\S]*?)\s*```/);
  if (jsonMatch && jsonMatch[1]) {
    try {
      suggestedActions = JSON.parse(jsonMatch[1]);
      cleanReply = rawText.replace(/```suggested_actions\s*[\s\S]*?\s*```/, '').trim();
    } catch (e) {
      console.warn('[GeminiService] Falha ao decodificar suggested_actions:', e);
    }
  }

  return {
    reply: cleanReply,
    toolCallsExecuted,
    suggestedActions,
    rawReply: rawText,
  };
}
