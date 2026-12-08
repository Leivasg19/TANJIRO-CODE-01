import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Smartphone,
  Laptop,
  RefreshCw,
  CheckCircle2,
  Trash2,
  X,
  FileSpreadsheet,
  Sparkles,
  Edit2,
  Check,
  Copy,
  ExternalLink,
  AlertTriangle,
  UploadCloud,
  DownloadCloud,
  LogIn,
} from 'lucide-react';
import QRCode from 'qrcode';
import {
  getDeviceInfo,
  getDeviceId,
  setCustomDeviceName,
  getCustomDeviceName,
  getDeviceTypeLabel,
  markCurrentDevice,
  formatDeviceSerialId,
  resolveDeviceModelInfo,
  SPREADSHEET_TITLE,
  type ConnectedDevice,
} from '../services/sheetsSyncService.js';
import { AppTheme } from '../types';
import { getPublishedAppUrl, copyTextWithFallback } from '../utils/appUrl';

interface ConnectedDevicesModalProps {
  isOpen: boolean;
  onClose: () => void;
  devices: ConnectedDevice[];
  isGoogleConnected: boolean;
  onGoogleSignIn: () => Promise<void>;
  onPullFromSheets: () => Promise<void>;
  onRequestPushToSheets: () => void;
  onRemoveDevice: (device: ConnectedDevice) => Promise<void>;
  onRenameDevice: (device: ConnectedDevice, newName: string) => Promise<void>;
  isSyncing: boolean;
  lastSyncTime?: Date | null;
  spreadsheetUrl?: string | null;
  hasPendingChanges?: boolean;
  syncError?: string | null;
  theme?: AppTheme;
}

export const ConnectedDevicesModal: React.FC<ConnectedDevicesModalProps> = ({
  isOpen,
  onClose,
  devices,
  isGoogleConnected,
  onGoogleSignIn,
  onPullFromSheets,
  onRequestPushToSheets,
  onRemoveDevice,
  onRenameDevice,
  isSyncing,
  lastSyncTime,
  spreadsheetUrl,
  hasPendingChanges = false,
  syncError,
  theme = 'light',
}) => {
  const isAstral = theme === 'astral';
  const isYellow = theme === 'yellow';
  const isDark = theme === 'dark' || isYellow || isAstral;

  const [editingDeviceId, setEditingDeviceId] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState<string>('');
  const [pendingCloudRename, setPendingCloudRename] = useState<{
    device: ConnectedDevice;
    newName: string;
  } | null>(null);
  const [isSavingRename, setIsSavingRename] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [mobileQrCodeUrl, setMobileQrCodeUrl] = useState<string>('');
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [devicePendingRemoval, setDevicePendingRemoval] = useState<ConnectedDevice | null>(null);
  const [isRemoving, setIsRemoving] = useState<boolean>(false);
  const [resolvedCurrentInfo, setResolvedCurrentInfo] = useState<ConnectedDevice>(() => getDeviceInfo());

  const currentDeviceId = getDeviceId();
  const currentInfo = resolvedCurrentInfo;

  const directAppUrl = getPublishedAppUrl();

  useEffect(() => {
    let active = true;
    if (isOpen) {
      setResolvedCurrentInfo(getDeviceInfo());
      resolveDeviceModelInfo()
        .then((info) => {
          if (active) setResolvedCurrentInfo(info);
        })
        .catch(() => {});

      setEditingDeviceId(null);
      setPendingCloudRename(null);
      setDevicePendingRemoval(null);

      QRCode.toDataURL(directAppUrl, {
        width: 160,
        margin: 1,
        color: {
          dark: '#111827',
          light: '#FFFFFF',
        },
      })
        .then((url) => {
          if (active) setMobileQrCodeUrl(url);
        })
        .catch((err) => console.error('Erro ao gerar QRCode do celular', err));
    }
    return () => {
      active = false;
    };
  }, [isOpen, directAppUrl]);

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen || typeof document === 'undefined') return null;

  // Garante que o aparelho atual sempre apareça com seu UUID local real ('leivas_device_id')
  // e marca 'ESTE APARELHO' EXCLUSIVAMENTE quando device.id === currentDeviceId.
  const hasCurrentInRemote = devices.some((d) => d.id === currentDeviceId);
  const combinedDevices: ConnectedDevice[] = hasCurrentInRemote
    ? devices.map((d) =>
        d.id === currentDeviceId
          ? {
              ...d,
              serialCode: d.serialCode || formatDeviceSerialId(d.id),
              name: getCustomDeviceName() || d.name || currentInfo.name,
              deviceType: currentInfo.deviceType,
              platform: currentInfo.deviceType,
              userAgentSummary: currentInfo.userAgentSummary,
              registeredInSheet: true,
            }
          : {
              ...d,
              serialCode: d.serialCode || formatDeviceSerialId(d.id),
              registeredInSheet: true,
            }
      )
    : [
        {
          ...currentInfo,
          id: currentDeviceId,
          serialCode: formatDeviceSerialId(currentDeviceId),
          registeredInSheet: false,
        },
        ...devices.map((d) => ({
          ...d,
          serialCode: d.serialCode || formatDeviceSerialId(d.id),
          registeredInSheet: true,
        })),
      ];

  const displayDevices = markCurrentDevice(combinedDevices, currentDeviceId);

  const startEditingDevice = (device: ConnectedDevice) => {
    setPendingCloudRename(null);
    setDevicePendingRemoval(null);
    setEditingDeviceId(device.id);
    setNameInput(device.name || '');
  };

  const handleSubmitRename = (device: ConnectedDevice) => {
    const cleanName = nameInput.trim();
    if (!cleanName || cleanName === device.name) {
      setEditingDeviceId(null);
      return;
    }

    if (isGoogleConnected && (device.registeredInSheet || device.id === currentDeviceId)) {
      setEditingDeviceId(null);
      setPendingCloudRename({ device, newName: cleanName });
      return;
    }

    if (device.id === currentDeviceId) {
      setCustomDeviceName(cleanName);
      setResolvedCurrentInfo(getDeviceInfo());
      setEditingDeviceId(null);
      setFeedbackMessage(
        'Nome atualizado localmente! Conecte sua Conta Google para salvar na nuvem.'
      );
      setTimeout(() => setFeedbackMessage(null), 3500);
      return;
    }

    setEditingDeviceId(null);
    setFeedbackMessage('Conecte sua Conta Google para editar e salvar o nome de outro aparelho na nuvem.');
    setTimeout(() => setFeedbackMessage(null), 3500);
  };

  const handleConfirmCloudRename = async () => {
    if (!pendingCloudRename) return;
    const { device, newName } = pendingCloudRename;
    setIsSavingRename(true);
    try {
      await onRenameDevice(device, newName);
      if (device.id === currentDeviceId) {
        setResolvedCurrentInfo(getDeviceInfo());
      }
      setPendingCloudRename(null);
      setFeedbackMessage(`Nome "${newName}" salvo no Google Sheets!`);
      setTimeout(() => setFeedbackMessage(null), 3500);
    } finally {
      setIsSavingRename(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (!devicePendingRemoval) return;
    setIsRemoving(true);
    try {
      await onRemoveDevice(devicePendingRemoval);
      setFeedbackMessage(`Dispositivo "${devicePendingRemoval.name}" removido da planilha.`);
      setTimeout(() => setFeedbackMessage(null), 3500);
      setDevicePendingRemoval(null);
    } finally {
      setIsRemoving(false);
    }
  };

  const handleCopyLink = async () => {
    const ok = await copyTextWithFallback(directAppUrl);
    if (ok) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const formatUpdatedAt = (isoString?: string) => {
    if (!isoString) return 'Sem registro';
    const ms = Date.parse(isoString);
    if (!Number.isFinite(ms)) return 'Sem registro';
    const diffSec = Math.floor((Date.now() - ms) / 1000);
    const diffMin = Math.floor(diffSec / 60);

    if (diffSec < 45) return 'Atualizado agora';
    if (diffMin < 60) return `Atualizado há ${diffMin} min`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `Atualizado há ${diffHours}h`;
    return new Date(ms).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full max-w-2xl rounded-3xl border p-5 sm:p-6 shadow-2xl flex flex-col max-h-[90dvh] ${
          isAstral
            ? 'astral-surface bg-[#1B1B1B] border-[#A8A9AD]/20 text-[#E6E8E6]'
            : isYellow
            ? 'bg-[#192230] border-[#3d474e] text-white'
            : isDark
            ? 'bg-[#262626] border-[#4A4A4A] text-white'
            : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-700/40">
          <div className="flex items-center gap-3">
            <div
              className={`p-2.5 rounded-2xl ${
                isAstral
                  ? 'bg-[#24476C]/40 text-[#E6E8E6]'
                  : isYellow
                  ? 'bg-[#ffcd00]/20 text-[#ffcd00]'
                  : 'bg-[#FC6E20]/20 text-[#FC6E20]'
              }`}
            >
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-base leading-tight">Dispositivos & Sincronização Google Sheets</h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    isGoogleConnected
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                      : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                  }`}
                >
                  {isGoogleConnected ? 'Google Sheets Ativo' : 'Aguardando Login Google'}
                </span>
              </div>
              <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-300' : 'text-[#6B5E52]'}`}>
                Notebook e celular compartilham a mesma base real na sua planilha do Google Drive.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-500/20 cursor-pointer"
            aria-label="Fechar modal de dispositivos"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback / Error banners */}
        {feedbackMessage && (
          <div className="mt-3 p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{feedbackMessage}</span>
          </div>
        )}

        {syncError && (
          <div className="mt-3 p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{syncError}</span>
          </div>
        )}

        {/* Confirmation Dialog for Renaming a Device in Google Sheets */}
        {pendingCloudRename && (
          <div className="mt-3 p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/50 text-xs space-y-2.5">
            <div className="flex items-start gap-2">
              <Edit2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-emerald-300">
                  Salvar novo nome "{pendingCloudRename.newName}" no Google Sheets?
                </p>
                <p className="opacity-85 mt-0.5">
                  O aparelho{' '}
                  <code className="font-mono font-bold">
                    {pendingCloudRename.device.serialCode || formatDeviceSerialId(pendingCloudRename.device.id)}
                  </code>{' '}
                  será atualizado de "{pendingCloudRename.device.name}" para "{pendingCloudRename.newName}" na aba{' '}
                  <strong>Dispositivos</strong> da planilha "{SPREADSHEET_TITLE}".
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setPendingCloudRename(null)}
                disabled={isSavingRename}
                className="px-3 py-1.5 rounded-lg border border-slate-600 text-slate-200 hover:bg-slate-700/50 font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmCloudRename}
                disabled={isSavingRename}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isSavingRename ? 'Salvando...' : 'Confirmar e Salvar na Nuvem'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Confirmation Dialog for Removing a Device from Google Sheets */}
        {devicePendingRemoval && (
          <div className="mt-3 p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/50 text-xs space-y-2.5">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-rose-300">
                  Remover "{devicePendingRemoval.name}" do Google Sheets?
                </p>
                <p className="opacity-85 mt-0.5">
                  Essa ação vai excluir o registro ID{' '}
                  <code className="font-mono">
                    {devicePendingRemoval.serialCode || formatDeviceSerialId(devicePendingRemoval.id)}
                  </code>{' '}
                  da aba <strong>Dispositivos</strong> da sua planilha "{SPREADSHEET_TITLE}".
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setDevicePendingRemoval(null)}
                disabled={isRemoving}
                className="px-3 py-1.5 rounded-lg border border-slate-600 text-slate-200 hover:bg-slate-700/50 font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmRemove}
                disabled={isRemoving}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isRemoving ? 'Removendo...' : 'Confirmar Remoção'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Google Sheets Sync Status Banner */}
        <div
          className={`mt-4 p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
            isGoogleConnected
              ? isDark
                ? 'bg-slate-900/60 border-emerald-500/40 text-slate-200'
                : 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : isDark
              ? 'bg-amber-500/10 border-amber-500/40 text-amber-200'
              : 'bg-amber-50 border-amber-300 text-amber-900'
          }`}
        >
          <div>
            {isGoogleConnected ? (
              <>
                <p className="font-bold text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Base compartilhada: {SPREADSHEET_TITLE}</span>
                </p>
                <div className="flex items-center gap-2 flex-wrap mt-1 text-[11px] opacity-85">
                  <span>
                    {lastSyncTime
                      ? `Última leitura: ${lastSyncTime.toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}`
                      : 'Pronto para sincronizar'}
                  </span>
                  {spreadsheetUrl && (
                    <>
                      <span>•</span>
                      <a
                        href={spreadsheetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 underline hover:opacity-100 font-semibold"
                      >
                        <span>Abrir Planilha</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </>
                  )}
                </div>
              </>
            ) : (
              <>
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Conecte sua Conta Google neste aparelho</span>
                </p>
                <p className="text-[11px] opacity-85 mt-0.5">
                  Entre com a mesma Conta Google no notebook e no celular para ler e gravar na mesma planilha compartilhada.
                </p>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {!isGoogleConnected ? (
              <button
                onClick={onGoogleSignIn}
                className="px-3.5 py-2 rounded-xl bg-[#FC6E20] hover:bg-[#E45B10] text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Conectar Google</span>
              </button>
            ) : (
              <>
                <button
                  onClick={onPullFromSheets}
                  disabled={isSyncing}
                  className={`px-3 py-1.5 rounded-xl border font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    isDark
                      ? 'bg-[#323232] hover:bg-[#3D3D3D] text-[#FFE7D0] border-[#4A4A4A]'
                      : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300'
                  } ${isSyncing ? 'opacity-60 pointer-events-none' : ''}`}
                  title="Ler alterações mais recentes da planilha compartilhada"
                >
                  <DownloadCloud className={`w-3.5 h-3.5 ${isSyncing ? 'animate-pulse' : ''}`} />
                  <span>{isSyncing ? 'Lendo...' : 'Buscar do Sheets'}</span>
                </button>

                <button
                  onClick={onRequestPushToSheets}
                  disabled={isSyncing}
                  className={`px-3 py-1.5 rounded-xl border font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    hasPendingChanges
                      ? isYellow
                        ? 'bg-[#ffcd00] hover:bg-[#e6b800] text-[#192230] border-[#ffcd00]'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500'
                      : isDark
                      ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/40'
                      : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800 border-emerald-300'
                  } ${isSyncing ? 'opacity-60 pointer-events-none' : ''}`}
                  title="Gravar este aparelho e alterações locais no Google Sheets (com confirmação)"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>{hasPendingChanges ? 'Salvar Alterações no Sheets' : 'Registrar / Salvar'}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Registered Devices List (Dynamic, strictly matched by device.id === currentDeviceId) */}
        <div className="flex-1 overflow-y-auto mt-4 space-y-3 pr-1">
          <div className="flex items-center justify-between">
            <p className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-[#8E8277]'}`}>
              Aparelhos Cadastrados ({displayDevices.length}):
            </p>
            <span className="text-[10px] font-mono opacity-75">
              ID local: {formatDeviceSerialId(currentDeviceId)}
            </span>
          </div>

          {displayDevices.map((device) => {
            const isMobile = device.role === 'mobile' || device.deviceType.startsWith('mobile_');
            const isCurrent = device.isCurrent === true; // Estritamente device.id === currentDeviceId
            const isEditingThisDevice = editingDeviceId === device.id;
            const serialId = device.serialCode || formatDeviceSerialId(device.id);

            return (
              <div
                key={device.id}
                className={`p-4 rounded-2xl border transition-all ${
                  isCurrent
                    ? isYellow
                      ? 'bg-[#2c2f38] border-[#ffcd00] shadow-sm'
                      : 'bg-emerald-500/10 border-emerald-500/60 shadow-sm'
                    : isDark
                    ? 'bg-[#1e293b]/50 border-slate-700/60'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div
                      className={`p-3 rounded-2xl shrink-0 ${
                        isYellow ? 'bg-[#ffcd00]/20 text-[#ffcd00]' : 'bg-[#FC6E20]/20 text-[#FC6E20]'
                      }`}
                    >
                      {isMobile ? <Smartphone className="w-6 h-6" /> : <Laptop className="w-6 h-6" />}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        {isEditingThisDevice ? (
                          <div className="flex items-center gap-1.5 flex-wrap w-full sm:w-auto">
                            <input
                              type="text"
                              value={nameInput}
                              onChange={(e) => setNameInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSubmitRename(device);
                                if (e.key === 'Escape') setEditingDeviceId(null);
                              }}
                              placeholder={
                                isMobile
                                  ? 'Ex: Celular Motorola Moto G47 5G'
                                  : 'Ex: Notebook Dell Inspiron 15 3520'
                              }
                              aria-label="Nome/modelo do aparelho"
                              className={`px-2.5 py-1 rounded-lg border text-xs font-bold outline-none min-w-[200px] flex-1 sm:flex-initial ${
                                isDark
                                  ? 'bg-slate-900 border-slate-600 text-white'
                                  : 'bg-white border-slate-300 text-slate-900'
                              }`}
                              autoFocus
                            />
                            <button
                              onClick={() => handleSubmitRename(device)}
                              className="p-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white cursor-pointer"
                              title="Confirmar novo nome"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingDeviceId(null)}
                              className="p-1.5 rounded-lg bg-slate-600/40 hover:bg-slate-600/60 cursor-pointer"
                              title="Cancelar edição"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <h4 className="font-bold text-sm truncate">{device.name}</h4>
                            <button
                              onClick={() => startEditingDevice(device)}
                              className="p-1 rounded-md hover:bg-slate-500/20 opacity-75 hover:opacity-100 cursor-pointer"
                              title="Editar nome/modelo deste aparelho"
                              aria-label={`Editar nome de ${device.name}`}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}

                        {isCurrent && (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-emerald-500 text-white">
                            ESTE APARELHO
                          </span>
                        )}

                        <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-slate-500/20 text-slate-300">
                          {getDeviceTypeLabel(device.deviceType)}
                        </span>

                        {!device.registeredInSheet && (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-500/20 text-amber-300">
                            Pendente de salvar no Sheets
                          </span>
                        )}
                      </div>

                      <div className={`flex items-center gap-2 flex-wrap text-xs mt-1.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                        <span>{formatUpdatedAt(device.updatedAt)}</span>
                        {device.userAgentSummary && (
                          <>
                            <span>•</span>
                            <span>{device.userAgentSummary}</span>
                          </>
                        )}
                        <span>•</span>
                        <span
                          className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                            isDark
                              ? 'bg-slate-800/80 border-slate-700 text-slate-200'
                              : 'bg-white border-slate-300 text-slate-800'
                          }`}
                        >
                          ID: {serialId}
                        </span>
                      </div>
                    </div>
                  </div>

                  {device.registeredInSheet && isGoogleConnected && (
                    <button
                      onClick={() => setDevicePendingRemoval(device)}
                      className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 cursor-pointer shrink-0"
                      title="Desvincular este aparelho da planilha"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {/* Mobile Connection Helper / QR Code */}
          <div
            className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row items-center gap-3 ${
              isDark ? 'bg-slate-900/40 border-slate-700/60 text-slate-300' : 'bg-[#FFF8F2] border-[#F0D5C0] text-slate-700'
            }`}
          >
            {mobileQrCodeUrl && (
              <div className="p-1.5 bg-white rounded-xl shadow-xs shrink-0">
                <img src={mobileQrCodeUrl} alt="QR Code para abrir no celular" className="w-20 h-20 rounded-lg" />
              </div>
            )}
            <div className="flex-1 text-xs">
              <p className="font-bold flex items-center gap-1.5 text-amber-400">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Abrir no Celular e Sincronizar na Mesma Planilha:</span>
              </p>
              <p className="mt-0.5 text-[11px] opacity-85 leading-relaxed">
                Leia o QR Code no celular, conecte a mesma Conta Google e cada aparelho receberá um <code className="font-mono">leivas_device_id</code> único sem conflito.
              </p>
              <div className="mt-2 space-y-2">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    readOnly
                    value={directAppUrl}
                    onClick={(e) => e.currentTarget.select()}
                    aria-label="Link URL publicado do Tanjiro"
                    className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border text-[11px] font-mono select-all outline-none ${
                      isDark
                        ? 'bg-slate-900 border-slate-600 text-slate-200'
                        : 'bg-white border-slate-300 text-slate-800'
                    }`}
                  />
                  <a
                    href={directAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 shrink-0 ${
                      isDark ? 'bg-slate-800 hover:bg-slate-700 border-slate-600' : 'bg-white hover:bg-slate-100 border-slate-300'
                    }`}
                    title="Abrir link publicado em nova aba"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Abrir</span>
                  </a>
                </div>
                <button
                  onClick={handleCopyLink}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                    isDark ? 'bg-slate-800 hover:bg-slate-700 border-slate-600' : 'bg-white hover:bg-slate-100 border-slate-300'
                  }`}
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-400">Link Publicado Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copiar Link Publicado</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer with App Cache Refresh */}
        <div className="mt-4 pt-3 border-t border-slate-700/40 flex flex-col sm:flex-row gap-2">
          <button
            onClick={async () => {
              if (window.confirm('Isso vai atualizar o cache local do Tanjiro e recarregar a versão mais recente. Continuar?')) {
                try {
                  if ('serviceWorker' in navigator) {
                    const registrations = await navigator.serviceWorker.getRegistrations();
                    for (const reg of registrations) {
                      await reg.update();
                    }
                  }
                  if ('caches' in window) {
                    const keys = await caches.keys();
                    await Promise.all(keys.map((k) => caches.delete(k)));
                  }
                } catch (e) {
                  console.warn('Erro ao limpar cache:', e);
                }
                window.location.reload();
              }
            }}
            className={`w-full py-2.5 px-3 rounded-2xl border font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all ${
              isYellow
                ? 'bg-[#ffcd00]/15 hover:bg-[#ffcd00]/25 text-[#ffcd00] border-[#ffcd00]/40'
                : 'bg-[#FC6E20]/20 hover:bg-[#FC6E20]/30 text-[#FC6E20] border-[#FC6E20]/40'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Limpar Cache e Recarregar Versão Mais Recente</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
