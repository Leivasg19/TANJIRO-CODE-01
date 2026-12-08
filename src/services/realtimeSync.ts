/**
 * ============================================================================
 * DEVICE & GOOGLE SHEETS SYNC BRIDGE (realtimeSync.ts)
 * ============================================================================
 * Reexporta a identidade local real ('leivas_device_id') e os utilitários de
 * sincronização compartilhada no Google Sheets, sem simulação em memória ou SSE.
 */

export {
  type DeviceType,
  type ConnectedDevice,
  type SheetSyncStatePayload,
  type RemoteSheetSnapshot,
  DEVICE_ID_STORAGE_KEY,
  DEVICE_TYPE_STORAGE_KEY,
  DEVICE_NAME_STORAGE_KEY,
  DEVICE_NAME_UPDATED_AT_KEY,
  DEVICE_DETECTED_MODEL_KEY,
  SPREADSHEET_ID_CACHE_KEY,
  SPREADSHEET_TITLE,
  SHEET_TABS,
  generateDeviceUuid,
  formatDeviceSerialId,
  buildInitialDeviceName,
  detectDeviceType,
  getDeviceTypeLabel,
  summarizeUserAgent,
  isStandaloneDisplayMode,
  getDeviceId,
  getCustomDeviceName,
  setCustomDeviceName,
  resolveDeviceModelInfo,
  getDeviceInfo,
  markCurrentDevice,
  parseIsoTimestamp,
  mergeRecordsByUpdatedAt,
  pickNewerSection,
  findOrCreateTanjiroSpreadsheet,
  pullFromGoogleSheets,
  pushToGoogleSheets,
  removeDeviceFromGoogleSheets,
  renameDeviceInGoogleSheets,
} from './sheetsSyncService.js';
