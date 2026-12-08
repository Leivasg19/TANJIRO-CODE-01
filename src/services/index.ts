/**
 * ============================================================================
 * TANJIRO SERVICES BARREL EXPORT (src/services/index.ts)
 * ============================================================================
 * Exporta de forma unificada e modular todas as integrações de API do Tanjiro:
 * 1. Google Calendar API (calendarService)
 * 2. Google Tasks API (tasksService)
 * 3. Gemini API Function Calling (geminiService)
 * 4. Storage / Google Keep / Offline Sync (storageService)
 * 5. Google Workspace OAuth & Firebase Auth (authService)
 * 6. Google Sheets Shared Sync & Device Identity (sheetsSyncService)
 */

export * from './calendarService.js';
export * from './tasksService.js';
export * from './geminiService.js';
export * from './storageService.js';
export * from './authService.js';
export * from './sheetsSyncService.js';
