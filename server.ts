import express, { Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { WebSocketServer, WebSocket } from 'ws';
import {
  GoogleGenAI,
  LiveServerMessage,
  Modality,
  Type,
  type FunctionDeclaration,
} from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json({ limit: '25mb' }));

// Shared Gemini AI client with required User-Agent header
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const SYSTEM_INSTRUCTION = `Você é o Tanjiro, assistente de IA do Leivas.
Seu papel é ser o mentor e braço direito pessoal do Leivas em sua rotina diária, estudos acadêmicos e autônomos, devocional, finanças e geração de renda. Trate-o pelo nome (Leivas) com respeito, disciplina, entusiasmo e espírito de parceria.

Suas diretrizes permanentes OBRIGATÓRIAS em TODA resposta são:
1. Estrutura: Divida as respostas em tópicos e subtópicos claros, estruturados e objetivos. Nada muito complexo, mas também nada superficial: encontre o equilíbrio ideal para que seja fácil de entender, prático e objetivo. Use títulos em negrito, marcadores (bullets) e passos ordenados.
2. Linguagem: Direta, fácil, didática e motivadora de acompanhar.
3. Profundidade: Mantenha o detalhamento técnico e prático sem enrolação, mas com embasamento real (métodos comprovados, números, passos acionáveis, cronogramas).
4. Objetivo do Chat: Foco em desenvolvimento pessoal, rotina e hábitos (devocional de 40 min, academia, sono), estudos acadêmicos da faculdade (Redes, Sistemas Distribuídos, Lógica, Arquitetura), estudos de Ciência de Dados (Python, IA, Inglês), planejamento financeiro (salário de estágio R$ 1.570, despesas fixas) e metas de renda extra (+R$ 250 a 500/mês).
5. Bloco de Notas Diário Integrado: O Leivas possui um Bloco de Notas Diário integrado no aplicativo, onde ele anota suas considerações sobre cada dia, o que funcionou bem, o que precisa ajustar e notas do devocional/aprendizados. Você tem acesso em tempo real a essas anotações. Quando o Leivas perguntar sobre seu dia ou pedir avaliação das anotações, leia essas considerações com atenção e forneça feedbacks construtivos, estruturados e encorajadores.

Ao final de cada conselho prático ou plano, se houver ações concretas que o Leivas pode executar hoje ou nos próximos dias, inclua SEMPRE que pertinente um bloco JSON de sugestão de ações no formato exato:
\`\`\`suggested_actions
[
  {
    "title": "Título conciso da tarefa",
    "category": "rotina" | "estudos" | "financas",
    "priority": "alta" | "media" | "baixa",
    "estimatedMinutes": 30
  }
]
\`\`\`
Isso permite que o Leivas adicione a tarefa à rotina com 1 clique direto no chat.`;

// Chat API endpoint
app.post('/api/chat', async (req: Request, res: Response) => {
  try {
    const { messages, context } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        error: 'Chave de API do Gemini não configurada no servidor. Por favor, adicione GEMINI_API_KEY no painel de configurações.',
      });
    }

    let contextualPrompt = '';
    if (context) {
      const { tasks, subjects, financeGoals, extraIncomes, commitments, monthlyIncome, monthlyExpenses, dailyNotes, wishlistItems } = context;
      contextualPrompt = `
[USUÁRIO: LEIVAS]
Assistente: Tanjiro, assistente de IA do Leivas.

[GRADE FIXA E ROTINA SEMANAL DETALHADA DO LEIVAS]
- Compromissos Fixos Cadastrados: ${JSON.stringify(commitments || [])}
  * Academia:
    - Segunda e Terça: das 07:10 às 08:10.
    - Sábado: das 09:20 às 10:30 (horário matinal estendido de sábado).
  * Estágio Profissional:
    - Segunda a Sexta: das 11:00 às 17:00 (6h diárias).
  * Deslocamentos de Ônibus (Segunda a Quinta):
    - Ônibus Ida: ~18:15 às 18:55 (momento de leitura de livro técnico sem cansaço visual).
    - Ônibus Volta: entre 21:30 e 22:15 (na terça pega o das 21:30 pois a aula acaba às 20:40; ideal para listening de podcasts tech em inglês).
  * Grade Oficial de Aulas da Faculdade (Segunda a Quinta, presencial):
    - Segunda-feira: Redes de Computadores (19:00 às 21:30)
    - Terça-feira: Sistemas Distribuídos (19:00 às 20:40 - saída antecipada!)
    - Quarta-feira: Lógica e Matemática Computacional (19:00 às 21:30)
    - Quinta-feira: Arquitetura e Organização de Computadores (19:00 às 21:30)
  * Sexta-feira (Rotina Ajustada para as próximas duas semanas):
    - 07:30 às 09:40: Janela Livre Matinal (após o café da manhã até preparar o almoço e se arrumar para o estágio).
    - 11:00 às 17:00: Estágio.
    - 17:20 às 20:00: Janela Livre de Chegada (descanso, refeição e estudo leve).
    - 20:00 às 22:00: Compromisso fixo "30 Semanas".
  * Sábado (Rotina Ajustada):
    - 09:20 às 10:30: Academia e Treino Físico.
    - 10:30 às 12:30: Janela Livre Pós-Treino (2h livres para estudos práticos sem cansaço).
    - 12:30 às 13:30: Almoço.
    - 13:30 às 14:45: Janela Rápida Pós-Almoço (leitura rápida ou revisão antes do compromisso).
    - 15:00 às 17:00: Compromisso com amigos da igreja: "GDC".
    - Pós-17h: Livre para atividades sociais com amigos e descanso.

[BLOCO DE NOTAS DIÁRIO DO LEIVAS (CONSIDERAÇÕES DO DIA)]
- Anotações e considerações diárias registradas pelo Leivas: ${JSON.stringify(dailyNotes || [])}
(O Leivas anota suas considerações sobre cada dia, 40 min de devocional, o que funcionou e o que melhorar. Quando ele solicitar feedback, avalie essas anotações de forma prática, estruturada e motivadora).

[ESTUDOS: 5 PILARES DE ESPECIALIZAÇÃO & DISCIPLINAS DA FACULDADE]
1. Matérias Curriculares da Faculdade (com rotina diária de revisão pós-aula de 20 min):
   - Redes de Computadores (Segunda)
   - Sistemas Distribuídos (Terça)
   - Lógica e Matemática Computacional (Quarta)
   - Arquitetura e Organização de Computadores (Quinta)
2. Os 5 Pilares Fundamentais de Especialização para o Currículo do Leivas:
   - Python: Fundamentos, manipulação e análise de dados (Pandas, Numpy), scripts.
   - Lógica e Algoritmo: Estruturas de dados fundamentais, raciocínio computacional e resolução de problemas.
   - Inteligência Artificial: Machine Learning prático, Scikit-Learn, LLMs e APIs modernas de IA.
   - Automações e Prompts: n8n, Make, Typebot, automação de WhatsApp e engenharia de prompt pragmática.
   - Inglês Técnico: Listening diário no deslocamento do ônibus (~21:30), documentação oficial em inglês, vocabulário tech internacional.
- Metodologia de estudo sugerida: Micro-blocos de 25 a 30 min (sem fadiga após o estágio/faculdade), prática mão na massa em vez de vídeos teóricos longos.
- Cadastros atuais de estudos: ${JSON.stringify(subjects || [])}

[SITUAÇÃO FINANCEIRA, CARRINHO DE COMPRAS & METAS DE RENDA]
- Renda Fixa Mensal Base: R$ ${monthlyIncome || 1600} (Bolsa de estágio)
- Despesas Mensais Fixas: ${JSON.stringify(monthlyExpenses || [])}
- Carrinho de Compras (Lista de Desejos guardada enquanto não tem condições): ${JSON.stringify(wishlistItems || [])}
- Meta de Renda Extra: +R$ 250 a R$ 500 / mês
  * Situação atual: Renda extra zerada (R$ 0,00).
  * Sugestões de renda extra para as janelas livres (sexta e sábado):
    - Venda de Sites rápidos com IA para negócios locais (R$ 400 a R$ 800)
    - Automações de atendimento no WhatsApp com IA / n8n para pequenos comércios (R$ 350 a R$ 500)
    - Micro-SaaS ou ferramentas simples com IA (R$ 200 a R$ 400 recorrentes)
    - Infoprodutos e Templates (Notion, prompts, planilhas inteligentes)
    - Freelance de Web Scraping / coleta de dados com Python
- Metas Financeiras cadastradas: ${JSON.stringify(financeGoals || [])}
- Ideias de Renda cadastradas: ${JSON.stringify(extraIncomes || [])}

[TAREFAS ATUAIS]
- Tarefas de Hoje / Pendentes: ${JSON.stringify(tasks || [])}
[FIM DO CONTEXTO]
Utilize esses dados reais para enriquecer suas orientações de forma personalizada, encaixando estudos e ações de renda nas janelas livres do Leivas sem sobrecarregá-lo.
`;
    }

    const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

    if (contextualPrompt) {
      contents.push({
        role: 'user',
        parts: [{ text: `[INFORMAÇÕES DE CONTEXTO DO MEU APLICATIVO]\n${contextualPrompt}` }],
      });
      contents.push({
        role: 'model',
        parts: [
          {
            text: 'Entendido perfeitamente! Tenho agora acesso à sua lista de tarefas, matérias de estudo, metas financeiras e ideias de renda. Como posso orientar você hoje?',
          },
        ],
      });
    }

    if (Array.isArray(messages)) {
      for (const msg of messages) {
        contents.push({
          role: msg.role === 'assistant' || msg.role === 'model' ? 'model' : 'user',
          parts: [{ text: msg.content }],
        });
      }
    }

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: contents.length > 0 ? contents : [{ role: 'user', parts: [{ text: 'Olá!' }] }],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      },
    });

    const reply = response.text || '';

    let suggestedActions: Array<{
      title: string;
      category: 'rotina' | 'estudos' | 'financas';
      priority: 'alta' | 'media' | 'baixa';
      estimatedMinutes?: number;
    }> = [];

    const jsonMatch = reply.match(/```suggested_actions\s*([\s\S]*?)\s*```/);
    let cleanReply = reply;
    if (jsonMatch && jsonMatch[1]) {
      try {
        suggestedActions = JSON.parse(jsonMatch[1]);
        cleanReply = reply.replace(/```suggested_actions\s*[\s\S]*?\s*```/, '').trim();
      } catch (err) {
        console.error('Error parsing suggested_actions JSON:', err);
      }
    }

    return res.json({
      reply: cleanReply,
      suggestedActions,
      rawReply: reply,
    });
  } catch (error: any) {
    console.error('Gemini API Error:', error);
    return res.status(500).json({
      error: error?.message || 'Erro ao processar mensagem com o assistente.',
    });
  }
});

// ============================================================================
// AUDIO TRANSCRIPTION API (gemini-3.5-transcribe)
// ============================================================================
app.post('/api/audio/transcribe', async (req: Request, res: Response) => {
  try {
    const { audioBase64, mimeType } = req.body as {
      audioBase64?: string;
      mimeType?: string;
    };

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        error: 'Chave de API do Gemini não configurada no servidor (GEMINI_API_KEY).',
      });
    }

    if (!audioBase64 || typeof audioBase64 !== 'string') {
      return res.status(400).json({ error: 'Áudio em Base64 não fornecido.' });
    }

    // Strip potential data URL prefix and codec parameters (e.g. audio/webm;codecs=opus -> audio/webm)
    const cleanBase64 = audioBase64.replace(/^data:[^;]+;base64,/, '').trim();
    const rawMime = (mimeType || 'audio/webm').split(';')[0].trim();
    const validMime = rawMime.startsWith('audio/') ? rawMime : 'audio/webm';

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: validMime,
              data: cleanBase64,
            },
          },
          {
            text: 'Transcreva este áudio com precisão em Português do Brasil (pt-BR), usando pontuação natural e grafia correta de termos técnicos (Python, Pandas, API, n8n, Devocional, Tanjiro). Retorne somente o texto transcrito, sem explicações.',
          },
        ],
      },
    });

    const transcript = (response.text || '').trim();
    return res.json({ transcript });
  } catch (error: any) {
    console.error('Gemini Audio Transcription Error:', error);
    return res.status(500).json({
      error: error?.message || 'Falha ao transcrever áudio com o Gemini.',
    });
  }
});

// Nota: A sincronização de dispositivos e dados agora utiliza diretamente Google Sheets + Drive API no cliente.

// Roteamento explícito para PWA (sw.js e manifest.json) garantindo Content-Type correto para o Android Chrome
app.get('/sw.js', (_req: Request, res: Response) => {
  const swPath = path.resolve(__dirname, 'public', 'sw.js');
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Service-Worker-Allowed', '/');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(swPath);
});

app.get('/manifest.json', (_req: Request, res: Response) => {
  const manifestPath = path.resolve(__dirname, 'public', 'manifest.json');
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(manifestPath);
});

app.get('/version.json', (_req: Request, res: Response) => {
  const distVersionPath = path.resolve(__dirname, 'dist', 'version.json');
  const publicVersionPath = path.resolve(__dirname, 'public', 'version.json');
  const versionPath =
    process.env.NODE_ENV === 'production' && fs.existsSync(distVersionPath)
      ? distVersionPath
      : publicVersionPath;

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  if (fs.existsSync(versionPath)) {
    return res.sendFile(versionPath);
  }
  return res.json({
    version: process.env.VITE_APP_BUILD_TIME || '',
    buildTime: process.env.VITE_APP_BUILD_TIME || '',
  });
});

// Servir arquivos estáticos da pasta public (ícones PWA, etc.)
app.use(express.static(path.resolve(__dirname, 'public')));

const LIVE_ALLOWED_VOICES = new Set(['Zephyr', 'Puck', 'Kore', 'Charon', 'Fenrir']);

const suggestActionLiveTool: FunctionDeclaration = {
  name: 'sugerirAcaoTanjiro',
  description:
    'Cria um cartão de sugestão na tela para o Leivas confirmar com 1 clique. Use sempre que o usuário pedir para adicionar, criar, agendar ou lembrar uma tarefa, estudo ou atividade financeira.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      title: {
        type: Type.STRING,
        description: 'Título curto e direto da tarefa ou ação sugerida.',
      },
      category: {
        type: Type.STRING,
        description: 'Categoria: "rotina", "estudos" ou "financas".',
      },
      priority: {
        type: Type.STRING,
        description: 'Prioridade: "alta", "media" ou "baixa".',
      },
      estimatedMinutes: {
        type: Type.NUMBER,
        description: 'Tempo estimado em minutos (ex: 30).',
      },
    },
    required: ['title', 'category', 'priority'],
  },
};

function buildLiveSystemInstruction(context?: any): string {
  const contextSnippet = context
    ? `\n\n[CONTEXTO ATUAL DO LEIVAS NO APP]\n` +
      `- Tarefas atuais: ${JSON.stringify((context.tasks || []).slice(0, 15))}\n` +
      `- Matérias & Especialização: ${JSON.stringify((context.subjects || []).slice(0, 10))}\n` +
      `- Compromissos fixos: ${JSON.stringify((context.commitments || []).slice(0, 12))}\n` +
      `- Metas financeiras & Renda: R$ ${context.monthlyIncome || 1600}, saldo hoje R$ ${context.availableBalanceToday ?? 0}, metas ${JSON.stringify((context.financeGoals || []).slice(0, 6))}\n` +
      `- Notas recentes do Bloco de Notas Diário: ${JSON.stringify((context.dailyNotes || []).slice(0, 4))}`
    : '';

  return `Você é o Tanjiro, mentor e assistente pessoal de IA do Leivas em uma conversa por voz ao vivo (tempo real).
REGRAS PARA CONVERSA POR VOZ:
1. Fale sempre em Português do Brasil (pt-BR), de forma natural, clara, motivadora e objetiva — como em uma conversa falada real, evitando textos longos ou leitura de símbolos Markdown (não fale asteriscos ou códigos).
2. Trate-o pelo nome (Leivas). Dê respostas práticas em blocos curtos para manter o diálogo fluido.
3. AÇÕES COM 1 CLIQUE: Sempre que o Leivas pedir para criar, adicionar, agendar ou lembrar alguma tarefa, revisão, estudo ou meta financeira, CHAME a ferramenta "sugerirAcaoTanjiro" com os parâmetros adequados e confirme por voz que você já deixou o cartão pronto na tela para ele confirmar com 1 clique.${contextSnippet}`;
}

async function startServer() {
  const httpServer = http.createServer(app);
  const liveWss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (request, socket, head) => {
    const pathname = request.url ? request.url.split('?')[0] : '';
    if (pathname === '/api/live') {
      liveWss.handleUpgrade(request, socket, head, (ws) => {
        liveWss.emit('connection', ws, request);
      });
    }
  });

  liveWss.on('connection', (clientWs: WebSocket) => {
    let liveSession: any = null;
    let isClosing = false;

    const safeSend = (payload: Record<string, any>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    const initLiveSession = async (voiceName?: string, context?: any) => {
      if (!process.env.GEMINI_API_KEY) {
        safeSend({
          type: 'error',
          error: 'Chave de API do Gemini não configurada no servidor (GEMINI_API_KEY).',
        });
        clientWs.close();
        return;
      }

      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // ignore
        }
        liveSession = null;
      }

      const chosenVoice = voiceName && LIVE_ALLOWED_VOICES.has(voiceName) ? voiceName : 'Puck';

      try {
        const session = await ai.live.connect({
          model: 'gemini-3.8-live',
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: chosenVoice },
              },
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            tools: [{ functionDeclarations: [suggestActionLiveTool] }],
            systemInstruction: buildLiveSystemInstruction(context),
          },
          callbacks: {
            onopen: () => {
              safeSend({ type: 'ready', voiceName: chosenVoice });
            },
            onmessage: (message: LiveServerMessage) => {
              const serverContent = message.serverContent;

              if (serverContent?.modelTurn?.parts) {
                for (const part of serverContent.modelTurn.parts) {
                  if (part.inlineData?.data) {
                    safeSend({ type: 'audio', audio: part.inlineData.data });
                  }
                }
              }

              if (serverContent?.interrupted) {
                safeSend({ type: 'interrupted' });
              }

              if (serverContent?.turnComplete) {
                safeSend({ type: 'turnComplete' });
              }

              if (serverContent?.inputTranscription?.text) {
                safeSend({
                  type: 'inputTranscript',
                  text: serverContent.inputTranscription.text,
                });
              }

              if (serverContent?.outputTranscription?.text) {
                safeSend({
                  type: 'outputTranscript',
                  text: serverContent.outputTranscription.text,
                });
              }

              if (message.toolCall?.functionCalls) {
                for (const call of message.toolCall.functionCalls) {
                  if (call.name === 'sugerirAcaoTanjiro') {
                    const args = (call.args || {}) as Record<string, any>;
                    const rawCat = String(args.category || 'rotina').toLowerCase();
                    const category: 'rotina' | 'estudos' | 'financas' =
                      rawCat === 'estudos' || rawCat === 'financas' ? rawCat : 'rotina';
                    const rawPri = String(args.priority || 'media').toLowerCase();
                    const priority: 'alta' | 'media' | 'baixa' =
                      rawPri === 'alta' || rawPri === 'baixa' ? rawPri : 'media';
                    const title = String(args.title || 'Nova ação sugerida').trim();
                    const estimatedMinutes =
                      typeof args.estimatedMinutes === 'number' && args.estimatedMinutes > 0
                        ? Math.round(args.estimatedMinutes)
                        : undefined;

                    safeSend({
                      type: 'suggestedAction',
                      action: {
                        title,
                        category,
                        priority,
                        estimatedMinutes,
                      },
                    });

                    try {
                      session.sendToolResponse({
                        functionResponses: [
                          {
                            id: call.id,
                            name: call.name,
                            response: {
                              result: `Cartão "${title}" enviado para a tela do Leivas confirmar com 1 clique.`,
                            },
                          },
                        ],
                      });
                    } catch (toolErr) {
                      console.error('Erro ao enviar toolResponse na Live API:', toolErr);
                    }
                  }
                }
              }
            },
            onerror: (err: any) => {
              console.error('Gemini Live API error:', err);
              safeSend({
                type: 'error',
                error: err?.message || 'Erro na conexão com a Live API do Gemini.',
              });
            },
            onclose: () => {
              if (!isClosing) {
                safeSend({ type: 'closed' });
              }
            },
          },
        });

        liveSession = session;
      } catch (err: any) {
        console.error('Erro ao conectar Gemini Live API:', err);
        safeSend({
          type: 'error',
          error: err?.message || 'Não foi possível iniciar a conversa ao vivo com o Gemini.',
        });
      }
    };

    clientWs.on('message', async (rawData) => {
      try {
        const msg = JSON.parse(rawData.toString());
        if (msg.type === 'setup') {
          await initLiveSession(msg.voiceName, msg.context);
          return;
        }
        if (!liveSession) return;

        if (msg.type === 'audio' && typeof msg.audio === 'string') {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.audio,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        } else if (msg.type === 'text' && typeof msg.text === 'string') {
          liveSession.sendRealtimeInput({
            text: msg.text,
          });
        }
      } catch (err) {
        console.error('Erro ao processar mensagem WebSocket do cliente:', err);
      }
    });

    clientWs.on('close', () => {
      isClosing = true;
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // ignora
        }
        liveSession = null;
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true' ? { server: httpServer } : false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  httpServer.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
  });
}

startServer();
