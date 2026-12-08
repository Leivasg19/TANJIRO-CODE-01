/**
 * ============================================================================
 * STORAGE & SYNC SERVICE: FIRESTORE / GOOGLE KEEP / OFFLINE (storageService.ts)
 * Tanjiro - Assistente de Rotina, Estudos & Finanças
 * ============================================================================
 * Módulo para salvar e recuperar de forma remota e sincronizada:
 * 1. Notas Rápidas & Considerações Diárias (Devocional de 40 min, reflexões, rotina)
 * 2. Resumos de Aula (Faculdade e os 5 Pilares de Especialização em Dados)
 * 3. Configurações Globais do Tanjiro e Backup Completo (JSON)
 *
 * Arquitetura Híbrida e Resiliente (Offline-First):
 * - Nível 1: Armazenamento local instantâneo via localStorage (zero latência).
 * - Nível 2: Sincronização remota via Firestore para persistência entre celular e notebook.
 * - Nível 3: Integração complementar com Google Keep v1 quando token estiver ativo.
 * - Fila de sincronização automática para recuperação pós-queda de conexão.
 */

import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDocs,
  deleteDoc,
  query,
  orderBy,
  type Firestore,
} from 'firebase/firestore';
import { app, auth } from './authService.js';

export interface QuickNote {
  id: string;
  title: string;
  content: string;
  date: string; // YYYY-MM-DD
  category: 'devocional' | 'estudos' | 'rotina' | 'insight_renda' | 'geral';
  tags?: string[];
  googleKeepNoteId?: string;
  syncedRemotely?: boolean;
  syncedToFirestore?: boolean;
  updatedAt: string; // ISO 8601
}

export interface ClassSummary {
  id: string;
  subjectId: string;
  subjectName: string;
  topic: string;
  content: string;
  keyTakeaways: string[];
  date: string; // YYYY-MM-DD
  minutesSpent?: number;
  updatedAt: string; // ISO 8601
}

export interface TanjiroConfig {
  voiceAssistantEnabled: boolean;
  autoSyncGoogleCalendar: boolean;
  autoSyncGoogleTasks: boolean;
  dailyDevotionalTargetMinutes: number;
  studyBlockDefaultMinutes: number;
  lastBackupDate?: string;
}

const LOCAL_STORAGE_KEYS = {
  QUICK_NOTES: 'tanjiro_quick_notes',
  CLASS_SUMMARIES: 'tanjiro_class_summaries',
  CONFIG: 'tanjiro_app_config',
  PENDING_SYNC_QUEUE: 'tanjiro_pending_sync_queue',
};

const DEFAULT_CONFIG: TanjiroConfig = {
  voiceAssistantEnabled: true,
  autoSyncGoogleCalendar: true,
  autoSyncGoogleTasks: true,
  dailyDevotionalTargetMinutes: 40,
  studyBlockDefaultMinutes: 30,
};

const GOOGLE_KEEP_API_BASE = 'https://keep.googleapis.com/v1';

// Instância preguiçosa do Firestore
let dbInstance: Firestore | null = null;
function getDb(): Firestore | null {
  if (dbInstance) return dbInstance;
  try {
    dbInstance = getFirestore(app);
    return dbInstance;
  } catch (err) {
    console.warn('[StorageService] Falha ao inicializar Firestore:', err);
    return null;
  }
}

// Token de autenticação em memória
let storageAuthToken: string | null = null;

export function setStorageAuthToken(token: string | null): void {
  storageAuthToken = token;
}

export function getStorageAuthToken(): string | null {
  return storageAuthToken;
}

/* ============================================================================
   1. GESTÃO DE NOTAS RÁPIDAS & BLOCO DE NOTAS DIÁRIO
   ============================================================================ */

/**
 * Lê todas as notas rápidas salvas localmente
 */
export function getQuickNotes(category?: string): QuickNote[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEYS.QUICK_NOTES);
    if (!raw) return [];
    const notes: QuickNote[] = JSON.parse(raw);
    if (category) {
      return notes.filter((n) => n.category === category);
    }
    return notes;
  } catch (err) {
    console.error('[StorageService] Erro ao ler notas rápidas locais:', err);
    return [];
  }
}

/**
 * Salva ou atualiza uma nota rápida com sincronização local + remota (Firestore & Google Keep)
 */
export async function saveQuickNote(
  noteInput: Omit<QuickNote, 'id' | 'updatedAt'> & { id?: string }
): Promise<QuickNote> {
  const existingNotes = getQuickNotes();
  const id = noteInput.id || `note_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const nowIso = new Date().toISOString();

  const noteToSave: QuickNote = {
    ...noteInput,
    id,
    updatedAt: nowIso,
    syncedRemotely: false,
    syncedToFirestore: false,
  };

  // 1. Persistência local imediata (Zero delay)
  const existingIndex = existingNotes.findIndex((n) => n.id === id);
  if (existingIndex >= 0) {
    existingNotes[existingIndex] = noteToSave;
  } else {
    existingNotes.unshift(noteToSave);
  }

  if (typeof window !== 'undefined') {
    localStorage.setItem(LOCAL_STORAGE_KEYS.QUICK_NOTES, JSON.stringify(existingNotes));
  }

  // 2. Sincronização remota via Firestore
  const currentUser = auth.currentUser;
  const db = getDb();
  if (currentUser && db) {
    try {
      const noteDocRef = doc(db, 'users', currentUser.uid, 'quick_notes', id);
      await setDoc(noteDocRef, noteToSave, { merge: true });
      noteToSave.syncedToFirestore = true;
    } catch (firestoreErr) {
      console.warn('[StorageService] Erro ao salvar nota no Firestore:', firestoreErr);
      queuePendingSync('quick_note_firestore', noteToSave);
    }
  }

  // 3. Sincronização remota via Google Keep (se autorizado)
  try {
    const keepId = await syncNoteWithGoogleKeep(noteToSave);
    if (keepId) {
      noteToSave.googleKeepNoteId = keepId;
      noteToSave.syncedRemotely = true;
    }
  } catch (keepErr) {
    console.warn('[StorageService] Sincronização com Google Keep pendente:', keepErr);
    queuePendingSync('quick_note_keep', noteToSave);
  }

  // Atualiza cache local com flags de sincronização
  if (typeof window !== 'undefined') {
    const updated = existingNotes.map((n) => (n.id === id ? noteToSave : n));
    localStorage.setItem(LOCAL_STORAGE_KEYS.QUICK_NOTES, JSON.stringify(updated));
  }

  return noteToSave;
}

/**
 * Remove nota localmente e nas nuvens (Firestore e Keep)
 */
export async function deleteQuickNote(noteId: string): Promise<boolean> {
  const notes = getQuickNotes();
  const target = notes.find((n) => n.id === noteId);
  const filtered = notes.filter((n) => n.id !== noteId);

  if (typeof window !== 'undefined') {
    localStorage.setItem(LOCAL_STORAGE_KEYS.QUICK_NOTES, JSON.stringify(filtered));
  }

  // Remove do Firestore
  const currentUser = auth.currentUser;
  const db = getDb();
  if (currentUser && db) {
    try {
      const noteDocRef = doc(db, 'users', currentUser.uid, 'quick_notes', noteId);
      await deleteDoc(noteDocRef);
    } catch (e) {
      console.warn('[StorageService] Falha ao deletar do Firestore:', e);
    }
  }

  // Remove do Google Keep
  if (target?.googleKeepNoteId) {
    try {
      await deleteGoogleKeepNote(target.googleKeepNoteId);
    } catch (e) {
      console.warn('[StorageService] Falha ao deletar do Google Keep:', e);
    }
  }

  return true;
}

/**
 * Sincroniza todas as notas remotas do Firestore para o cliente local
 */
export async function fetchRemoteNotesFromFirestore(): Promise<QuickNote[]> {
  const currentUser = auth.currentUser;
  const db = getDb();
  if (!currentUser || !db) return getQuickNotes();

  try {
    const notesCollRef = collection(db, 'users', currentUser.uid, 'quick_notes');
    const q = query(notesCollRef, orderBy('updatedAt', 'desc'));
    const snapshot = await getDocs(q);

    const remoteNotes: QuickNote[] = [];
    snapshot.forEach((docSnap) => {
      remoteNotes.push(docSnap.data() as QuickNote);
    });

    if (remoteNotes.length > 0 && typeof window !== 'undefined') {
      localStorage.setItem(LOCAL_STORAGE_KEYS.QUICK_NOTES, JSON.stringify(remoteNotes));
    }

    return remoteNotes;
  } catch (err) {
    console.warn('[StorageService] Erro ao sincronizar notas do Firestore:', err);
    return getQuickNotes();
  }
}

/* ============================================================================
   2. GESTÃO DE RESUMOS DE AULA & ESPECIALIZAÇÃO
   ============================================================================ */

export function getClassSummaries(subjectId?: string): ClassSummary[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEYS.CLASS_SUMMARIES);
    if (!raw) return [];
    const list: ClassSummary[] = JSON.parse(raw);
    if (subjectId) {
      return list.filter((item) => item.subjectId === subjectId);
    }
    return list;
  } catch (err) {
    console.error('[StorageService] Erro ao ler resumos de aula:', err);
    return [];
  }
}

export async function saveClassSummary(
  summaryInput: Omit<ClassSummary, 'id' | 'updatedAt'> & { id?: string }
): Promise<ClassSummary> {
  const summaries = getClassSummaries();
  const id = summaryInput.id || `summary_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const nowIso = new Date().toISOString();

  const record: ClassSummary = {
    ...summaryInput,
    id,
    updatedAt: nowIso,
  };

  const idx = summaries.findIndex((s) => s.id === id);
  if (idx >= 0) {
    summaries[idx] = record;
  } else {
    summaries.unshift(record);
  }

  if (typeof window !== 'undefined') {
    localStorage.setItem(LOCAL_STORAGE_KEYS.CLASS_SUMMARIES, JSON.stringify(summaries));
  }

  // Sincroniza com Firestore
  const currentUser = auth.currentUser;
  const db = getDb();
  if (currentUser && db) {
    try {
      const docRef = doc(db, 'users', currentUser.uid, 'class_summaries', id);
      await setDoc(docRef, record, { merge: true });
    } catch (e) {
      console.warn('[StorageService] Erro ao sincronizar resumo no Firestore:', e);
      queuePendingSync('class_summary_firestore', record);
    }
  }

  return record;
}

export async function deleteClassSummary(summaryId: string): Promise<boolean> {
  const summaries = getClassSummaries();
  const filtered = summaries.filter((s) => s.id !== summaryId);
  if (typeof window !== 'undefined') {
    localStorage.setItem(LOCAL_STORAGE_KEYS.CLASS_SUMMARIES, JSON.stringify(filtered));
  }

  const currentUser = auth.currentUser;
  const db = getDb();
  if (currentUser && db) {
    try {
      const docRef = doc(db, 'users', currentUser.uid, 'class_summaries', summaryId);
      await deleteDoc(docRef);
    } catch (e) {
      console.warn('[StorageService] Erro ao deletar resumo do Firestore:', e);
    }
  }

  return true;
}

/* ============================================================================
   3. SINCRONIZAÇÃO COMPLEMENTAR COM GOOGLE KEEP API
   ============================================================================ */

export async function syncNoteWithGoogleKeep(note: QuickNote): Promise<string | null> {
  const token = getStorageAuthToken();
  if (!token) return null;

  const payload = {
    title: `[Tanjiro] ${note.title}`,
    body: {
      text: {
        text: `${note.content}\n\n📅 Data: ${note.date}\n🏷️ Categoria: ${note.category}\n---\nSincronizado automaticamente via Tanjiro Assistente`,
      },
    },
  };

  try {
    const res = await fetch(`${GOOGLE_KEEP_API_BASE}/notes`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errTxt = await res.text().catch(() => '');
      throw new Error(`Google Keep HTTP ${res.status}: ${errTxt}`);
    }

    const data = await res.json();
    return data.name || data.id || null;
  } catch (err: any) {
    console.warn('[StorageService] Falha na requisição ao Google Keep:', err?.message || err);
    throw err;
  }
}

export async function deleteGoogleKeepNote(keepNoteNameOrId: string): Promise<boolean> {
  const token = getStorageAuthToken();
  if (!token) return false;

  try {
    const name = keepNoteNameOrId.startsWith('notes/') ? keepNoteNameOrId : `notes/${keepNoteNameOrId}`;
    const res = await fetch(`${GOOGLE_KEEP_API_BASE}/${name}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return res.ok;
  } catch {
    return false;
  }
}

/* ============================================================================
   4. FILA DE SINCRONIZAÇÃO RESILIENTE (OFFLINE RECOVERY)
   ============================================================================ */

function queuePendingSync(type: string, payload: any): void {
  if (typeof window === 'undefined') return;
  try {
    const queue = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEYS.PENDING_SYNC_QUEUE) || '[]');
    queue.push({ type, payload, queuedAt: new Date().toISOString() });
    localStorage.setItem(LOCAL_STORAGE_KEYS.PENDING_SYNC_QUEUE, JSON.stringify(queue));
  } catch (e) {
    console.error('[StorageService] Erro ao enfileirar sync offline:', e);
  }
}

export async function processPendingSyncQueue(): Promise<{ processed: number; remaining: number }> {
  if (typeof window === 'undefined') return { processed: 0, remaining: 0 };
  const queueRaw = localStorage.getItem(LOCAL_STORAGE_KEYS.PENDING_SYNC_QUEUE);
  if (!queueRaw) return { processed: 0, remaining: 0 };

  const queue: Array<{ type: string; payload: any; queuedAt: string }> = JSON.parse(queueRaw);
  if (queue.length === 0) return { processed: 0, remaining: 0 };

  const remaining: typeof queue = [];
  let processed = 0;

  for (const item of queue) {
    try {
      if (item.type === 'quick_note_keep') {
        await syncNoteWithGoogleKeep(item.payload);
      } else if (item.type === 'quick_note_firestore') {
        const currentUser = auth.currentUser;
        const db = getDb();
        if (currentUser && db) {
          const docRef = doc(db, 'users', currentUser.uid, 'quick_notes', item.payload.id);
          await setDoc(docRef, item.payload, { merge: true });
        }
      } else if (item.type === 'class_summary_firestore') {
        const currentUser = auth.currentUser;
        const db = getDb();
        if (currentUser && db) {
          const docRef = doc(db, 'users', currentUser.uid, 'class_summaries', item.payload.id);
          await setDoc(docRef, item.payload, { merge: true });
        }
      }
      processed++;
    } catch {
      remaining.push(item);
    }
  }

  localStorage.setItem(LOCAL_STORAGE_KEYS.PENDING_SYNC_QUEUE, JSON.stringify(remaining));
  return { processed, remaining: remaining.length };
}

/* ============================================================================
   5. CONFIGURAÇÕES & BACKUP COMPLETO DO TANJIRO (JSON EXPORT/IMPORT)
   ============================================================================ */

export function getTanjiroConfig(): TanjiroConfig {
  if (typeof window === 'undefined') return DEFAULT_CONFIG;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEYS.CONFIG);
    return raw ? { ...DEFAULT_CONFIG, ...JSON.parse(raw) } : DEFAULT_CONFIG;
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function saveTanjiroConfig(updates: Partial<TanjiroConfig>): TanjiroConfig {
  const current = getTanjiroConfig();
  const next = { ...current, ...updates };
  if (typeof window !== 'undefined') {
    localStorage.setItem(LOCAL_STORAGE_KEYS.CONFIG, JSON.stringify(next));
  }

  // Sincroniza configuração no Firestore se autenticado
  const currentUser = auth.currentUser;
  const db = getDb();
  if (currentUser && db) {
    try {
      const docRef = doc(db, 'users', currentUser.uid, 'settings', 'config');
      setDoc(docRef, next, { merge: true }).catch((e) =>
        console.warn('[StorageService] Erro ao persistir config no Firestore:', e)
      );
    } catch (e) {
      console.warn('[StorageService] Falha ao acessar Firestore para config:', e);
    }
  }

  return next;
}

export function exportTanjiroBackup(): string {
  const backupData = {
    version: '2.0.0',
    exportedAt: new Date().toISOString(),
    quickNotes: getQuickNotes(),
    classSummaries: getClassSummaries(),
    config: getTanjiroConfig(),
  };

  return JSON.stringify(backupData, null, 2);
}

export function importTanjiroBackup(jsonString: string): {
  success: boolean;
  notesCount: number;
  summariesCount: number;
} {
  try {
    const parsed = JSON.parse(jsonString);
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Arquivo de backup inválido: não é um JSON compatível.');
    }

    if (Array.isArray(parsed.quickNotes)) {
      localStorage.setItem(LOCAL_STORAGE_KEYS.QUICK_NOTES, JSON.stringify(parsed.quickNotes));
    }

    if (Array.isArray(parsed.classSummaries)) {
      localStorage.setItem(LOCAL_STORAGE_KEYS.CLASS_SUMMARIES, JSON.stringify(parsed.classSummaries));
    }

    if (parsed.config && typeof parsed.config === 'object') {
      saveTanjiroConfig(parsed.config);
    }

    return {
      success: true,
      notesCount: Array.isArray(parsed.quickNotes) ? parsed.quickNotes.length : 0,
      summariesCount: Array.isArray(parsed.classSummaries) ? parsed.classSummaries.length : 0,
    };
  } catch (err: any) {
    console.error('[StorageService] Falha ao importar backup:', err);
    throw new Error(`Falha na restauração do backup: ${err?.message || err}`);
  }
}
