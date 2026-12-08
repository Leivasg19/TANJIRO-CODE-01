import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
  Download, 
  Smartphone, 
  Laptop, 
  Apple, 
  Check, 
  X, 
  Copy, 
  Sparkles,
  ExternalLink,
  QrCode as QrCodeIcon,
  ShieldCheck,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
import QRCode from 'qrcode';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { AppTheme } from '../types';
import { getPublishedAppUrl, copyTextWithFallback } from '../utils/appUrl';

interface PWAInstallButtonProps {
  theme?: AppTheme;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ theme = 'light' }) => {
  const isAstral = theme === 'astral';
  const isYellow = theme === 'yellow';
  const isDark = theme === 'dark' || isYellow || isAstral;
  const { isInstallable, isInstalled, isAndroid, isWindows, isIOS, install } = usePWAInstall();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeDeviceTab, setActiveDeviceTab] = useState<'android' | 'windows' | 'ios'>('android');
  const [copiedLink, setCopiedLink] = useState(false);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');

  const directAppUrl = getPublishedAppUrl();

  useEffect(() => {
    if (isAndroid) setActiveDeviceTab('android');
    else if (isWindows) setActiveDeviceTab('windows');
    else if (isIOS) setActiveDeviceTab('ios');
  }, [isAndroid, isWindows, isIOS]);

  useEffect(() => {
    if (isModalOpen) {
      QRCode.toDataURL(directAppUrl, {
        width: 200,
        margin: 2,
        color: {
          dark: '#192230',
          light: '#FFFFFF',
        },
      })
        .then((url) => setQrCodeDataUrl(url))
        .catch((err) => console.error('Erro ao gerar QRCode', err));
    }
  }, [isModalOpen, directAppUrl]);

  // Bloquear o scroll do body enquanto o modal estiver aberto e restaurar ao fechar
  useEffect(() => {
    if (!isModalOpen || typeof document === 'undefined') return;

    const originalOverflow = document.body.style.overflow;
    const originalTouchAction = document.body.style.touchAction;
    document.body.style.overflow = 'hidden';
    document.body.style.touchAction = 'none';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.touchAction = originalTouchAction;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isModalOpen]);

  const handleButtonClick = () => {
    setIsModalOpen(true);
  };

  const handleCopyLink = async () => {
    const ok = await copyTextWithFallback(directAppUrl);
    if (ok) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  return (
    <>
      {/* Trigger Button in Header */}
      {isInstalled ? (
        <div 
          className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border ${
            isDark 
              ? 'bg-[#192230] border-emerald-500/40 text-emerald-400' 
              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
          }`}
          title="O Tanjiro já está instalado como app no seu dispositivo!"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>App Instalado</span>
        </div>
      ) : (
        <button
          onClick={handleButtonClick}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border whitespace-nowrap shrink-0 ${
            isAstral
              ? 'bg-[#1B1B1B] hover:bg-[#232732] text-[#E6E8E6] border-[#A8A9AD]/20'
              : isYellow
              ? 'bg-[#ffcd00] hover:bg-[#e6b800] text-[#192230] border-[#ffcd00] shadow-xs'
              : 'bg-[#FC6E20] hover:bg-[#E45B10] text-white border-[#FC6E20] shadow-xs'
          }`}
          title="Instale o Tanjiro no seu Android ou Windows como aplicativo nativo"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Instalar App</span>
          <span className="hidden md:inline-block text-[10px] px-1.5 py-0.2 rounded-md bg-white/20 font-mono">
            Android / PC
          </span>
        </button>
      )}

      {/* Installation Guide Modal — Renderizado em portal na raiz do <body> para sobrepor qualquer stacking context */}
      {isModalOpen && typeof document !== 'undefined' && createPortal(
        <div 
          className="fixed inset-0 top-0 left-0 right-0 bottom-0 w-screen h-[100dvh] min-h-[100dvh] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto animate-fade-in"
          style={{ 
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100dvh',
            zIndex: 999999 
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsModalOpen(false);
            }
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Instalar Tanjiro no seu Dispositivo"
        >
          <div 
            className={`relative w-full max-w-[calc(100vw-32px)] sm:max-w-xl max-h-[90dvh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden my-auto ${
              isAstral
                ? 'astral-surface bg-[#1B1B1B] border-[#A8A9AD]/20 text-[#E6E8E6]'
                : isYellow 
                ? 'bg-[#192230] border-[#3d474e] text-white' 
                : isDark 
                ? 'bg-[#262626] border-[#4A4A4A] text-white' 
                : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
            }`}
            style={{ 
              maxHeight: '90dvh',
              maxWidth: 'calc(100vw - 32px)',
              zIndex: 1000000 
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header (Always Visible at Top) */}
            <div className={`p-4 sm:p-5 border-b shrink-0 flex items-center justify-between ${
              isAstral ? 'astral-well border-[#A8A9AD]/18 bg-[#0A122A]' : isYellow ? 'border-[#3d474e] bg-[#192230]' : isDark ? 'border-white/10 bg-[#262626]' : 'border-black/10 bg-[#FFF8F2]'
            }`}>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                  isAstral ? 'bg-[#24476C]/40 text-[#E6E8E6]' : isYellow ? 'bg-[#ffcd00]/20 text-[#ffcd00]' : 'bg-[#FC6E20]/20 text-[#FC6E20]'
                }`}>
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${
                      isYellow ? 'text-[#ffcd00]' : 'text-[#FC6E20]'
                    }`}>
                      PWA • Aplicativo Standalone
                    </span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded font-semibold ${
                      isDark ? 'bg-black/30 text-emerald-400' : 'bg-emerald-50 text-emerald-700'
                    }`}>
                      WebAPK Oficial
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-black leading-tight">
                    Instalar Tanjiro no seu Dispositivo
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl opacity-70 hover:opacity-100 hover:bg-white/10 cursor-pointer transition-colors shrink-0"
                title="Fechar"
                aria-label="Fechar modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Content Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4">
              
              {/* Direct 1-Click Install Button if supported by current browser */}
              {isInstallable && (
                <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                  isYellow 
                    ? 'bg-[#ffcd00]/15 border-[#ffcd00]/50' 
                    : 'bg-[#FC6E20]/15 border-[#FC6E20]/40'
                }`}>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Sparkles className={`w-4 h-4 ${isYellow ? 'text-[#ffcd00]' : 'text-[#FC6E20]'}`} />
                      <span className={`text-xs font-bold ${isYellow ? 'text-[#ffcd00]' : 'text-[#FC6E20]'}`}>
                        Instalação em 1 Toque Disponível!
                      </span>
                    </div>
                    <span className={`text-[11px] block mt-0.5 ${isDark ? 'text-slate-300' : 'text-[#5A524C]'}`}>
                      Seu navegador suporta instalação direta para a tela inicial e gaveta de apps.
                    </span>
                  </div>
                  <button
                    onClick={async () => {
                      const res = await install();
                      if (res) setIsModalOpen(false);
                    }}
                    className={`w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-transform hover:scale-102 shrink-0 shadow-md ${
                      isYellow 
                        ? 'bg-[#ffcd00] hover:bg-[#e6b800] text-[#192230]' 
                        : 'bg-[#FC6E20] hover:bg-[#E45B10] text-white'
                    }`}
                  >
                    📲 Instalar Tanjiro Agora
                  </button>
                </div>
              )}

              {/* OS Tabs */}
              <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-black/20 dark:bg-black/40">
                <button
                  onClick={() => setActiveDeviceTab('android')}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeDeviceTab === 'android'
                      ? isYellow ? 'bg-[#ffcd00] text-[#192230] shadow-xs' : 'bg-[#FC6E20] text-white shadow-xs'
                      : isDark ? 'text-slate-300 hover:text-white' : 'text-[#5A524C] hover:text-[#1B1B1B]'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Android (Celular)</span>
                </button>
                <button
                  onClick={() => setActiveDeviceTab('windows')}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeDeviceTab === 'windows'
                      ? isYellow ? 'bg-[#ffcd00] text-[#192230] shadow-xs' : 'bg-[#FC6E20] text-white shadow-xs'
                      : isDark ? 'text-slate-300 hover:text-white' : 'text-[#5A524C] hover:text-[#1B1B1B]'
                  }`}
                >
                  <Laptop className="w-3.5 h-3.5" />
                  <span>Windows (PC)</span>
                </button>
                <button
                  onClick={() => setActiveDeviceTab('ios')}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeDeviceTab === 'ios'
                      ? isYellow ? 'bg-[#ffcd00] text-[#192230] shadow-xs' : 'bg-[#FC6E20] text-white shadow-xs'
                      : isDark ? 'text-slate-300 hover:text-white' : 'text-[#5A524C] hover:text-[#1B1B1B]'
                  }`}
                >
                  <Apple className="w-3.5 h-3.5" />
                  <span>iPhone / iPad</span>
                </button>
              </div>

              {/* ANDROID INSTRUCTIONS */}
              {activeDeviceTab === 'android' && (
                <div className={`p-4 sm:p-5 rounded-2xl border space-y-4 ${
                  isYellow 
                    ? 'bg-[#2c2f38] border-[#3d474e]' 
                    : isDark 
                    ? 'bg-[#1B1B1B] border-[#4A4A4A]' 
                    : 'bg-[#FFF8F2] border-[#F0D5C0]'
                }`}>
                  {/* QR Code Section */}
                  <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-center gap-4 ${
                    isYellow 
                      ? 'bg-[#192230] border-[#3d474e]' 
                      : isDark 
                      ? 'bg-[#262626] border-[#4A4A4A]' 
                      : 'bg-white border-[#F0D5C0]'
                  }`}>
                    {qrCodeDataUrl ? (
                      <div className="bg-white p-2.5 rounded-2xl shadow-md shrink-0 flex items-center justify-center">
                        <img
                          src={qrCodeDataUrl}
                          alt="QR Code Tanjiro"
                          className="w-28 h-28 rounded-lg"
                        />
                      </div>
                    ) : (
                      <div className="w-28 h-28 bg-slate-800 rounded-2xl flex items-center justify-center shrink-0">
                        <QrCodeIcon className="w-8 h-8 text-slate-400 animate-spin" />
                      </div>
                    )}
                    <div className="text-center sm:text-left flex-1">
                      <div className={`flex items-center justify-center sm:justify-start gap-1.5 text-xs font-bold ${
                        isYellow ? 'text-[#ffcd00]' : 'text-[#FC6E20]'
                      }`}>
                        <QrCodeIcon className="w-4 h-4" />
                        <span>Abra a Câmera do Celular</span>
                      </div>
                      <p className={`text-xs mt-1 leading-relaxed ${isDark ? 'text-slate-200' : 'text-[#5A524C]'}`}>
                        Aponte a câmera do seu celular para este QR Code. Ele abrirá o link no <strong>Google Chrome</strong> ou <strong>Samsung Internet</strong>.
                      </p>
                      <div className="mt-2.5 space-y-2">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            readOnly
                            value={directAppUrl}
                            onClick={(e) => e.currentTarget.select()}
                            aria-label="Link URL publicado do Tanjiro"
                            className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-xl border text-[11px] font-mono select-all outline-none ${
                              isDark
                                ? 'bg-black/30 border-slate-600 text-slate-200'
                                : 'bg-slate-50 border-slate-300 text-slate-800'
                            }`}
                          />
                          <a
                            href={directAppUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 shrink-0 ${
                              isDark
                                ? 'border-slate-600 text-slate-200 hover:bg-slate-700/50'
                                : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                            }`}
                            title="Abrir link publicado em nova aba"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Abrir</span>
                          </a>
                        </div>
                        <button
                          onClick={handleCopyLink}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                            copiedLink
                              ? 'bg-emerald-500 text-white border-emerald-500'
                              : isYellow
                              ? 'bg-[#ffcd00]/20 text-[#ffcd00] border-[#ffcd00]/40'
                              : 'bg-[#FC6E20]/20 text-[#FC6E20] border-[#FC6E20]/40'
                          }`}
                        >
                          {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedLink ? 'Link Publicado Copiado!' : 'Copiar Link Publicado'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Cache note */}
                  <div className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                    isDark ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-800'
                  }`}>
                    <Sparkles className="w-4 h-4 shrink-0 text-amber-500 mt-0.5" />
                    <p className="text-[11px] leading-relaxed">
                      <strong>Dica Importante:</strong> Se você já tinha criado um atalho antigo antes que abria como página web, segure o dedo no ícone antigo na tela inicial do celular e toque em <strong>Desinstalar</strong>. Em seguida, instale seguindo os passos abaixo para que ele vire um <strong>aplicativo de verdade</strong> sem barra de navegador!
                    </p>
                  </div>

                  {/* Step-by-Step Instructions */}
                  <div className="space-y-3 pt-1">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Como transformar em App Real no Android (Passo a Passo):
                    </h4>

                    <div className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-black shrink-0 mt-0.5">
                        1
                      </span>
                      <div>
                        <p className="text-xs font-bold leading-relaxed">
                          Abra o link no <strong>Google Chrome</strong> do seu celular Android.
                        </p>
                        <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          Você pode escanear o QR Code acima ou colar o link copiado no Chrome.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-black shrink-0 mt-0.5">
                        2
                      </span>
                      <div>
                        <p className="text-xs font-bold leading-relaxed">
                          Toque no menu de <strong>três pontinhos (⋮)</strong> no canto superior direito do Chrome.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-black shrink-0 mt-0.5">
                        3
                      </span>
                      <div>
                        <p className="text-xs font-bold leading-relaxed text-emerald-400">
                          Selecione "Instalar aplicativo" (ou "Adicionar à tela inicial").
                        </p>
                        <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          O Android irá gerar o pacote de app (WebAPK) exclusivo do Tanjiro.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-black shrink-0 mt-0.5">
                        4
                      </span>
                      <div>
                        <p className="text-xs font-bold leading-relaxed">
                          Toque em <strong>"Instalar"</strong> para confirmar.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Result banner */}
                  <div className={`p-3 rounded-xl border flex items-center gap-2.5 ${
                    isDark ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  }`}>
                    <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
                    <p className="text-[11px] font-medium leading-relaxed">
                      <strong>Pronto!</strong> O Tanjiro ganhará o ícone oficial na gaveta de aplicativos do celular e abrirá em tela cheia como qualquer app da Play Store, sincronizando dados em tempo real com seu notebook!
                    </p>
                  </div>
                </div>
              )}

              {/* WINDOWS INSTRUCTIONS */}
              {activeDeviceTab === 'windows' && (
                <div className={`p-4 sm:p-5 rounded-2xl border space-y-3.5 ${
                  isYellow 
                    ? 'bg-[#2c2f38] border-[#3d474e]' 
                    : isDark 
                    ? 'bg-[#1B1B1B] border-[#4A4A4A]' 
                    : 'bg-[#FFF8F2] border-[#F0D5C0]'
                }`}>
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-sky-500/20 text-sky-400 flex items-center justify-center text-xs font-black shrink-0 mt-0.5">
                      1
                    </span>
                    <p className="text-xs font-medium leading-relaxed">
                      No <strong>Google Chrome</strong> ou <strong>Microsoft Edge</strong> no seu computador.
                    </p>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-sky-500/20 text-sky-400 flex items-center justify-center text-xs font-black shrink-0 mt-0.5">
                      2
                    </span>
                    <p className="text-xs font-medium leading-relaxed">
                      Na barra de endereços (ao lado do ícone de favoritos), clique no botão de <strong>instalar aplicativo (ícone de monitor com seta)</strong>.
                    </p>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-sky-500/20 text-sky-400 flex items-center justify-center text-xs font-black shrink-0 mt-0.5">
                      3
                    </span>
                    <p className="text-xs font-medium leading-relaxed">
                      Ou clique nos <strong>três pontinhos (...)</strong> &gt; <strong>Salvar e compartilhar</strong> &gt; <strong>Instalar Tanjiro</strong>.
                    </p>
                  </div>

                  <div className={`mt-2 p-3 rounded-xl border text-xs flex items-center gap-2 ${
                    isDark ? 'border-white/10 text-slate-300 bg-white/5' : 'border-black/10 text-slate-700 bg-black/5'
                  }`}>
                    <Sparkles className="w-4 h-4 shrink-0 text-[#FC6E20]" />
                    <span>Ele terá janela própria e atalho no Menu Iniciar e Barra de Tarefas!</span>
                  </div>
                </div>
              )}

              {/* IOS INSTRUCTIONS */}
              {activeDeviceTab === 'ios' && (
                <div className={`p-4 sm:p-5 rounded-2xl border space-y-3.5 ${
                  isYellow 
                    ? 'bg-[#2c2f38] border-[#3d474e]' 
                    : isDark 
                    ? 'bg-[#1B1B1B] border-[#4A4A4A]' 
                    : 'bg-[#FFF8F2] border-[#F0D5C0]'
                }`}>
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-sky-500/20 text-sky-400 flex items-center justify-center text-xs font-black shrink-0 mt-0.5">
                      1
                    </span>
                    <p className="text-xs font-medium leading-relaxed">
                      Abra o link no navegador <strong>Safari</strong> do iPhone.
                    </p>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-sky-500/20 text-sky-400 flex items-center justify-center text-xs font-black shrink-0 mt-0.5">
                      2
                    </span>
                    <p className="text-xs font-medium leading-relaxed">
                      Toque no botão de <strong>Compartilhar</strong> (quadrado com seta para cima na barra inferior).
                    </p>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-sky-500/20 text-sky-400 flex items-center justify-center text-xs font-black shrink-0 mt-0.5">
                      3
                    </span>
                    <p className="text-xs font-medium leading-relaxed">
                      Role para baixo e toque em <strong>"Adicionar à Tela de Início"</strong>.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className={`p-4 border-t shrink-0 flex flex-col sm:flex-row items-center justify-between gap-3 ${
              isAstral ? 'astral-well border-[#A8A9AD]/18 bg-[#0A122A]' : isYellow ? 'border-[#3d474e] bg-[#192230]' : isDark ? 'border-white/10 bg-[#262626]' : 'border-black/10 bg-[#FFF8F2]'
            }`}>
              <button
                onClick={handleCopyLink}
                className={`w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                  copiedLink
                    ? 'bg-emerald-500 text-white border-emerald-500'
                    : isAstral
                    ? 'astral-surface bg-[#1B1B1B] hover:bg-[#232732] text-[#E6E8E6] border-[#A8A9AD]/20'
                    : isYellow
                    ? 'bg-[#2c2f38] hover:bg-[#3d474e] text-white border-[#3d474e]'
                    : isDark 
                    ? 'bg-[#1B1B1B] hover:bg-[#262626] text-[#FFE7D0] border-[#4A4A4A]' 
                    : 'bg-[#FFF8F2] hover:bg-[#FFE7D0] text-[#1B1B1B] border-[#F0D5C0]'
                }`}
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Link Copiado!' : 'Copiar Link do Aplicativo'}</span>
              </button>

              <button
                onClick={() => setIsModalOpen(false)}
                className={`w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                  isAstral
                    ? 'bg-[#24476C] hover:bg-[#2E5885] text-[#E6E8E6]'
                    : isYellow
                    ? 'bg-[#ffcd00] hover:bg-[#e6b800] text-[#192230]'
                    : 'bg-[#FC6E20] hover:bg-[#E45B10] text-white'
                }`}
              >
                Entendi
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};
