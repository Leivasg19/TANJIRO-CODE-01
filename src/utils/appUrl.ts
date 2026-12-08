export const FALLBACK_PUBLISHED_APP_URL =
  'https://ais-pre-vkeba5qkffrs34dfc3xp6n-477762500737.us-east5.run.app';

/**
 * Retorna sempre a URL publicada (ais-pre-...) para abrir e instalar no celular
 * ou compartilhar fora do ambiente de desenvolvimento.
 */
export function getPublishedAppUrl(): string {
  if (typeof window === 'undefined') {
    return FALLBACK_PUBLISHED_APP_URL;
  }

  const { hostname, origin } = window.location;

  if (hostname.includes('ais-pre-')) {
    return origin;
  }

  if (hostname.includes('ais-dev-')) {
    return origin.replace('ais-dev-', 'ais-pre-');
  }

  if (hostname.includes('run.app')) {
    return origin;
  }

  return FALLBACK_PUBLISHED_APP_URL;
}

/**
 * Copia texto para a área de transferência com fallback seguro para iframes e mobile.
 */
export async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback abaixo quando Permissions-Policy ou iframe bloqueia Clipboard API
    }
  }

  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.left = '-9999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      textarea.setSelectionRange(0, text.length);
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  }

  return false;
}
