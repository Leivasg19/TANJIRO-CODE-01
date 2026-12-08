import { useEffect, useRef, useState, useCallback } from 'react';

const AUTO_UPDATE_INTERVAL_MS = 2 * 60 * 1000; // 2 minutos
const AUTO_UPDATE_RELOAD_DELAY_MS = 1000; // 1 segundo para exibir aviso antes do reload
const AUTO_UPDATE_GUARD_KEY = 'tanjiro_last_auto_update_attempt';
const AUTO_UPDATE_COOLDOWN_MS = 20_000;

export interface VersionManifest {
  version?: string;
  buildTime?: string;
}

export function isNewVersionAvailable(
  currentVersion: string | undefined,
  remoteVersion: string | undefined
): boolean {
  const local = (currentVersion || '').trim();
  const remote = (remoteVersion || '').trim();
  if (!local || !remote) return false;
  return local !== remote;
}

export function extractRemoteVersion(manifest: VersionManifest | null | undefined): string {
  if (!manifest || typeof manifest !== 'object') return '';
  return String(manifest.version || manifest.buildTime || '').trim();
}

export async function clearServiceWorkerCaches(): Promise<void> {
  if (typeof window === 'undefined') return;

  try {
    if ('caches' in window) {
      const cacheKeys = await caches.keys();
      await Promise.all(cacheKeys.map((key) => caches.delete(key)));
    }
  } catch (err) {
    console.warn('[AutoUpdate] Erro ao limpar Cache Storage:', err);
  }

  try {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(
        registrations.map(async (reg) => {
          try {
            await reg.update();
          } catch {
            // ignora erro de rede ao atualizar SW
          }
        })
      );
    }
  } catch (err) {
    console.warn('[AutoUpdate] Erro ao atualizar registro do Service Worker:', err);
  }
}

function shouldSkipRecentAttempt(remoteVersion: string): boolean {
  if (typeof window === 'undefined' || !window.sessionStorage) return false;
  try {
    const raw = sessionStorage.getItem(AUTO_UPDATE_GUARD_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { version?: string; timestamp?: number };
    if (
      parsed.version === remoteVersion &&
      typeof parsed.timestamp === 'number' &&
      Date.now() - parsed.timestamp < AUTO_UPDATE_COOLDOWN_MS
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function markAttempt(remoteVersion: string): void {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    sessionStorage.setItem(
      AUTO_UPDATE_GUARD_KEY,
      JSON.stringify({ version: remoteVersion, timestamp: Date.now() })
    );
  } catch {
    // ignora erro de quota
  }
}

export interface UseAppAutoUpdateOptions {
  intervalMs?: number;
  reloadDelayMs?: number;
  enabled?: boolean;
}

export function useAppAutoUpdate(options: UseAppAutoUpdateOptions = {}) {
  const {
    intervalMs = AUTO_UPDATE_INTERVAL_MS,
    reloadDelayMs = AUTO_UPDATE_RELOAD_DELAY_MS,
    enabled = true,
  } = options;

  const [isUpdating, setIsUpdating] = useState(false);
  const [pendingVersion, setPendingVersion] = useState<string | null>(null);

  const isUpdatingRef = useRef(false);
  const lastCheckAtRef = useRef(0);
  const reloadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentVersion =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_APP_BUILD_TIME || '').trim()
      : '';

  const performUpdateAndReload = useCallback(
    (remoteVersion: string) => {
      if (isUpdatingRef.current) return;
      if (shouldSkipRecentAttempt(remoteVersion)) return;

      isUpdatingRef.current = true;
      markAttempt(remoteVersion);
      setIsUpdating(true);
      setPendingVersion(remoteVersion);

      reloadTimerRef.current = setTimeout(async () => {
        await clearServiceWorkerCaches();
        window.location.reload();
      }, reloadDelayMs);
    },
    [reloadDelayMs]
  );

  const checkForUpdates = useCallback(
    async (force = false) => {
      if (!enabled || typeof window === 'undefined' || !currentVersion) return;
      if (isUpdatingRef.current) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

      const now = Date.now();
      if (!force && now - lastCheckAtRef.current < 3000) {
        return;
      }
      lastCheckAtRef.current = now;

      try {
        const response = await fetch('/version.json', {
          method: 'GET',
          cache: 'no-store',
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            Pragma: 'no-cache',
          },
        });

        if (!response.ok) return;

        const data = (await response.json()) as VersionManifest;
        const remoteVersion = extractRemoteVersion(data);

        if (isNewVersionAvailable(currentVersion, remoteVersion)) {
          performUpdateAndReload(remoteVersion);
        }
      } catch {
        // Silencioso quando offline ou em transição de deploy
      }
    },
    [currentVersion, enabled, performUpdateAndReload]
  );

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    // 1. Verificação inicial ao abrir o app
    void checkForUpdates(true);

    // 2. Verificação quando a janela/PWA volta para o primeiro plano
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void checkForUpdates();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    // 3. Verificação periódica a cada 2 minutos
    const intervalId = setInterval(() => {
      void checkForUpdates(true);
    }, intervalMs);

    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      clearInterval(intervalId);
      if (reloadTimerRef.current) {
        clearTimeout(reloadTimerRef.current);
      }
    };
  }, [checkForUpdates, enabled, intervalMs]);

  return {
    currentVersion,
    isUpdating,
    pendingVersion,
    checkForUpdates,
  };
}
