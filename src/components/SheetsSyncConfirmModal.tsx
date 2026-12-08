import React from 'react';
import { createPortal } from 'react-dom';
import { FileSpreadsheet, ShieldAlert, CheckCircle2, X, RefreshCw } from 'lucide-react';
import { AppTheme } from '../types';
import { SPREADSHEET_TITLE, formatDeviceSerialId } from '../services/sheetsSyncService.js';

interface SheetsSyncConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  isSubmitting: boolean;
  summaryItems: string[];
  deviceName: string;
  deviceId: string;
  isNewSpreadsheet?: boolean;
  theme?: AppTheme;
}

export const SheetsSyncConfirmModal: React.FC<SheetsSyncConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  isSubmitting,
  summaryItems,
  deviceName,
  deviceId,
  isNewSpreadsheet = false,
  theme = 'light',
}) => {
  if (!isOpen || typeof document === 'undefined') return null;

  const isAstral = theme === 'astral';
  const isYellow = theme === 'yellow';
  const isDark = theme === 'dark' || isYellow || isAstral;

  return createPortal(
    <div
      className="fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div
        className={`w-full max-w-lg rounded-3xl border p-5 sm:p-6 shadow-2xl ${
          isAstral
            ? 'astral-surface bg-[#1B1B1B] border-[#A8A9AD]/20 text-[#E6E8E6]'
            : isYellow
            ? 'bg-[#192230] border-[#3d474e] text-white'
            : isDark
            ? 'bg-[#262626] border-[#4A4A4A] text-white'
            : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
        }`}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-700/30">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-500/15 text-emerald-400">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base">
                {isNewSpreadsheet
                  ? 'Criar Planilha Compartilhada no Google Sheets?'
                  : 'Atualizar Planilha no Google Sheets?'}
              </h3>
              <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-300' : 'text-[#6B5E52]'}`}>
                Confirmação necessária antes de gravar alterações na sua Conta Google.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-xl hover:bg-slate-500/20 cursor-pointer disabled:opacity-50"
            aria-label="Fechar confirmação"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs leading-relaxed">
          <div
            className={`p-3 rounded-2xl border ${
              isDark ? 'bg-slate-900/60 border-slate-700/70' : 'bg-[#FFF8F2] border-[#F0D5C0]'
            }`}
          >
            <p className="font-bold flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Planilha de destino: "{SPREADSHEET_TITLE}"</span>
            </p>
            <p className={`mt-1 text-[11px] ${isDark ? 'text-slate-300' : 'text-[#5A524C]'}`}>
              Aparelho atual: <strong>{deviceName}</strong>{' '}
              <span className="font-mono opacity-80">(ID: {formatDeviceSerialId(deviceId)})</span>
            </p>
          </div>

          <div>
            <p className="font-bold mb-1.5">O que será gravado/mesclado por data (updatedAt):</p>
            <ul className="space-y-1.5">
              {summaryItems.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-[#6B5E52]'}`}>
            Os registros serão mesclados usando o timestamp ISO <code className="font-mono">updatedAt</code> para preservar modificações mais recentes feitas tanto no notebook quanto no celular.
          </p>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className={`px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-all disabled:opacity-50 ${
              isDark
                ? 'border-slate-600 text-slate-300 hover:bg-slate-700/40'
                : 'border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            disabled={isSubmitting}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-all disabled:opacity-60 ${
              isAstral
                ? 'bg-[#24476C] hover:bg-[#2E5885] text-[#E6E8E6]'
                : isYellow
                ? 'bg-[#ffcd00] hover:bg-[#e6b800] text-[#192230]'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Salvando no Sheets...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Confirmar e Salvar no Sheets</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
