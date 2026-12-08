/**
 * ============================================================================
 * WEB SPEECH API HOOK (useSpeechToText.ts)
 * Tanjiro - Assistente de Rotina, Estudos & Finanças
 * ============================================================================
 * Hook customizado em React utilizando a Web Speech API nativa
 * (SpeechRecognition / webkitSpeechRecognition) configurada para Português (pt-BR).
 *
 * Funcionalidades Principais:
 * - Captura contínua ou por bloco de fala com transcrição em tempo real (interimResults).
 * - Parser inteligente de intenções por voz (parseVoiceCommand):
 *   * Agendamento no Google Calendar ("agendar estudo de python às 19h")
 *   * Criação no Google Tasks ("criar tarefa comprar caderno", "lembrar de...")
 *   * Anotações no Bloco de Notas ("anotar reflexão", "devocional...")
 *   * Consulta ao Tanjiro IA ("como posso render mais hoje?")
 * - Tradução de erros nativos da Web Speech API para mensagens humanas em português.
 * - Descarte automático e limpeza preventiva de recursos ao desmontar.
 */

import { useState, useEffect, useRef, useCallback } from 'react';

// Tipagem de compatibilidade para SpeechRecognition (Chrome, Edge, Safari, Android)
interface SpeechRecognitionResultItem {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  item(index: number): SpeechRecognitionResultItem;
  [index: number]: SpeechRecognitionResultItem;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    item(index: number): SpeechRecognitionResultLike;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

export type VoiceIntentType = 'calendar' | 'task' | 'note' | 'question_ai' | 'unknown';

export interface ParsedVoiceIntent {
  intent: VoiceIntentType;
  rawText: string;
  cleanedText: string;
  suggestedActionTitle: string;
  confidence: number;
  extractedTime?: string;
}

export interface UseSpeechToTextOptions {
  lang?: string;               // Padrão: 'pt-BR'
  continuous?: boolean;         // Padrão: false (fecha após silêncio natural)
  interimResults?: boolean;     // Padrão: true (mostra transcrição enquanto o usuário fala)
  onResult?: (transcript: string, isFinal: boolean) => void;
  onError?: (errorMessage: string) => void;
  onEnd?: () => void;
}

export interface UseSpeechToTextReturn {
  isListening: boolean;
  transcript: string;
  interimTranscript: string;
  fullTranscript: string;
  isSupported: boolean;
  error: string | null;
  detectedIntent: ParsedVoiceIntent | null;
  startListening: () => void;
  stopListening: () => void;
  toggleListening: () => void;
  resetTranscript: () => void;
  parseVoiceCommand: (text?: string) => ParsedVoiceIntent;
}

/**
 * Heurística para identificar intenção do comando de voz em português
 */
export function parseVoiceIntent(text: string): ParsedVoiceIntent {
  const normalized = text.toLowerCase().trim();

  // 1. Extração de padrão de horário (ex: "às 19h", "19:30", "às 8 da manhã")
  const timeRegex = /(?:às|as|para às|para as)\s*(\d{1,2}(?::\d{2}|h\d{0,2}|h)?)/i;
  const timeMatch = normalized.match(timeRegex);
  const extractedTime = timeMatch ? timeMatch[1] : undefined;

  // 2. Intenção de Agendamento no Google Calendar
  if (
    normalized.includes('agendar') ||
    normalized.includes('marcar') ||
    normalized.includes('estudar às') ||
    normalized.includes('compromisso') ||
    normalized.includes('calendário')
  ) {
    const cleaned = normalized
      .replace(/^(tanjiro,?\s*)?(por favor,?\s*)?(agendar|agende|marcar|marque|novo compromisso|no calendário)\s*/i, '')
      .trim();

    return {
      intent: 'calendar',
      rawText: text,
      cleanedText: cleaned || text,
      suggestedActionTitle: `Agendar: ${cleaned || text}`,
      confidence: 0.9,
      extractedTime,
    };
  }

  // 3. Intenção de Criação no Google Tasks
  if (
    normalized.includes('tarefa') ||
    normalized.includes('lembrar de') ||
    normalized.includes('lembrete') ||
    normalized.includes('adicionar à lista') ||
    normalized.includes('tenho que') ||
    normalized.includes('preciso fazer')
  ) {
    const cleaned = normalized
      .replace(
        /^(tanjiro,?\s*)?(criar tarefa|nova tarefa|adicionar tarefa|lembrar de|me lembre de|anota a tarefa|tenho que|preciso)\s*/i,
        ''
      )
      .trim();

    return {
      intent: 'task',
      rawText: text,
      cleanedText: cleaned || text,
      suggestedActionTitle: `Tarefa: ${cleaned || text}`,
      confidence: 0.85,
      extractedTime,
    };
  }

  // 4. Intenção de Anotação no Bloco de Notas / Google Keep
  if (
    normalized.includes('anotar') ||
    normalized.includes('bloco de notas') ||
    normalized.includes('devocional') ||
    normalized.includes('reflexão') ||
    normalized.includes('guardar nota')
  ) {
    const cleaned = normalized
      .replace(/^(tanjiro,?\s*)?(anotar no bloco|anote|bloco de notas|anotar|guardar nota)\s*/i, '')
      .trim();

    return {
      intent: 'note',
      rawText: text,
      cleanedText: cleaned || text,
      suggestedActionTitle: `Nota: ${cleaned || text}`,
      confidence: 0.85,
    };
  }

  // 5. Pergunta direta para o Tanjiro IA
  if (
    normalized.includes('tanjiro') ||
    normalized.includes('como') ||
    normalized.includes('o que') ||
    normalized.includes('qual') ||
    normalized.includes('me ajuda') ||
    normalized.includes('dica')
  ) {
    return {
      intent: 'question_ai',
      rawText: text,
      cleanedText: text,
      suggestedActionTitle: `Consultar Tanjiro IA`,
      confidence: 0.8,
    };
  }

  return {
    intent: 'unknown',
    rawText: text,
    cleanedText: text,
    suggestedActionTitle: text,
    confidence: 0.5,
  };
}

export function useSpeechToText(options: UseSpeechToTextOptions = {}): UseSpeechToTextReturn {
  const {
    lang = 'pt-BR',
    continuous = false,
    interimResults = true,
    onResult,
    onError,
    onEnd,
  } = options;

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(false);
  const [detectedIntent, setDetectedIntent] = useState<ParsedVoiceIntent | null>(null);

  const recognitionRef = useRef<any>(null);
  const isManuallyStoppedRef = useRef(false);

  // Verifica disponibilidade da Web Speech API no navegador
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      setIsSupported(Boolean(SpeechRecognition));
    }
  }, []);

  // Mapeamento amigável de erros em português
  const mapSpeechError = (code: string): string => {
    switch (code) {
      case 'not-allowed':
      case 'permission-denied':
        return 'Permissão de microfone negada. Clique no ícone de segurança na barra de navegação para autorizar o áudio.';
      case 'no-speech':
        return 'Nenhuma fala detectada. Fale mais perto do microfone.';
      case 'audio-capture':
        return 'Nenhum microfone encontrado ou o dispositivo de áudio está ocupado por outra aplicação.';
      case 'network':
        return 'Erro de conexão com o serviço de voz. Verifique sua conexão com a internet.';
      case 'aborted':
        return 'Escuta de voz interrompida.';
      default:
        return `Erro no microfone (${code}). Tente novamente.`;
    }
  };

  /**
   * Dispara o reconhecimento de fala
   */
  const startListening = useCallback(() => {
    setError(null);
    isManuallyStoppedRef.current = false;

    if (typeof window === 'undefined') return;

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      const msg = 'Seu navegador não oferece suporte nativo à Web Speech API. Recomendamos o Google Chrome ou Microsoft Edge.';
      setError(msg);
      onError?.(msg);
      return;
    }

    try {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignora
        }
      }

      const recognition = new SpeechRecognition();
      recognition.lang = lang;
      recognition.continuous = continuous;
      recognition.interimResults = interimResults;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        setError(null);
      };

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let finalChunk = '';
        let interimChunk = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const item = event.results[i];
          const text = item[0]?.transcript || '';

          if (item.isFinal) {
            finalChunk += text;
          } else {
            interimChunk += text;
          }
        }

        if (finalChunk) {
          setTranscript((prev) => {
            const separator = prev && !prev.endsWith(' ') ? ' ' : '';
            const updated = prev + separator + finalChunk.trim();
            const intent = parseVoiceIntent(updated);
            setDetectedIntent(intent);
            onResult?.(updated, true);
            return updated;
          });
          setInterimTranscript('');
        } else {
          setInterimTranscript(interimChunk);
          if (interimChunk) {
            const intent = parseVoiceIntent(interimChunk);
            setDetectedIntent(intent);
            onResult?.(interimChunk, false);
          }
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (event.error === 'aborted' && isManuallyStoppedRef.current) {
          return;
        }

        const friendlyMsg = mapSpeechError(event.error);
        setError(friendlyMsg);
        onError?.(friendlyMsg);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimTranscript('');
        onEnd?.();

        // Se modo contínuo estiver ativado e o usuário não interrompeu voluntariamente, reinicia
        if (continuous && !isManuallyStoppedRef.current) {
          try {
            recognition.start();
          } catch {
            // navegador pode atrasar reinício
          }
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err: any) {
      const msg = `Falha ao iniciar o microfone: ${err?.message || err}`;
      setError(msg);
      setIsListening(false);
      onError?.(msg);
    }
  }, [lang, continuous, interimResults, onResult, onError, onEnd]);

  /**
   * Encerra a escuta
   */
  const stopListening = useCallback(() => {
    isManuallyStoppedRef.current = true;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignora
      }
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  /**
   * Alterna entre iniciar e parar escuta
   */
  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  /**
   * Reseta as transcrições e erros acumulados
   */
  const resetTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
    setDetectedIntent(null);
    setError(null);
  }, []);

  /**
   * Analisa um comando de voz avulso sob demanda
   */
  const parseVoiceCommand = useCallback((customText?: string): ParsedVoiceIntent => {
    const textToAnalyze = customText || transcript || interimTranscript;
    return parseVoiceIntent(textToAnalyze);
  }, [transcript, interimTranscript]);

  // Limpeza de segurança na desmontagem do componente
  useEffect(() => {
    return () => {
      isManuallyStoppedRef.current = true;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignora
        }
      }
    };
  }, []);

  const fullTranscript = transcript + (interimTranscript ? ` ${interimTranscript}` : '');

  return {
    isListening,
    transcript,
    interimTranscript,
    fullTranscript,
    isSupported,
    error,
    detectedIntent,
    startListening,
    stopListening,
    toggleListening,
    resetTranscript,
    parseVoiceCommand,
  };
}
