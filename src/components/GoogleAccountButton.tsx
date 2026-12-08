import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  LogOut,
  CheckCircle,
  RefreshCw,
  AlertCircle,
  ExternalLink,
  Wrench,
  X,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import {
  googleSignIn,
  logout,
  initAuth,
  verifyGoogleIntegrationsStatus,
  type GoogleApiDiagnosticItem,
} from '../services/authService.js';
import type { User } from 'firebase/auth';
import { AppTheme } from '../types';
import firebaseConfig from '../../firebase-applet-config.json';

interface GoogleAccountButtonProps {
  theme?: AppTheme;
  onAuthChange?: (user: User | null, token: string | null) => void;
}

export const GoogleAccountButton: React.FC<GoogleAccountButtonProps> = ({
  theme = 'light',
  onAuthChange,
}) => {
  const isAstral = theme === 'astral';
  const isDark = theme === 'dark' || theme === 'yellow' || isAstral;
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showHelpModal, setShowHelpModal] = useState<boolean>(false);
  const [diagnostics, setDiagnostics] = useState<GoogleApiDiagnosticItem[] | null>(null);
  const [isTestingApis, setIsTestingApis] = useState<boolean>(false);

  const projectId = firebaseConfig.projectId || 'gen-lang-client-0724188855';

  useEffect(() => {
    const unsubscribe = initAuth(
      (authedUser, authToken) => {
        setUser(authedUser);
        setToken(authToken);
        onAuthChange?.(authedUser, authToken);
      },
      () => {
        setUser(null);
        setToken(null);
        onAuthChange?.(null, null);
      }
    );

    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [onAuthChange]);

  const runDiagnostics = useCallback(
    async (explicitToken?: string | null) => {
      setIsTestingApis(true);
      try {
        const res = await verifyGoogleIntegrationsStatus(explicitToken ?? token);
        setDiagnostics(res);
      } finally {
        setIsTestingApis(false);
      }
    },
    [token]
  );

  useEffect(() => {
    if (showHelpModal) {
      void runDiagnostics(token);
    }
  }, [showHelpModal, token, runDiagnostics]);

  const handleSignIn = async () => {
    try {
      setIsLoading(true);
      setErrorMessage(null);
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setToken(res.accessToken);
        onAuthChange?.(res.user, res.accessToken);
        if (showHelpModal) {
          void runDiagnostics(res.accessToken);
        }
      }
    } catch (err: any) {
      console.error('Falha no login Google:', err);
      const msg = err?.message || 'Não foi possível conectar a conta Google.';
      setErrorMessage(msg);
      setShowHelpModal(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      setIsLoading(true);
      await logout();
      setUser(null);
      setToken(null);
      setDiagnostics(null);
      onAuthChange?.(null, null);
    } catch (err: any) {
      console.error('Falha ao desconectar:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';

  const renderDiagnosticsModal = () => {
    if (!showHelpModal || typeof document === 'undefined') return null;

    return createPortal(
      <div
        className="fixed inset-0 z-[100000] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-xs animate-in fade-in"
        onClick={(e) => {
          if (e.target === e.currentTarget) setShowHelpModal(false);
        }}
      >
        <div
          className={`w-full max-w-2xl rounded-2xl border p-5 sm:p-6 shadow-2xl max-h-[90dvh] overflow-y-auto ${
            isAstral
              ? 'astral-surface bg-[#1B1B1B] border-[#A8A9AD]/20 text-[#E6E8E6]'
              : isDark
              ? 'bg-[#262626] border-[#4A4A4A] text-white'
              : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
          }`}
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#4A4A4A]/40">
            <h3 className="font-bold text-base flex items-center gap-2 text-[#FC6E20]">
              <Wrench className="w-5 h-5" />
              <span>Diagnóstico das APIs Google & Conta Google</span>
            </h3>
            <button
              onClick={() => setShowHelpModal(false)}
              className="p-1.5 rounded-lg hover:bg-slate-500/20 cursor-pointer"
              aria-label="Fechar diagnóstico Google"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-4 space-y-4 text-xs leading-relaxed">
            {errorMessage && (
              <div className="p-3 rounded-xl border border-rose-500/50 bg-rose-500/15 text-rose-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-rose-300">Último erro ao conectar Conta Google:</p>
                  <p className="mt-0.5">{errorMessage}</p>
                </div>
              </div>
            )}

            <div
              className={`p-3 rounded-xl border ${
                isDark ? 'bg-slate-900/60 border-slate-700 text-slate-200' : 'bg-[#FFF8F2] border-[#F0D5C0] text-slate-700'
              }`}
            >
              <p className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Sobre banco de dados e nuvem:</span>
              </p>
              <p className="mt-1 opacity-90">
                As APIs do <strong>Google Sheets</strong>, <strong>Google Drive</strong>, <strong>Google Agenda</strong> e <strong>Google Tasks</strong> não dependem do banco Firestore — elas se comunicam direto do seu navegador com os servidores do Google usando o token da sua conta.
              </p>
            </div>

            {/* Live Diagnostics Checklist */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold uppercase tracking-wider text-[11px] opacity-80">
                  Status em Tempo Real das 4 APIs Autorizadas:
                </p>
                <div className="flex items-center gap-2">
                  {!token ? (
                    <button
                      onClick={handleSignIn}
                      disabled={isLoading}
                      className="px-3 py-1 rounded-lg bg-[#FC6E20] hover:bg-[#E45B10] text-white font-bold cursor-pointer"
                    >
                      {isLoading ? 'Conectando...' : 'Conectar Google'}
                    </button>
                  ) : (
                    <button
                      onClick={() => void runDiagnostics(token)}
                      disabled={isTestingApis}
                      className="px-2.5 py-1 rounded-lg border border-slate-500/50 hover:bg-slate-500/20 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className={`w-3 h-3 ${isTestingApis ? 'animate-spin' : ''}`} />
                      <span>{isTestingApis ? 'Testando...' : 'Testar Novamente'}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                {(diagnostics || []).map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                      item.ok
                        ? isDark
                          ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                          : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : isDark
                        ? 'bg-amber-500/10 border-amber-500/35 text-amber-200'
                        : 'bg-amber-50 border-amber-300 text-amber-900'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-bold flex items-center gap-1.5">
                        {item.ok ? (
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        )}
                        <span>{item.label}</span>
                      </p>
                      <p className="text-[11px] opacity-90 mt-0.5 break-words">{item.detail}</p>
                    </div>
                    {!item.ok && item.enableApiUrl && (
                      <a
                        href={item.enableApiUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-[#FC6E20] hover:bg-[#E45B10] text-white font-bold text-[11px] inline-flex items-center gap-1 shrink-0"
                      >
                        <span>Ativar no Google Cloud</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Troubleshooting Google Cloud / Firebase */}
            <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 space-y-2">
              <p className="font-bold text-amber-400">Se o login ou as APIs estiverem bloqueadas no Google Cloud:</p>
              <ol className="list-decimal pl-4 space-y-1 opacity-90">
                <li>
                  <strong>Usuários de Teste (OAuth):</strong> em <em>Tela de consentimento OAuth</em>, adicione seu e-mail em <strong>Test Users</strong>.
                </li>
                <li>
                  <strong>Domínio Autorizado (Firebase Auth):</strong> em <em>Authentication → Settings → Authorized domains</em>, confirme se <code className="font-mono font-bold">{currentHost}</code> está listado.
                </li>
                <li>
                  <strong>APIs Ativadas:</strong> ative <em>Google Sheets API</em>, <em>Google Drive API</em>, <em>Google Calendar API</em> e <em>Google Tasks API</em> no projeto <code className="font-mono">{projectId}</code>.
                </li>
                <li>
                  <strong>Popups:</strong> ao clicar em <strong>Conectar Google</strong>, marque todas as caixas de permissão na tela do Google.
                </li>
              </ol>
            </div>

            <div className="pt-1 flex flex-col sm:flex-row gap-2">
              <a
                href={`https://console.cloud.google.com/apis/credentials/consent?project=${projectId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2.5 px-3 rounded-xl bg-[#FC6E20] hover:bg-[#E45B10] text-white font-bold text-center shadow-md transition-all inline-flex items-center justify-center gap-1.5"
              >
                <span>Tela de Consentimento OAuth</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <a
                href={`https://console.firebase.google.com/project/${projectId}/authentication/settings`}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex-1 py-2.5 px-3 rounded-xl border font-bold text-center inline-flex items-center justify-center gap-1.5 ${
                  isDark ? 'border-slate-600 text-slate-200 hover:bg-slate-700/40' : 'border-slate-300 text-slate-800 hover:bg-slate-100'
                }`}
              >
                <span>Domínios no Firebase Auth</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                onClick={() => setShowHelpModal(false)}
                className={`py-2.5 px-4 rounded-xl border font-bold cursor-pointer ${
                  isDark ? 'border-[#4A4A4A] text-slate-300 hover:text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      </div>,
      document.body
    );
  };

  // Se já está conectado com a Conta Google E com token ativo na sessão
  if (user && token) {
    return (
      <div className="flex items-center gap-1.5">
        <div
          className={`flex items-center gap-2 px-2.5 py-1 rounded-xl border text-xs ${
            isDark
              ? 'bg-[#262626] border-emerald-500/40 text-emerald-400'
              : 'bg-emerald-50 border-emerald-300 text-emerald-700'
          }`}
        >
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Usuário'}
              className="w-5 h-5 rounded-full border border-emerald-400"
            />
          ) : (
            <span className="w-5 h-5 rounded-full bg-emerald-500 text-white font-bold flex items-center justify-center text-[10px]">
              {(user.displayName || user.email || 'G').charAt(0).toUpperCase()}
            </span>
          )}
          <div className="flex flex-col text-left">
            <span className="font-bold text-[11px] leading-tight truncate max-w-[110px] sm:max-w-[140px]">
              {user.displayName?.split(' ')[0] || user.email}
            </span>
            <span className="text-[9px] flex items-center gap-1 opacity-90 text-emerald-600 dark:text-emerald-300">
              <CheckCircle className="w-2.5 h-2.5" />
              <span>Google Ativo</span>
            </span>
          </div>
        </div>

        <button
          onClick={() => setShowHelpModal(true)}
          className={`p-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
            isDark
              ? 'bg-[#323232] hover:bg-[#3D3D3D] border-[#4A4A4A] text-amber-400'
              : 'bg-[#FFF8F2] hover:bg-[#FFE7D0] border-[#F0D5C0] text-amber-600'
          }`}
          title="Diagnosticar e testar APIs Google (Sheets, Drive, Agenda, Tasks)"
          aria-label="Diagnosticar APIs Google"
        >
          <Wrench className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={handleSignOut}
          disabled={isLoading}
          className={`p-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
            isDark
              ? 'bg-[#323232] hover:bg-[#3D3D3D] border-[#4A4A4A] text-[#A3968A] hover:text-rose-400'
              : 'bg-[#FFF8F2] hover:bg-[#FFE7D0] border-[#F0D5C0] text-[#5A524C] hover:text-rose-600'
          }`}
          title="Desconectar Conta Google"
          aria-label="Desconectar Conta Google"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>

        {renderDiagnosticsModal()}
      </div>
    );
  }

  // Se NÃO está conectado (ou o token em memória expirou ao recarregar): Botão oficial do Google + Diagnóstico
  return (
    <div className="flex items-center gap-1.5">
      <button
        onClick={handleSignIn}
        disabled={isLoading}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border font-bold text-xs shadow-xs transition-all cursor-pointer hover:scale-102 ${
          isDark
            ? 'bg-[#323232] hover:bg-[#3D3D3D] border-[#4A4A4A] text-white'
            : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-800'
        } ${isLoading ? 'opacity-60 pointer-events-none' : ''}`}
        title="Conectar sua conta Google para sincronizar Sheets, Agenda, Tasks e Drive"
      >
        {isLoading ? (
          <RefreshCw className="w-4 h-4 animate-spin text-[#FC6E20]" />
        ) : (
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48">
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
            />
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
            />
            <path
              fill="#FBBC05"
              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
            />
          </svg>
        )}
        <span className="truncate">Conectar Google</span>
      </button>

      {/* Botão de Diagnóstico / Ajuda se der erro ou Acesso Bloqueado */}
      <button
        onClick={() => setShowHelpModal(true)}
        className={`p-1.5 rounded-lg border cursor-pointer ${
          errorMessage
            ? 'border-rose-500/60 bg-rose-500/15 text-rose-400'
            : 'border-transparent text-amber-500 hover:bg-amber-500/10'
        }`}
        title={errorMessage || 'Diagnóstico das APIs Google e solução de problemas'}
        aria-label="Abrir diagnóstico das APIs Google"
      >
        <AlertCircle className="w-4 h-4" />
      </button>

      {renderDiagnosticsModal()}
    </div>
  );
};
