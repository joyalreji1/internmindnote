import React, { useEffect, useState } from 'react';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { CitationRef, SubjectSummary } from '@/types';
import { toast } from 'sonner';
import { Bot, Send, Sparkles } from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  citations?: CitationRef[];
  grounded?: boolean;
}

const PROMPT_CHIPS = [
  'Explain the core mechanism in beginner-friendly language',
  'Write a structured short exam answer',
  'Write a comprehensive long-answer outline',
  'Compare the main approaches in this module',
  'Give a last-minute revision summary of available sources',
];

export const AssistantPage: React.FC = () => {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState<SubjectSummary[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null);
  const [modules, setModules] = useState<Array<{ id: number; module_number: number; title: string }>>([]);
  const [selectedModuleId, setSelectedModuleId] = useState<number | null>(null);

  const [question, setQuestion] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Ask any study question grounded in your uploaded KTU syllabus PDFs, notes, YouTube transcripts, and PYQs. I will cite matched sources or let you know when resources lack an answer.',
      grounded: true,
    },
  ]);

  useEffect(() => {
    api
      .getCatalogOptions({
        scheme_code: user?.profile.scheme_code,
        branch_code: user?.profile.branch_code,
        semester_code: user?.profile.semester_code,
      })
      .then((res) => {
        const list = res.subjects || [];
        setSubjects(list);
        if (list[0]) setSelectedSubjectId(list[0].id);
      });
  }, [user]);

  useEffect(() => {
    if (!selectedSubjectId) return;
    api
      .getSubjectWorkspace(selectedSubjectId)
      .then((ws) => {
        setModules(ws.modules || []);
        setSelectedModuleId(null);
      })
      .catch(() => setModules([]));
  }, [selectedSubjectId]);

  const submitQuestion = async (textToSend: string) => {
    if (!selectedSubjectId || !textToSend.trim()) return;
    const clean = textToSend.trim();
    setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: 'user', text: clean }]);
    setQuestion('');
    setSending(true);
    try {
      const res = await api.chatAssistant({
        subject_id: selectedSubjectId,
        module_id: selectedModuleId,
        question: clean,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: res.answer,
          citations: res.citations,
          grounded: res.grounded,
        },
      ]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Assistant error.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div className="studio-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-l-4 border-l-teal-400">
        <div>
          <h1 className="font-display text-xl font-bold text-white flex items-center gap-2">
            <Bot className="w-5 h-5 text-teal-400" />
            Source-Grounded AI Study Assistant
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Prioritizes uploaded official syllabus, notes PDFs, PYQs, and transcripts with source citations.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            className="studio-select sm:w-56"
            value={selectedSubjectId ?? ''}
            onChange={(e) => setSelectedSubjectId(Number(e.target.value))}
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.course_code} — {s.title}
              </option>
            ))}
          </select>

          <select
            className="studio-select sm:w-48"
            value={selectedModuleId ?? ''}
            onChange={(e) => setSelectedModuleId(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">All Modules</option>
            {modules.map((m) => (
              <option key={m.id} value={m.id}>
                M{m.module_number}: {m.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Prompt Chips */}
      <div className="flex flex-wrap gap-2">
        {PROMPT_CHIPS.map((chip) => (
          <button
            key={chip}
            onClick={() => submitQuestion(chip)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-teal-500/25 bg-obsidian-900/70 hover:border-teal-400/50 text-xs text-slate-200 transition-colors"
          >
            <Sparkles className="w-3 h-3 text-teal-400" />
            {chip}
          </button>
        ))}
      </div>

      {/* Chat Messages */}
      <div className="studio-card p-5 space-y-4 min-h-[380px] max-h-[58vh] overflow-y-auto">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl p-4 space-y-2.5 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-teal-500 text-obsidian-950 font-medium'
                  : 'bg-obsidian-950 border border-slate-800 text-slate-200'
              }`}
            >
              <p className="whitespace-pre-wrap">{msg.text}</p>
              {msg.citations && msg.citations.length > 0 && (
                <div className="pt-2 border-t border-slate-800 flex flex-wrap gap-1.5">
                  {msg.citations.map((c, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded bg-teal-500/15 text-teal-300 font-mono text-[10px]"
                    >
                      {c.sourceType}: {c.title} ({c.reference})
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {sending && (
          <p className="text-xs font-mono text-teal-400">Searching indexed course chunks...</p>
        )}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitQuestion(question);
        }}
        className="flex gap-2"
      >
        <input
          className="studio-input flex-1"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask a follow-up question scoped to this subject/module..."
        />
        <button
          type="submit"
          disabled={sending || !question.trim()}
          className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-obsidian-950 font-bold text-sm disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          Ask
        </button>
      </form>
    </div>
  );
};
