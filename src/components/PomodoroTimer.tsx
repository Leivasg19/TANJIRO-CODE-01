import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Sparkles, CheckCircle } from 'lucide-react';
import confetti from 'canvas-confetti';
import { Subject, AppTheme } from '../types';

interface PomodoroTimerProps {
  subjects: Subject[];
  onLogStudyTime: (subjectId: string, minutes: number) => void;
  compact?: boolean;
  theme?: AppTheme;
}

export const PomodoroTimer: React.FC<PomodoroTimerProps> = ({
  subjects,
  onLogStudyTime,
  compact = false,
  theme = 'light',
}) => {
  const isDark = theme === 'dark' || theme === 'yellow' || theme === 'astral';
  type Mode = 'foco' | 'pausa_curta' | 'pausa_longa';

  const DURATIONS: Record<Mode, number> = {
    foco: 25 * 60,
    pausa_curta: 5 * 60,
    pausa_longa: 15 * 60,
  };

  const [mode, setMode] = useState<Mode>('foco');
  const [timeLeft, setTimeLeft] = useState<number>(DURATIONS.foco);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(subjects[0]?.id || '');
  const [completedSessions, setCompletedSessions] = useState<number>(0);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const playAlertSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime);
      osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.15);

      gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start();
      osc.stop(audioCtx.currentTime + 0.5);
    } catch (e) {
      console.log('Audio Context playback error:', e);
    }
  };

  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            setIsRunning(false);
            playAlertSound();

            if (mode === 'foco') {
              setCompletedSessions((c) => c + 1);
              if (selectedSubjectId) {
                onLogStudyTime(selectedSubjectId, 25);
              }
              confetti({
                particleCount: 50,
                spread: 60,
                origin: { y: 0.7 },
              });
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, mode, selectedSubjectId, onLogStudyTime]);

  const switchMode = (newMode: Mode) => {
    setMode(newMode);
    setIsRunning(false);
    setTimeLeft(DURATIONS[newMode]);
  };

  const handleReset = () => {
    setIsRunning(false);
    setTimeLeft(DURATIONS[mode]);
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  const progressPercent = ((DURATIONS[mode] - timeLeft) / DURATIONS[mode]) * 100;

  if (compact) {
    return (
      <div className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
        isDark ? 'bg-[#323232] border-[#4A4A4A]' : 'bg-white border-[#F0D5C0]'
      }`}>
        <div>
          <div className="flex items-center gap-1.5 text-xs text-[#FC6E20] font-bold uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Pomodoro: {mode === 'foco' ? 'Foco (25m)' : 'Pausa'}</span>
          </div>
          <p className="text-2xl font-bold font-mono mt-0.5">{formattedTime}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsRunning(!isRunning)}
            className="p-2.5 rounded-xl font-bold transition-all cursor-pointer bg-[#FC6E20] hover:bg-[#E45B10] text-white shadow-sm"
          >
            {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>
          <button
            onClick={handleReset}
            className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
              isDark ? 'bg-[#1B1B1B] hover:bg-[#262626] text-white border-[#4A4A4A]' : 'bg-[#FFF8F2] hover:bg-[#FFE7D0] text-[#1B1B1B] border-[#F0D5C0]'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`border rounded-2xl p-6 shadow-sm relative overflow-hidden transition-colors ${
      isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
    }`}>
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg border bg-[#FC6E20]/15 text-[#FC6E20] border-[#FC6E20]/30">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold">Estação de Foco (Pomodoro)</h3>
            <p className={`text-xs ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
              Alavanque sua produtividade em blocos de estudo
            </p>
          </div>
        </div>

        <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs border ${
          isDark ? 'bg-[#1B1B1B] text-[#E0D3C7] border-[#4A4A4A]' : 'bg-[#FFF8F2] text-[#5A524C] border-[#F0D5C0]'
        }`}>
          <CheckCircle className="w-3.5 h-3.5 text-[#FC6E20]" />
          <span>{completedSessions} sessões</span>
        </div>
      </div>

      {/* Mode Selectors */}
      <div className={`flex p-1 rounded-xl border mb-6 ${
        isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]' : 'bg-[#FFF8F2] border-[#F0D5C0]'
      }`}>
        <button
          onClick={() => switchMode('foco')}
          className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
            mode === 'foco'
              ? 'bg-[#FC6E20] text-white shadow-sm'
              : isDark ? 'text-[#E0D3C7] hover:text-white' : 'text-[#5A524C] hover:text-[#1B1B1B]'
          }`}
        >
          Foco (25m)
        </button>
        <button
          onClick={() => switchMode('pausa_curta')}
          className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
            mode === 'pausa_curta'
              ? 'bg-[#FC6E20] text-white shadow-sm'
              : isDark ? 'text-[#E0D3C7] hover:text-white' : 'text-[#5A524C] hover:text-[#1B1B1B]'
          }`}
        >
          Pausa Curta (5m)
        </button>
        <button
          onClick={() => switchMode('pausa_longa')}
          className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
            mode === 'pausa_longa'
              ? 'bg-[#FC6E20] text-white shadow-sm'
              : isDark ? 'text-[#E0D3C7] hover:text-white' : 'text-[#5A524C] hover:text-[#1B1B1B]'
          }`}
        >
          Pausa Longa (15m)
        </button>
      </div>

      {/* Central Timer Display */}
      <div className="text-center py-4">
        <div className="inline-block relative">
          <div className="text-5xl sm:text-6xl font-bold font-mono tracking-wider">
            {formattedTime}
          </div>
          <div className={`w-full h-2.5 rounded-full mt-4 overflow-hidden border ${
            isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]' : 'bg-[#FFE7D0] border-[#F0D5C0]'
          }`}>
            <div
              className="h-full transition-all duration-500 bg-[#FC6E20]"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Subject selection */}
      <div className="mt-4 mb-6">
        <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
          Vincular tempo à matéria:
        </label>
        <select
          value={selectedSubjectId}
          onChange={(e) => setSelectedSubjectId(e.target.value)}
          className={`w-full text-xs font-semibold rounded-xl px-3 py-2 border focus:outline-none ${
            isDark 
              ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' 
              : 'bg-white border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
          }`}
        >
          <option value="">Nenhuma (estudo livre)</option>
          {subjects.map((sub) => (
            <option key={sub.id} value={sub.id}>
              [{sub.track === 'faculdade' ? 'Faculdade' : 'Especialização'}] {sub.name}
            </option>
          ))}
        </select>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setIsRunning(!isRunning)}
          className="flex-1 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all hover:scale-101 cursor-pointer bg-[#FC6E20] hover:bg-[#E45B10] text-white shadow-[#FC6E20]/20"
        >
          {isRunning ? (
            <>
              <Pause className="w-4 h-4" />
              <span>Pausar</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-white" />
              <span>Iniciar Foco</span>
            </>
          )}
        </button>

        <button
          onClick={handleReset}
          className={`p-3 rounded-xl border transition-colors cursor-pointer ${
            isDark 
              ? 'bg-[#1B1B1B] hover:bg-[#262626] text-[#E0D3C7] border-[#4A4A4A]' 
              : 'bg-[#FFF8F2] hover:bg-[#FFE7D0] text-[#1B1B1B] border-[#F0D5C0]'
          }`}
          title="Reiniciar cronômetro"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
