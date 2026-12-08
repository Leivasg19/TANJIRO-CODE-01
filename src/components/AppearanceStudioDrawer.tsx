import React from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Palette,
  Type,
  Sparkles,
  RotateCcw,
  Check,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AppTheme,
  AppearanceSettings,
  AppFontFamily,
  AppFontScale,
  AppMotionLevel,
  BlueGradientPreset,
} from '../types';

export const DEFAULT_APPEARANCE_SETTINGS: AppearanceSettings = {
  fontFamily: 'jakarta',
  fontScale: 'normal',
  blueGradientPreset: 'astral-deep',
  gradientStart: '#24476C',
  gradientEnd: '#3E6FA2',
  gradientAngle: 135,
  motionLevel: 'fluid',
  ambientGlow: true,
};

export const FONT_OPTIONS: Array<{
  id: AppFontFamily;
  label: string;
  subtitle: string;
  cssFamily: string;
}> = [
  {
    id: 'jakarta',
    label: 'Plus Jakarta Sans',
    subtitle: 'Equilibrada e moderna',
    cssFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
  },
  {
    id: 'outfit',
    label: 'Outfit',
    subtitle: 'Geométrica minimalista',
    cssFamily: "'Outfit', system-ui, sans-serif",
  },
  {
    id: 'dm-sans',
    label: 'DM Sans',
    subtitle: 'Editorial e leve',
    cssFamily: "'DM Sans', system-ui, sans-serif",
  },
  {
    id: 'manrope',
    label: 'Manrope',
    subtitle: 'Técnica e limpa',
    cssFamily: "'Manrope', system-ui, sans-serif",
  },
  {
    id: 'bricolage',
    label: 'Bricolage Grotesque',
    subtitle: 'Expressiva com personalidade',
    cssFamily: "'Bricolage Grotesque', system-ui, sans-serif",
  },
];

export const GRADIENT_PRESETS: Array<{
  id: Exclude<BlueGradientPreset, 'custom'>;
  label: string;
  start: string;
  end: string;
  angle: number;
}> = [
  {
    id: 'astral-deep',
    label: 'Astral Profundo',
    start: '#24476C',
    end: '#3E6FA2',
    angle: 135,
  },
  {
    id: 'midnight-ocean',
    label: 'Oceano Noturno',
    start: '#163252',
    end: '#4C82B6',
    angle: 135,
  },
  {
    id: 'arctic-aurora',
    label: 'Aurora Ártica',
    start: '#1E4D7B',
    end: '#2F8496',
    angle: 120,
  },
  {
    id: 'solid-astral',
    label: 'Azul Sólido',
    start: '#24476C',
    end: '#24476C',
    angle: 135,
  },
];

interface AppearanceStudioDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  theme: AppTheme;
  onSelectTheme: (theme: AppTheme) => void;
  appearance: AppearanceSettings;
  onUpdateAppearance: (next: AppearanceSettings) => void;
  onResetDefaults: () => void;
}

export const AppearanceStudioDrawer: React.FC<AppearanceStudioDrawerProps> = ({
  isOpen,
  onClose,
  theme,
  onSelectTheme,
  appearance,
  onUpdateAppearance,
  onResetDefaults,
}) => {
  if (!isOpen || typeof document === 'undefined') return null;

  const isAstral = theme === 'astral';
  const isYellow = theme === 'yellow';
  const isDark = theme === 'dark' || isYellow || isAstral;

  const themeChoices: Array<{ id: AppTheme; label: string; dot: string }> = [
    { id: 'astral', label: 'Astral Minimal', dot: '#24476C' },
    { id: 'yellow', label: 'Amarelo Solar', dot: '#ffcd00' },
    { id: 'dark', label: 'Laranja Noturno', dot: '#FC6E20' },
    { id: 'light', label: 'Conforto Claro', dot: '#FFE7D0' },
  ];

  const scaleChoices: Array<{ id: AppFontScale; label: string }> = [
    { id: 'compact', label: 'Compacta' },
    { id: 'normal', label: 'Padrão' },
    { id: 'comfortable', label: 'Confortável' },
  ];

  const motionChoices: Array<{ id: AppMotionLevel; label: string; desc: string }> = [
    { id: 'none', label: 'Estático', desc: 'Sem animações' },
    { id: 'subtle', label: 'Sutil', desc: 'Transições suaves' },
    { id: 'fluid', label: 'Fluida', desc: 'Degradê vivo e brilho' },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[100000] flex justify-end bg-black/35 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Personalizar Aparência"
    >
      <aside
        className={`w-full max-w-sm h-full flex flex-col border-l shadow-2xl overflow-hidden ${
          isAstral
            ? 'astral-surface bg-[#1B1B1B] border-[#A8A9AD]/20 text-[#E6E8E6]'
            : isYellow
            ? 'bg-[#192230] border-[#3d474e] text-white'
            : isDark
            ? 'bg-[#262626] border-[#4A4A4A] text-white'
            : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`px-5 py-4 border-b flex items-center justify-between shrink-0 ${
            isAstral
              ? 'astral-well bg-[#0A122A] border-[#A8A9AD]/18'
              : isDark
              ? 'border-[#4A4A4A]/60 bg-[#1B1B1B]'
              : 'border-[#F0D5C0] bg-[#FFF8F2]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-4 h-4 opacity-80" />
            <div>
              <h3 className="text-sm font-bold leading-tight">Personalizar Aparência</h3>
              <p className="text-[11px] opacity-70">As mudanças aparecem ao vivo na tela</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-500/20 cursor-pointer"
            aria-label="Fechar painel de aparência"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Sections */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6 text-xs">
          {/* 1. Paleta Base */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 font-semibold">
              <Palette className="w-3.5 h-3.5 opacity-80" />
              <span>Paleta Base</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {themeChoices.map((item) => {
                const active = theme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTheme(item.id)}
                    className={`px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                      active
                        ? isAstral
                          ? 'astral-accent-gradient border-[#A8A9AD]/35 font-semibold'
                          : 'bg-[#FC6E20] text-white border-[#FC6E20] font-semibold'
                        : isDark
                        ? 'bg-transparent border-[#A8A9AD]/18 hover:bg-white/5'
                        : 'bg-[#FFF8F2] border-[#F0D5C0] hover:bg-[#FFE7D0]'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/30"
                        style={{ backgroundColor: item.dot }}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Degradê do Azul (Astral) */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold">
                <span
                  className="w-3.5 h-3.5 rounded-md border border-white/25"
                  style={{
                    background: `linear-gradient(${appearance.gradientAngle}deg, ${appearance.gradientStart}, ${appearance.gradientEnd})`,
                  }}
                />
                <span>Tom e Degradê do Azul</span>
              </div>
              {!isAstral && (
                <button
                  type="button"
                  onClick={() => onSelectTheme('astral')}
                  className="text-[11px] underline opacity-80 cursor-pointer"
                >
                  Ativar Astral
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {GRADIENT_PRESETS.map((preset) => {
                const active = appearance.blueGradientPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      if (!isAstral) onSelectTheme('astral');
                      onUpdateAppearance({
                        ...appearance,
                        blueGradientPreset: preset.id,
                        gradientStart: preset.start,
                        gradientEnd: preset.end,
                        gradientAngle: preset.angle,
                      });
                    }}
                    className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[#A8A9AD]/60 ring-1 ring-[#A8A9AD]/30'
                        : isDark
                        ? 'border-[#A8A9AD]/15 hover:border-[#A8A9AD]/35'
                        : 'border-[#F0D5C0] hover:border-[#FC6E20]'
                    }`}
                  >
                    <div
                      className="h-5 w-full rounded-lg mb-1.5 border border-white/10"
                      style={{
                        background: `linear-gradient(${preset.angle}deg, ${preset.start} 0%, ${preset.end} 100%)`,
                      }}
                    />
                    <span className="block font-medium text-[11px] truncate">{preset.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Custom Color Pickers + Angle */}
            <div
              className={`p-3 rounded-xl border space-y-2.5 ${
                isAstral
                  ? 'astral-well bg-[#0A122A] border-[#A8A9AD]/16'
                  : isDark
                  ? 'bg-[#1B1B1B] border-[#4A4A4A]'
                  : 'bg-[#FFF8F2] border-[#F0D5C0]'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="color"
                    value={appearance.gradientStart}
                    onChange={(e) => {
                      if (!isAstral) onSelectTheme('astral');
                      onUpdateAppearance({
                        ...appearance,
                        blueGradientPreset: 'custom',
                        gradientStart: e.target.value,
                      });
                    }}
                    className="w-7 h-7 rounded-lg cursor-pointer bg-transparent border-0 p-0"
                  />
                  <span className="text-[11px] opacity-85">Cor 1 ({appearance.gradientStart})</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="color"
                    value={appearance.gradientEnd}
                    onChange={(e) => {
                      if (!isAstral) onSelectTheme('astral');
                      onUpdateAppearance({
                        ...appearance,
                        blueGradientPreset: 'custom',
                        gradientEnd: e.target.value,
                      });
                    }}
                    className="w-7 h-7 rounded-lg cursor-pointer bg-transparent border-0 p-0"
                  />
                  <span className="text-[11px] opacity-85">Cor 2 ({appearance.gradientEnd})</span>
                </label>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[11px] opacity-75">Direção do degradê:</span>
                <div className="flex items-center gap-1">
                  {[90, 135, 180].map((angle) => (
                    <button
                      key={angle}
                      type="button"
                      onClick={() =>
                        onUpdateAppearance({
                          ...appearance,
                          gradientAngle: angle,
                        })
                      }
                      className={`px-2 py-1 rounded-md text-[10px] font-mono border cursor-pointer ${
                        appearance.gradientAngle === angle
                          ? 'bg-[#24476C] text-[#E6E8E6] border-[#A8A9AD]/35'
                          : 'border-[#A8A9AD]/20 opacity-75 hover:opacity-100'
                      }`}
                    >
                      {angle}°
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 3. Fontes Personalizadas */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 font-semibold">
              <Type className="w-3.5 h-3.5 opacity-80" />
              <span>Tipografia & Tamanho</span>
            </div>

            <div className="space-y-1.5">
              {FONT_OPTIONS.map((font) => {
                const active = appearance.fontFamily === font.id;
                return (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() =>
                      onUpdateAppearance({
                        ...appearance,
                        fontFamily: font.id,
                      })
                    }
                    className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      active
                        ? isAstral
                          ? 'astral-accent-gradient border-[#A8A9AD]/35'
                          : 'bg-[#FC6E20] text-white border-[#FC6E20]'
                        : isDark
                        ? 'border-[#A8A9AD]/16 hover:bg-white/5'
                        : 'border-[#F0D5C0] hover:bg-[#FFF8F2]'
                    }`}
                    style={{ fontFamily: font.cssFamily }}
                  >
                    <div>
                      <p className="text-xs font-semibold leading-tight">{font.label}</p>
                      <p className="text-[10px] opacity-75">{font.subtitle}</p>
                    </div>
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-1.5 pt-1">
              {scaleChoices.map((sc) => {
                const active = appearance.fontScale === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() =>
                      onUpdateAppearance({
                        ...appearance,
                        fontScale: sc.id,
                      })
                    }
                    className={`py-1.5 px-2 rounded-lg border text-[11px] font-medium cursor-pointer transition-all ${
                      active
                        ? isAstral
                          ? 'bg-[#24476C] text-[#E6E8E6] border-[#A8A9AD]/35'
                          : 'bg-[#FC6E20] text-white border-[#FC6E20]'
                        : 'border-[#A8A9AD]/18 opacity-80 hover:opacity-100'
                    }`}
                  >
                    {sc.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. Movimento & Animações */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 font-semibold">
              <Sparkles className="w-3.5 h-3.5 opacity-80" />
              <span>Animações e Fluidez</span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {motionChoices.map((mc) => {
                const active = appearance.motionLevel === mc.id;
                return (
                  <button
                    key={mc.id}
                    type="button"
                    onClick={() =>
                      onUpdateAppearance({
                        ...appearance,
                        motionLevel: mc.id,
                      })
                    }
                    className={`p-2 rounded-xl border text-center cursor-pointer transition-all ${
                      active
                        ? isAstral
                          ? 'astral-accent-gradient border-[#A8A9AD]/35'
                          : 'bg-[#FC6E20] text-white border-[#FC6E20]'
                        : 'border-[#A8A9AD]/18 opacity-85 hover:opacity-100'
                    }`}
                  >
                    <p className="font-semibold text-[11px]">{mc.label}</p>
                    <p className="text-[10px] opacity-75 mt-0.5 leading-tight">{mc.desc}</p>
                  </button>
                );
              })}
            </div>

            <label
              className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer ${
                isAstral
                  ? 'astral-well bg-[#0A122A] border-[#A8A9AD]/16'
                  : isDark
                  ? 'bg-[#1B1B1B] border-[#4A4A4A]'
                  : 'bg-[#FFF8F2] border-[#F0D5C0]'
              }`}
            >
              <div>
                <p className="font-semibold text-[11px]">Luz Ambiente Astral</p>
                <p className="text-[10px] opacity-70">Reflexo azul suave ao fundo do painel</p>
              </div>
              <input
                type="checkbox"
                checked={appearance.ambientGlow}
                onChange={(e) =>
                  onUpdateAppearance({
                    ...appearance,
                    ambientGlow: e.target.checked,
                  })
                }
                className="w-4 h-4 accent-[#24476C] cursor-pointer"
              />
            </label>
          </section>
        </div>

        {/* Footer */}
        <div
          className={`px-5 py-3.5 border-t flex items-center justify-between gap-2 shrink-0 ${
            isAstral
              ? 'astral-well bg-[#0A122A] border-[#A8A9AD]/18'
              : isDark
              ? 'border-[#4A4A4A]/60 bg-[#1B1B1B]'
              : 'border-[#F0D5C0] bg-[#FFF8F2]'
          }`}
        >
          <button
            type="button"
            onClick={onResetDefaults}
            className="flex items-center gap-1.5 text-[11px] font-medium opacity-80 hover:opacity-100 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restaurar Padrão</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              isAstral
                ? 'astral-accent-gradient'
                : 'bg-[#FC6E20] hover:bg-[#E45B10] text-white'
            }`}
          >
            Concluir
          </button>
        </div>
      </aside>
    </div>,
    document.body
  );
};
