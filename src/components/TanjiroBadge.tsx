import React from 'react';
import { AppTheme } from '../types';

interface TanjiroBadgeProps {
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  className?: string;
  theme?: AppTheme;
}

export const TanjiroBadge: React.FC<TanjiroBadgeProps> = ({
  size = 'md',
  showSubtitle = true,
  className = '',
  theme = 'light',
}) => {
  const isAstral = theme === 'astral';

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      {/* Tanjiro Haori Checkered Avatar Icon */}
      <div 
        className={`relative rounded-xl overflow-hidden shrink-0 border ${
          isAstral ? 'border-[#A8A9AD]/25' : 'border-black/40 shadow-sm'
        } ${
          size === 'sm' ? 'w-6 h-6' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8'
        }`}
        title="Tanjiro • Mentor de Rotina, Estudos e Finanças"
      >
        {/* Checkered pattern background (Green #00b875 & Charcoal #111827) */}
        <div 
          className="absolute inset-0 tanjiro-haori-pattern" 
          style={{
            backgroundColor: '#00b875',
            backgroundImage: 'linear-gradient(45deg, #111827 25%, transparent 25%), linear-gradient(-45deg, #111827 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #111827 75%), linear-gradient(-45deg, transparent 75%, #111827 75%)',
            backgroundSize: size === 'sm' ? '8px 8px' : size === 'lg' ? '14px 14px' : '10px 10px',
            backgroundPosition: '0 0, 0 5px, 5px -5px, -5px 0px',
          }}
        />
        {/* Subtle overlay shine */}
        <div className="absolute inset-0 bg-gradient-to-tr from-black/20 via-transparent to-white/15" />
      </div>

      {/* Brand Wordmark */}
      <div className="flex flex-col">
        <div className="flex items-center gap-2">
          {isAstral ? (
            <span
              className={`font-bold tracking-tight text-[#E6E8E6] whitespace-nowrap ${
                size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-lg' : 'text-base'
              }`}
            >
              Tanjiro
            </span>
          ) : (
            <span 
              className={`font-black tracking-tight text-white px-2 py-0.5 rounded-lg shadow-sm border border-emerald-400/40 ${
                size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-xl' : 'text-base'
              }`}
              style={{
                backgroundColor: '#111827',
                backgroundImage: 'linear-gradient(135deg, #111827 0%, #111827 48%, #00b875 48%, #00b875 52%, #111827 52%, #111827 100%)',
              }}
            >
              <span className="text-[#27e9b5] drop-shadow-xs font-extrabold">Tan</span>
              <span className="text-white drop-shadow-xs font-extrabold">jiro</span>
            </span>
          )}

          {isAstral ? (
            <span className="text-[11px] font-medium text-[#A8A9AD] whitespace-nowrap">
              · IA do Leivas
            </span>
          ) : (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              IA do Leivas
            </span>
          )}
        </div>

        {showSubtitle && (
          <span
            className={`text-[11px] font-medium mt-0.5 ${
              isAstral ? 'text-[#A8A9AD]' : 'text-slate-600 dark:text-[#E0D3C7] opacity-80'
            }`}
          >
            Mentor de Rotina, Estudos & Finanças
          </span>
        )}
      </div>
    </div>
  );
};
