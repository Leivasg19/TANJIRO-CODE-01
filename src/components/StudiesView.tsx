import React, { useState } from 'react';
import { 
  BookOpen, 
  Plus, 
  Clock, 
  Bot, 
  Trash2, 
  Check, 
  X, 
  GraduationCap, 
  Terminal, 
  BrainCircuit, 
  Languages, 
  CheckCircle2, 
  Layers, 
  ArrowRight, 
  Flame, 
  Play,
  FileCode,
  Zap,
  Briefcase,
  Edit2,
  Save,
  Search
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Subject, SubjectStatus, PendingTopic, SubjectTrack, SpecializationArea, AppTheme } from '../types';
import { PomodoroTimer } from './PomodoroTimer';

interface StudiesViewProps {
  subjects: Subject[];
  onAddSubject: (subject: Omit<Subject, 'id'>) => void;
  onUpdateSubject: (subject: Subject) => void;
  onDeleteSubject: (subjectId: string) => void;
  onAskAIWithPrompt: (prompt: string) => void;
  onLogStudyTime: (subjectId: string, minutes: number) => void;
  theme?: AppTheme;
}

export const StudiesView: React.FC<StudiesViewProps> = ({
  subjects,
  onAddSubject,
  onUpdateSubject,
  onDeleteSubject,
  onAskAIWithPrompt,
  onLogStudyTime,
  theme = 'light',
}) => {
  const isDark = theme === 'dark' || theme === 'yellow' || theme === 'astral';
  const [activeTab, setActiveTab] = useState<'especializacao' | 'faculdade' | 'todos'>('especializacao');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State (Used for both Create and Edit)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);

  // Form State
  const [subjectName, setSubjectName] = useState('');
  const [subjectTrack, setSubjectTrack] = useState<SubjectTrack>('especializacao');
  const [specializationArea, setSpecializationArea] = useState<SpecializationArea>('python');
  const [classDay, setClassDay] = useState<string>('Segunda-feira');
  const [classTime, setClassTime] = useState<string>('19:00 - 21:30');
  const [subjectStatus, setSubjectStatus] = useState<SubjectStatus>('em_dia');
  const [subjectTopicsRaw, setSubjectTopicsRaw] = useState('');
  const [subjectNotes, setSubjectNotes] = useState('');
  const [curriculumValue, setCurriculumValue] = useState('');
  const [studyMethod, setStudyMethod] = useState('');

  // Topic input state per subject
  const [newTopicInput, setNewTopicInput] = useState<Record<string, string>>({});

  // Topic editing state
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [editingTopicText, setEditingTopicText] = useState('');

  // Filter subjects
  const especializacaoSubjects = subjects.filter((s) => s.track === 'especializacao');
  const faculdadeSubjects = subjects.filter((s) => s.track === 'faculdade');

  const displayedSubjects = subjects
    .filter((s) => {
      if (activeTab === 'especializacao') return s.track === 'especializacao';
      if (activeTab === 'faculdade') return s.track === 'faculdade';
      return true;
    })
    .filter((s) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        s.curriculumValue?.toLowerCase().includes(q) ||
        s.studyMethod?.toLowerCase().includes(q) ||
        s.pendingTopics.some((t) => t.text.toLowerCase().includes(q))
      );
    });

  const handleOpenCreateModal = (presetTrack?: SubjectTrack) => {
    setEditingSubjectId(null);
    setSubjectName('');
    setSubjectTrack(presetTrack || (activeTab === 'faculdade' ? 'faculdade' : 'especializacao'));
    setSpecializationArea('python');
    setClassDay('Segunda-feira');
    setClassTime('19:00 - 21:30');
    setSubjectStatus('em_dia');
    setSubjectTopicsRaw('');
    setSubjectNotes('');
    setCurriculumValue('');
    setStudyMethod('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (subject: Subject) => {
    setEditingSubjectId(subject.id);
    setSubjectName(subject.name);
    setSubjectTrack(subject.track);
    setSpecializationArea(subject.specializationArea || 'python');
    setClassDay(subject.classDay || 'Segunda-feira');
    setClassTime(subject.classTime || '19:00 - 21:30');
    setSubjectStatus(subject.status);
    setSubjectTopicsRaw('');
    setSubjectNotes(subject.notes || '');
    setCurriculumValue(subject.curriculumValue || '');
    setStudyMethod(subject.studyMethod || '');
    setIsModalOpen(true);
  };

  const handleSubmitModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectName.trim()) return;

    if (editingSubjectId) {
      const existing = subjects.find((s) => s.id === editingSubjectId);
      if (existing) {
        onUpdateSubject({
          ...existing,
          name: subjectName.trim(),
          track: subjectTrack,
          specializationArea: subjectTrack === 'especializacao' ? specializationArea : undefined,
          classDay: subjectTrack === 'faculdade' ? classDay : undefined,
          classTime: subjectTrack === 'faculdade' ? classTime : undefined,
          status: subjectStatus,
          notes: subjectNotes.trim() || undefined,
          curriculumValue: curriculumValue.trim() || undefined,
          studyMethod: studyMethod.trim() || undefined,
        });
      }
    } else {
      const topicsArray: PendingTopic[] = subjectTopicsRaw
        .split('\n')
        .map((t) => t.trim())
        .filter((t) => t.length > 0)
        .map((t, idx) => ({
          id: `top-${Date.now()}-${idx}`,
          text: t,
          done: false,
        }));

      onAddSubject({
        name: subjectName.trim(),
        track: subjectTrack,
        specializationArea: subjectTrack === 'especializacao' ? specializationArea : undefined,
        classDay: subjectTrack === 'faculdade' ? classDay : undefined,
        classTime: subjectTrack === 'faculdade' ? classTime : undefined,
        status: subjectStatus,
        progress: 0,
        hoursLogged: 0,
        notes: subjectNotes.trim() || undefined,
        curriculumValue: curriculumValue.trim() || undefined,
        studyMethod: studyMethod.trim() || undefined,
        pendingTopics: topicsArray,
      });
    }

    setIsModalOpen(false);
    setEditingSubjectId(null);
  };

  const handleDeleteWithConfirm = (subjectId: string, subjectName: string) => {
    if (window.confirm(`Tem certeza que deseja apagar "${subjectName}" e todos os seus tópicos?`)) {
      onDeleteSubject(subjectId);
    }
  };

  const handleToggleTopic = (subject: Subject, topicId: string) => {
    const updatedTopics = subject.pendingTopics.map((t) => {
      if (t.id === topicId) {
        const nextDone = !t.done;
        if (nextDone) {
          confetti({
            particleCount: 25,
            spread: 40,
            origin: { y: 0.7 },
          });
        }
        return { ...t, done: nextDone };
      }
      return t;
    });

    const completedCount = updatedTopics.filter((t) => t.done).length;
    const progress =
      updatedTopics.length > 0 ? Math.round((completedCount / updatedTopics.length) * 100) : 0;

    let status = subject.status;
    if (progress === 100) status = 'concluida';
    else if (status === 'concluida') status = 'revisao';

    onUpdateSubject({
      ...subject,
      pendingTopics: updatedTopics,
      progress,
      status,
    });
  };

  const handleAddTopicToSubject = (subjectId: string) => {
    const text = newTopicInput[subjectId]?.trim();
    if (!text) return;

    const targetSubject = subjects.find((s) => s.id === subjectId);
    if (!targetSubject) return;

    const newTopic: PendingTopic = {
      id: `top-${Date.now()}`,
      text,
      done: false,
    };

    const updatedTopics = [...targetSubject.pendingTopics, newTopic];
    const completedCount = updatedTopics.filter((t) => t.done).length;
    const progress = Math.round((completedCount / updatedTopics.length) * 100);

    onUpdateSubject({
      ...targetSubject,
      pendingTopics: updatedTopics,
      progress,
    });

    setNewTopicInput((prev) => ({ ...prev, [subjectId]: '' }));
  };

  const handleDeleteTopic = (subject: Subject, topicId: string) => {
    const updatedTopics = subject.pendingTopics.filter((t) => t.id !== topicId);
    const completedCount = updatedTopics.filter((t) => t.done).length;
    const progress =
      updatedTopics.length > 0 ? Math.round((completedCount / updatedTopics.length) * 100) : 0;

    onUpdateSubject({
      ...subject,
      pendingTopics: updatedTopics,
      progress,
    });
  };

  const handleStartEditTopic = (topic: PendingTopic) => {
    setEditingTopicId(topic.id);
    setEditingTopicText(topic.text);
  };

  const handleSaveEditTopic = (subject: Subject, topicId: string) => {
    if (!editingTopicText.trim()) {
      setEditingTopicId(null);
      return;
    }

    const updatedTopics = subject.pendingTopics.map((t) =>
      t.id === topicId ? { ...t, text: editingTopicText.trim() } : t
    );

    onUpdateSubject({
      ...subject,
      pendingTopics: updatedTopics,
    });

    setEditingTopicId(null);
  };

  const getPillarIcon = (area?: SpecializationArea) => {
    switch (area) {
      case 'python':
        return <Terminal className="w-4 h-4 text-[#FC6E20]" />;
      case 'logica_algoritmo':
        return <FileCode className="w-4 h-4 text-sky-400" />;
      case 'ia':
        return <BrainCircuit className="w-4 h-4 text-emerald-400" />;
      case 'automacoes_prompts':
        return <Zap className="w-4 h-4 text-amber-400" />;
      case 'ingles':
        return <Languages className="w-4 h-4 text-orange-400" />;
      default:
        return <BookOpen className="w-4 h-4 text-[#FC6E20]" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header with Stats & Actions */}
      <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 border rounded-2xl p-5 transition-colors ${
        isDark ? 'bg-[#323232] border-[#4A4A4A] text-white shadow-md' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] shadow-xs'
      }`}>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#FC6E20]" />
              <span>Plano Estratégico de Estudos (100% Editável)</span>
            </h2>
            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
              isDark ? 'bg-[#1B1B1B] text-[#FC6E20] border-[#4A4A4A]' : 'bg-[#FFE7D0] text-[#FC6E20] border-[#F0D5C0]'
            }`}>
              {especializacaoSubjects.length} Pilares de Especialização • {faculdadeSubjects.length} Matérias Facul
            </span>
          </div>
          <p className={`text-xs mt-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
            Adicione, edite ou remova matérias da faculdade e tópicos práticos de especialização para ciência de dados.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => handleOpenCreateModal()}
            className="px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 bg-[#FC6E20] hover:bg-[#E45B10] text-white border-[#FC6E20] shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>+ Adicionar Matéria / Pilar</span>
          </button>

          <button
            onClick={() => onAskAIWithPrompt(
              `Tanjiro, por favor analise meu plano de estudos atual: tenho as 4 matérias da faculdade (Redes, Sistemas Distribuídos, Lógica e Arquitetura) e os 5 Pilares de Especialização (Python, Lógica/Algoritmo, IA, Automações/Prompts e Inglês). Considerando que meu estágio é das 11h às 17h e tenho aulas até 21h30 (terça até 20h40), monte um cronograma semanal de micro-blocos sustentáveis (25-30 min) para que eu avance sem me sobrecarregar nem ter fadiga mental.`
            )}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
              isDark ? 'bg-[#1B1B1B] hover:bg-[#262626] text-white border-[#4A4A4A]' : 'bg-[#FFF8F2] hover:bg-[#FFE7D0] text-[#1B1B1B] border-[#F0D5C0]'
            }`}
          >
            <Bot className="w-3.5 h-3.5 text-[#FC6E20]" />
            <span>Consultar Tanjiro</span>
          </button>
        </div>
      </div>

      {/* 2. Sustainable Study Methodology Guidance Banner */}
      <div className={`p-4 rounded-2xl border transition-colors ${
        isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]' : 'bg-[#FFF8F2] border-[#F0D5C0]'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5">
            <div className="p-2 rounded-xl shrink-0 bg-[#FC6E20]/15 text-[#FC6E20]">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold block text-[#FC6E20]">
                Metodologia de Alto Rendimento sem Exaustão:
              </span>
              <p className={`text-xs ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                1) <strong>Micro-blocos (25 a 30 min):</strong> 1 script ou 1 exercício prático. 2) <strong>Deslocamento Ativo:</strong> Leitura na ida (~18:15) e podcast em inglês na volta (~21:30). 3) <strong>Sexta & Sábado:</strong> Janelas livres para consolidar projetos reais sem cansaço.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Track Selector Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className={`flex items-center gap-1 border-b pb-1 overflow-x-auto ${
          isDark ? 'border-[#4A4A4A]' : 'border-[#F0D5C0]'
        }`}>
          <button
            onClick={() => setActiveTab('especializacao')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'especializacao'
                ? 'bg-[#FC6E20] text-white shadow-sm'
                : isDark
                  ? 'text-[#E0D3C7] hover:bg-[#323232]'
                  : 'text-[#5A524C] hover:bg-[#FFE7D0]'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>5 Pilares de Especialização ({especializacaoSubjects.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('faculdade')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'faculdade'
                ? 'bg-[#FC6E20] text-white shadow-sm'
                : isDark
                  ? 'text-[#E0D3C7] hover:bg-[#323232]'
                  : 'text-[#5A524C] hover:bg-[#FFE7D0]'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Matérias da Faculdade ({faculdadeSubjects.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('todos')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'todos'
                ? 'bg-[#FC6E20] text-white shadow-sm'
                : isDark
                  ? 'text-[#E0D3C7] hover:bg-[#323232]'
                  : 'text-[#5A524C] hover:bg-[#FFE7D0]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Todas ({subjects.length})</span>
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[#A3968A]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filtrar matérias ou tópicos..."
            className={`w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border focus:outline-none ${
              isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
            }`}
          />
        </div>
      </div>

      {/* 4. Pomodoro Timer Bar */}
      <PomodoroTimer onLogStudyTime={onLogStudyTime} subjects={subjects} theme={theme} />

      {/* 5. Subjects Grid (100% Editable & Responsive) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {displayedSubjects.length === 0 ? (
          <div className={`col-span-full p-8 text-center rounded-2xl border border-dashed ${
            isDark ? 'border-[#4A4A4A] text-[#A3968A]' : 'border-[#F0D5C0] text-[#8E8277]'
          }`}>
            <p className="font-bold">Nenhuma matéria encontrada nesta seção.</p>
            <button
              onClick={() => handleOpenCreateModal()}
              className="mt-3 px-4 py-2 rounded-xl text-xs font-bold bg-[#FC6E20] text-white cursor-pointer"
            >
              + Adicionar Nova Matéria
            </button>
          </div>
        ) : (
          displayedSubjects.map((subject) => (
            <div
              key={subject.id}
              className={`border rounded-2xl p-5 flex flex-col justify-between transition-all ${
                isDark 
                  ? 'bg-[#323232] border-[#4A4A4A] hover:border-[#FC6E20]/60 text-white shadow-sm' 
                  : 'bg-white border-[#F0D5C0] hover:border-[#FC6E20]/60 text-[#1B1B1B] shadow-xs'
              }`}
            >
              <div>
                {/* Header of Subject */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5 flex-1 min-w-0">
                    <div className={`p-2 rounded-xl shrink-0 ${isDark ? 'bg-[#1B1B1B]' : 'bg-[#FFF8F2]'}`}>
                      {subject.track === 'especializacao' ? (
                        getPillarIcon(subject.specializationArea)
                      ) : (
                        <GraduationCap className="w-4 h-4 text-[#FC6E20]" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-bold truncate">{subject.name}</h3>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                          subject.track === 'especializacao'
                            ? 'bg-[#FC6E20]/20 text-[#FC6E20]'
                            : 'bg-sky-500/15 text-sky-400'
                        }`}>
                          {subject.track === 'especializacao' ? 'Especialização & Currículo' : `Aula: ${subject.classDay || 'Semanal'}`}
                        </span>
                        {subject.classTime && (
                          <span className={`text-[10px] font-mono ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                            {subject.classTime}
                          </span>
                        )}
                        <span className="text-[10px] font-mono text-[#A3968A]">
                          {subject.hoursLogged}h estudadas
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions: Edit & Delete Subject */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleOpenEditModal(subject)}
                      className={`p-1.5 rounded-lg border transition-colors cursor-pointer text-xs flex items-center gap-1 ${
                        isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-[#E0D3C7] hover:text-[#FC6E20]' : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#5A524C] hover:text-[#FC6E20]'
                      }`}
                      title="Editar detalhes desta matéria"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span className="text-[11px] font-semibold hidden sm:inline">Editar</span>
                    </button>

                    <button
                      onClick={() => handleDeleteWithConfirm(subject.id, subject.name)}
                      className="p-1.5 rounded-lg text-rose-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      title="Excluir matéria"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Impact on Curriculum */}
                {subject.curriculumValue && (
                  <div className={`p-2.5 rounded-xl border text-xs mb-3 ${
                    isDark ? 'bg-[#1B1B1B]/70 border-[#4A4A4A]' : 'bg-[#FFF8F2] border-[#F0D5C0]'
                  }`}>
                    <span className="text-[10px] font-bold uppercase block mb-0.5 text-[#FC6E20]">
                      Impacto no Currículo & Mercado:
                    </span>
                    <p className={isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}>
                      {subject.curriculumValue}
                    </p>
                  </div>
                )}

                {/* Study Method */}
                {subject.studyMethod && (
                  <div className={`p-2.5 rounded-xl border text-xs mb-3 ${
                    isDark ? 'bg-[#1B1B1B]/70 border-[#4A4A4A]' : 'bg-[#FFF8F2] border-[#F0D5C0]'
                  }`}>
                    <span className="text-[10px] font-bold uppercase block mb-0.5 text-amber-500">
                      Como Estudar sem Sobrecarga:
                    </span>
                    <p className={isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}>
                      {subject.studyMethod}
                    </p>
                  </div>
                )}

                {/* Progress Bar */}
                <div className="mb-3">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className={isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}>
                      Progresso de tópicos:
                    </span>
                    <span className="font-mono font-bold text-[#FC6E20]">{subject.progress}%</span>
                  </div>
                  <div className={`h-1.5 w-full rounded-full overflow-hidden ${isDark ? 'bg-[#1B1B1B]' : 'bg-[#FFE7D0]'}`}>
                    <div
                      className="h-full rounded-full transition-all duration-300 bg-[#FC6E20]"
                      style={{ width: `${subject.progress}%` }}
                    />
                  </div>
                </div>

                {/* Topics Check-list (100% Editable: Toggle, Rename, Delete) */}
                <div className="space-y-1.5 my-3">
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-bold uppercase block ${isDark ? 'text-[#A3968A]' : 'text-[#8E8277]'}`}>
                      Tópicos & Práticas ({subject.pendingTopics.filter((t) => t.done).length}/{subject.pendingTopics.length}):
                    </span>
                  </div>

                  {subject.pendingTopics.map((topic) => {
                    const isEditingTopic = editingTopicId === topic.id;

                    return (
                      <div
                        key={topic.id}
                        className={`group flex items-center justify-between gap-2 p-1.5 rounded-lg text-xs transition-colors ${
                          topic.done
                            ? isDark ? 'bg-[#1B1B1B]/40 opacity-70' : 'bg-slate-50 opacity-75'
                            : isDark ? 'hover:bg-[#1B1B1B]' : 'hover:bg-[#FFF8F2]'
                        }`}
                      >
                        {isEditingTopic ? (
                          <div className="flex items-center gap-1.5 flex-1">
                            <input
                              type="text"
                              value={editingTopicText}
                              onChange={(e) => setEditingTopicText(e.target.value)}
                              className={`flex-1 px-2 py-0.5 text-xs rounded border ${
                                isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-slate-300'
                              }`}
                              autoFocus
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveEditTopic(subject, topic.id);
                                if (e.key === 'Escape') setEditingTopicId(null);
                              }}
                            />
                            <button
                              onClick={() => handleSaveEditTopic(subject, topic.id)}
                              className="p-1 rounded bg-[#FC6E20] text-white"
                            >
                              <Check className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => setEditingTopicId(null)}
                              className="p-1 rounded text-[#A3968A]"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div 
                              onClick={() => handleToggleTopic(subject, topic.id)}
                              className="flex items-start gap-2 cursor-pointer flex-1 min-w-0"
                            >
                              <div className={`w-4 h-4 rounded mt-0.5 flex items-center justify-center shrink-0 border ${
                                topic.done
                                  ? 'bg-[#FC6E20] text-white border-[#FC6E20]'
                                  : isDark ? 'border-[#4A4A4A]' : 'border-slate-300'
                              }`}>
                                {topic.done && <Check className="w-3 h-3" />}
                              </div>
                              <span className={`truncate ${topic.done ? 'line-through text-slate-400' : ''}`}>
                                {topic.text}
                              </span>
                            </div>

                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={() => handleStartEditTopic(topic)}
                                className="p-0.5 text-[#A3968A] hover:text-[#FC6E20]"
                                title="Editar tópico"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => handleDeleteTopic(subject, topic.id)}
                                className="p-0.5 text-[#A3968A] hover:text-rose-400"
                                title="Apagar tópico"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}

                  {/* Quick Add Topic Input */}
                  <div className="flex items-center gap-1.5 pt-1">
                    <input
                      type="text"
                      value={newTopicInput[subject.id] || ''}
                      onChange={(e) => setNewTopicInput({ ...newTopicInput, [subject.id]: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAddTopicToSubject(subject.id);
                      }}
                      placeholder="+ Adicionar novo tópico prático..."
                      className={`flex-1 p-2 rounded-xl border text-xs focus:outline-none ${
                        isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
                      }`}
                    />
                    <button
                      onClick={() => handleAddTopicToSubject(subject.id)}
                      className={`p-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        isDark ? 'bg-[#1B1B1B] text-[#FC6E20] border-[#4A4A4A]' : 'bg-[#FFF8F2] text-[#FC6E20] border-[#F0D5C0]'
                      }`}
                      title="Adicionar tópico"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Bottom Card Footer with Fast Study Time Log */}
              <div className={`pt-3 border-t flex items-center justify-between gap-2 text-xs ${
                isDark ? 'border-[#4A4A4A]' : 'border-[#F0D5C0]'
              }`}>
                <div className="flex items-center gap-1.5">
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                    subject.status === 'concluida'
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : subject.status === 'atrasada'
                        ? 'bg-rose-500/20 text-rose-400'
                        : subject.status === 'revisao'
                          ? 'bg-amber-500/20 text-amber-400'
                          : 'bg-[#FC6E20]/20 text-[#FC6E20]'
                  }`}>
                    {subject.status === 'em_dia' ? 'Em dia' : subject.status}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onLogStudyTime(subject.id, 25)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#FC6E20]/15 hover:bg-[#FC6E20]/25 text-[#FC6E20] border border-[#FC6E20]/30 transition-colors cursor-pointer flex items-center gap-1"
                    title="Registrar 1 bloco de 25 min para esta matéria"
                  >
                    <Clock className="w-3 h-3" />
                    <span>+25m estudo</span>
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* 6. Modal: Create OR Edit Subject */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl max-h-[90vh] overflow-y-auto ${
            isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
          }`}>
            <div className="flex items-center justify-between mb-4 border-b pb-3 border-[#4A4A4A]">
              <h3 className="text-base font-bold flex items-center gap-2">
                {editingSubjectId ? (
                  <>
                    <Edit2 className="w-5 h-5 text-[#FC6E20]" />
                    <span>Editar Matéria / Pilar de Especialização</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-5 h-5 text-[#FC6E20]" />
                    <span>Adicionar Nova Matéria ou Especialização</span>
                  </>
                )}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-500/20 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitModal} className="space-y-4">
              <div>
                <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                  Tipo de Matéria / Trilha *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSubjectTrack('especializacao')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      subjectTrack === 'especializacao'
                        ? 'bg-[#FC6E20] text-white border-[#FC6E20]'
                        : isDark ? 'bg-[#1B1B1B] text-[#E0D3C7] border-[#4A4A4A]' : 'bg-[#FFF8F2] text-[#5A524C] border-[#F0D5C0]'
                    }`}
                  >
                    Especialização (Dados/IA)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubjectTrack('faculdade')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      subjectTrack === 'faculdade'
                        ? 'bg-[#FC6E20] text-white border-[#FC6E20]'
                        : isDark ? 'bg-[#1B1B1B] text-[#E0D3C7] border-[#4A4A4A]' : 'bg-[#FFF8F2] text-[#5A524C] border-[#F0D5C0]'
                    }`}
                  >
                    Matéria da Faculdade
                  </button>
                </div>
              </div>

              <div>
                <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                  Nome da Matéria / Pilar *
                </label>
                <input
                  type="text"
                  value={subjectName}
                  onChange={(e) => setSubjectName(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs focus:outline-none ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
                  }`}
                  placeholder="Ex: Python (Manipulação & Análise), Redes de Computadores, etc."
                  required
                  autoFocus
                />
              </div>

              {subjectTrack === 'especializacao' ? (
                <div>
                  <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                    Área do Pilar
                  </label>
                  <select
                    value={specializationArea}
                    onChange={(e) => setSpecializationArea(e.target.value as SpecializationArea)}
                    className={`w-full p-2.5 rounded-xl border text-xs focus:outline-none ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
                    }`}
                  >
                    <option value="python">Python (Manipulação & Análise)</option>
                    <option value="logica_algoritmo">Lógica & Algoritmos</option>
                    <option value="ia">Inteligência Artificial & ML</option>
                    <option value="automacoes_prompts">Automações & Prompts (n8n / IA)</option>
                    <option value="ingles">Inglês Técnico & Repertório</option>
                    <option value="outro">Outra Especialização</option>
                  </select>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                      Dia da Aula
                    </label>
                    <select
                      value={classDay}
                      onChange={(e) => setClassDay(e.target.value)}
                      className={`w-full p-2.5 rounded-xl border text-xs focus:outline-none ${
                        isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
                      }`}
                    >
                      <option value="Segunda-feira">Segunda-feira</option>
                      <option value="Terça-feira">Terça-feira</option>
                      <option value="Quarta-feira">Quarta-feira</option>
                      <option value="Quinta-feira">Quinta-feira</option>
                      <option value="Sexta-feira">Sexta-feira</option>
                      <option value="Sábado">Sábado</option>
                    </select>
                  </div>
                  <div>
                    <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                      Horário da Aula
                    </label>
                    <input
                      type="text"
                      value={classTime}
                      onChange={(e) => setClassTime(e.target.value)}
                      className={`w-full p-2.5 rounded-xl border text-xs focus:outline-none ${
                        isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
                      }`}
                      placeholder="19:00 - 21:30"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                  Status Atual
                </label>
                <select
                  value={subjectStatus}
                  onChange={(e) => setSubjectStatus(e.target.value as SubjectStatus)}
                  className={`w-full p-2.5 rounded-xl border text-xs focus:outline-none ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
                  }`}
                >
                  <option value="em_dia">Em dia</option>
                  <option value="revisao">Em revisão</option>
                  <option value="atrasada">Atrasada / Atenção</option>
                  <option value="concluida">Concluída</option>
                </select>
              </div>

              <div>
                <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                  Impacto no Currículo & Mercado
                </label>
                <input
                  type="text"
                  value={curriculumValue}
                  onChange={(e) => setCurriculumValue(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs focus:outline-none ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
                  }`}
                  placeholder="Ex: Habilidade chave para vagas de dados e automações"
                />
              </div>

              <div>
                <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                  Forma Sugerida de Estudo (sem sobrecarga)
                </label>
                <input
                  type="text"
                  value={studyMethod}
                  onChange={(e) => setStudyMethod(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs focus:outline-none ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
                  }`}
                  placeholder="Ex: 25 min de prática, exercícios no Jupyter, podcast no trajeto"
                />
              </div>

              {!editingSubjectId && (
                <div>
                  <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                    Tópicos Iniciais (1 por linha)
                  </label>
                  <textarea
                    value={subjectTopicsRaw}
                    onChange={(e) => setSubjectTopicsRaw(e.target.value)}
                    rows={3}
                    className={`w-full p-2.5 rounded-xl border text-xs focus:outline-none ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
                    }`}
                    placeholder="Tópico 1&#10;Tópico 2&#10;Tópico 3"
                  />
                </div>
              )}

              <div>
                <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                  Anotações / Observações Gerais
                </label>
                <textarea
                  value={subjectNotes}
                  onChange={(e) => setSubjectNotes(e.target.value)}
                  rows={2}
                  className={`w-full p-2.5 rounded-xl border text-xs focus:outline-none ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
                  }`}
                  placeholder="Links de documentação, portal da faculdade, lembretes de provas..."
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#4A4A4A]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-[#E0D3C7]' : 'bg-white border-[#F0D5C0] text-[#5A524C]'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#FC6E20] hover:bg-[#E45B10] text-white shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{editingSubjectId ? 'Salvar Alterações' : 'Salvar Matéria'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
