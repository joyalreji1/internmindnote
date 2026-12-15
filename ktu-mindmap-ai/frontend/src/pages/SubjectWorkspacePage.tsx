import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { api } from '@/services/api';
import { GeneratedNoteItem, NoteMode, SubjectWorkspaceData, TopicItem } from '@/types';
import { toast } from 'sonner';
import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Circle,
  FileText,
  Flame,
  GitBranch,
  PlaySquare,
  RefreshCw,
  Sparkles,
} from 'lucide-react';

const MODE_LABELS: Record<NoteMode, { title: string; subtitle: string }> = {
  QUICK_REVISION: { title: 'Quick Revision', subtitle: 'Compact exam points' },
  BEGINNER_FRIENDLY: { title: 'Beginner Friendly', subtitle: 'Step-by-step clarity' },
  EXAM_READY: { title: 'Exam Ready', subtitle: 'Structured written answer' },
};

export const SubjectWorkspacePage: React.FC = () => {
  const { subjectId } = useParams();
  const [searchParams] = useSearchParams();
  const numericId = Number(subjectId);

  const [workspace, setWorkspace] = useState<SubjectWorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'notes' | 'lectures' | 'pyq' | 'syllabus'>('notes');
  const [selectedTopicId, setSelectedTopicId] = useState<number | null>(null);
  const [activeMode, setActiveMode] = useState<NoteMode>('BEGINNER_FRIENDLY');
  const [importanceFilter, setImportanceFilter] = useState<string>('ALL');
  const [generating, setGenerating] = useState(false);

  const loadWorkspace = async () => {
    setLoading(true);
    try {
      const data: SubjectWorkspaceData = await api.getSubjectWorkspace(numericId);
      setWorkspace(data);
      const paramTopic = Number(searchParams.get('topic'));
      if (paramTopic) {
        setSelectedTopicId(paramTopic);
      } else if (!selectedTopicId && data.modules[0]?.topics[0]) {
        setSelectedTopicId(data.modules[0].topics[0].id);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load subject.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (Number.isFinite(numericId)) loadWorkspace();
  }, [numericId]);

  const selectedTopic: TopicItem | null = useMemo(() => {
    if (!workspace || !selectedTopicId) return null;
    for (const m of workspace.modules) {
      const found = m.topics.find((t) => t.id === selectedTopicId);
      if (found) return found;
    }
    return null;
  }, [workspace, selectedTopicId]);

  const currentNote: GeneratedNoteItem | null = useMemo(() => {
    if (!workspace || !selectedTopicId) return null;
    return (
      workspace.notes.find((n) => n.topic_id === selectedTopicId && n.mode === activeMode) ?? null
    );
  }, [workspace, selectedTopicId, activeMode]);

  const handleGenerate = async (modeToGen: NoteMode, force = false) => {
    if (!selectedTopicId) return;
    setGenerating(true);
    try {
      const generated: GeneratedNoteItem = await api.generateNote({
        topic_id: selectedTopicId,
        mode: modeToGen,
        force_regenerate: force,
      });
      setWorkspace((prev) => {
        if (!prev) return prev;
        const others = prev.notes.filter(
          (n) => !(n.topic_id === generated.topic_id && n.mode === generated.mode)
        );
        return { ...prev, notes: [...others, generated] };
      });
      toast.success(`Generated ${MODE_LABELS[modeToGen].title} notes.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSwitchMode = (mode: NoteMode) => {
    setActiveMode(mode);
    const exists = workspace?.notes.some((n) => n.topic_id === selectedTopicId && n.mode === mode);
    if (!exists && selectedTopicId) {
      handleGenerate(mode, false);
    }
  };

  const handleToggleModuleComplete = async (modId: number, current: boolean) => {
    try {
      await api.toggleModuleProgress(modId, !current);
      setWorkspace((prev) =>
        prev
          ? {
              ...prev,
              modules: prev.modules.map((m) =>
                m.id === modId ? { ...m, completed: !current } : m
              ),
            }
          : prev
      );
      toast.success(!current ? 'Module marked completed!' : 'Module marked in progress.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleToggleSave = async (note: GeneratedNoteItem) => {
    try {
      if (note.saved) {
        await api.unsaveNote(note.id);
      } else {
        await api.saveNote(note.id);
      }
      setWorkspace((prev) =>
        prev
          ? {
              ...prev,
              notes: prev.notes.map((n) => (n.id === note.id ? { ...n, saved: !n.saved } : n)),
            }
          : prev
      );
      toast.success(note.saved ? 'Removed from saved notes.' : 'Bookmarked note.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Bookmark update failed.');
    }
  };

  if (loading) {
    return <div className="py-20 text-center text-sm text-slate-400">Loading subject workspace...</div>;
  }

  if (!workspace) {
    return <div className="studio-card p-8 text-center text-sm">Subject not found.</div>;
  }

  const { subject, modules, youtube_videos, questions, syllabus_documents, study_pdfs } = workspace;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="studio-card p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-l-4 border-l-teal-400">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded bg-teal-500/15 text-teal-300 font-mono text-xs font-bold">
              {subject.course_code}
            </span>
            <span className="text-xs font-mono text-slate-400">
              {subject.branch_code} · {subject.semester_code} · {subject.credits} credits
            </span>
            {subject.is_sample_data && (
              <span className="px-2.5 py-0.5 rounded bg-amber-500/15 text-amber-300 font-mono text-[11px]">
                Sample Dataset
              </span>
            )}
          </div>
          <h1 className="font-display text-2xl font-bold text-white mt-1.5">{subject.title}</h1>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'notes', label: 'Mindmap & AI Notes' },
            { id: 'lectures', label: `YouTube (${youtube_videos.length})` },
            { id: 'pyq', label: `PYQs (${questions.length})` },
            { id: 'syllabus', label: 'Syllabus & PDFs' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                activeTab === tab.id
                  ? 'bg-teal-500 text-obsidian-950'
                  : 'bg-obsidian-950 text-slate-300 border border-slate-800 hover:border-teal-500/40'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: Mindmap & AI Notes */}
      {activeTab === 'notes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Mindmap Tree */}
          <div className="lg:col-span-4 space-y-4">
            <div className="studio-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-teal-400 flex items-center gap-1.5">
                  <GitBranch className="w-3.5 h-3.5" />
                  Syllabus Mindmap
                </span>
                <select
                  value={importanceFilter}
                  onChange={(e) => setImportanceFilter(e.target.value)}
                  className="rounded-lg bg-obsidian-950 border border-slate-700 px-2 py-1 text-[11px] text-slate-200"
                  aria-label="Filter topics by importance"
                >
                  <option value="ALL">All Importance</option>
                  <option value="Very Important">Very Important</option>
                  <option value="Important">Important</option>
                  <option value="Additional">Additional</option>
                </select>
              </div>

              <div className="space-y-3">
                {modules.map((mod) => {
                  const visibleTopics = mod.topics.filter(
                    (t) =>
                      importanceFilter === 'ALL' ||
                      t.importance?.category === importanceFilter
                  );
                  return (
                    <div
                      key={mod.id}
                      className="rounded-xl border border-slate-800 bg-obsidian-950/75 p-3 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-mono text-teal-400">
                            Module {mod.module_number}
                          </p>
                          <p className="text-xs font-semibold text-white">{mod.title}</p>
                        </div>
                        <button
                          onClick={() => handleToggleModuleComplete(mod.id, mod.completed)}
                          className="text-slate-400 hover:text-emerald-400 shrink-0"
                          title={mod.completed ? 'Completed' : 'Mark module completed'}
                        >
                          {mod.completed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Circle className="w-4 h-4" />
                          )}
                        </button>
                      </div>

                      <div className="pl-2.5 border-l border-teal-500/30 space-y-1.5">
                        {visibleTopics.map((topic) => {
                          const isSelected = topic.id === selectedTopicId;
                          const cat = topic.importance?.category;
                          return (
                            <button
                              key={topic.id}
                              onClick={() => setSelectedTopicId(topic.id)}
                              className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 ${
                                isSelected
                                  ? 'bg-teal-500/20 text-teal-200 border border-teal-400/40 font-semibold'
                                  : 'text-slate-300 hover:bg-white/5'
                              }`}
                            >
                              <span className="truncate">{topic.title}</span>
                              {cat && (
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[9px] font-mono shrink-0 ${
                                    cat === 'Very Important'
                                      ? 'bg-amber-500/20 text-amber-300'
                                      : cat === 'Important'
                                        ? 'bg-teal-500/20 text-teal-300'
                                        : 'bg-slate-800 text-slate-400'
                                  }`}
                                >
                                  {cat === 'Very Important' ? 'HIGH' : cat === 'Important' ? 'MED' : 'ADD'}
                                </span>
                              )}
                            </button>
                          );
                        })}
                        {visibleTopics.length === 0 && (
                          <p className="text-[11px] text-slate-500 px-2">No topics match filter.</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Note Viewer */}
          <div className="lg:col-span-8 space-y-4">
            {!selectedTopic ? (
              <div className="studio-card p-10 text-center text-sm text-slate-400">
                Select any syllabus topic on the left to view or generate structured AI study notes.
              </div>
            ) : (
              <div className="studio-card p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {selectedTopic.importance && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/25 text-[11px] font-mono">
                          <Flame className="w-3 h-3" />
                          {selectedTopic.importance.category} ({selectedTopic.importance.score}/100)
                        </span>
                      )}
                      {selectedTopic.pyq_frequency.appearance_count > 0 && (
                        <span className="text-[11px] font-mono text-slate-400">
                          PYQ Years: {selectedTopic.pyq_frequency.years.join(', ')}
                        </span>
                      )}
                    </div>
                    <h2 className="font-display text-xl font-bold text-white mt-2">
                      {selectedTopic.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {currentNote && (
                      <button
                        onClick={() => handleToggleSave(currentNote)}
                        className="p-2 rounded-xl border border-slate-700 hover:border-teal-400/50 text-slate-300"
                        title={currentNote.saved ? 'Remove bookmark' : 'Save note'}
                      >
                        {currentNote.saved ? (
                          <BookmarkCheck className="w-4 h-4 text-teal-400" />
                        ) : (
                          <Bookmark className="w-4 h-4" />
                        )}
                      </button>
                    )}
                    <button
                      onClick={() => handleGenerate(activeMode, true)}
                      disabled={generating}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-obsidian-950 font-semibold text-xs disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
                      {currentNote ? 'Regenerate' : 'Generate Note'}
                    </button>
                  </div>
                </div>

                {/* One Topic, Three Learning Modes */}
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(MODE_LABELS) as NoteMode[]).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => handleSwitchMode(mode)}
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        activeMode === mode
                          ? 'border-teal-400 bg-teal-500/15'
                          : 'border-slate-800 bg-obsidian-950/75 hover:border-slate-700'
                      }`}
                    >
                      <p className="text-xs font-bold text-white">{MODE_LABELS[mode].title}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{MODE_LABELS[mode].subtitle}</p>
                    </button>
                  ))}
                </div>

                {generating ? (
                  <div className="py-12 text-center text-sm text-teal-300">
                    Synthesizing grounded {MODE_LABELS[activeMode].title} notes from indexed sources...
                  </div>
                ) : !currentNote ? (
                  <div className="rounded-xl border border-dashed border-slate-700 p-8 text-center space-y-3">
                    <Sparkles className="w-6 h-6 text-teal-400 mx-auto" />
                    <p className="text-sm text-slate-300">
                      No cached {MODE_LABELS[activeMode].title} note yet for this topic.
                    </p>
                    <button
                      onClick={() => handleGenerate(activeMode, false)}
                      className="px-4 py-2 rounded-xl bg-teal-500 text-obsidian-950 font-semibold text-xs"
                    >
                      Generate Now
                    </button>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {currentNote.content.sourceNotice && (
                      <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-200 flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <span>{currentNote.content.sourceNotice}</span>
                      </div>
                    )}

                    <div className="space-y-2">
                      <h3 className="text-xs font-mono uppercase tracking-wider text-teal-400">
                        Overview &amp; Definition
                      </h3>
                      <p className="text-sm text-slate-200 leading-relaxed">
                        {currentNote.content.summary}
                      </p>
                    </div>

                    {currentNote.content.keyPoints?.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="text-xs font-mono uppercase tracking-wider text-teal-400">
                          Key Examination Points
                        </h3>
                        <ul className="space-y-1.5 text-sm text-slate-200">
                          {currentNote.content.keyPoints.map((pt, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="text-teal-400 font-mono text-xs mt-1">•</span>
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {currentNote.content.stepByStep?.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="text-xs font-mono uppercase tracking-wider text-teal-400">
                          Step-by-Step Walkthrough
                        </h3>
                        <div className="rounded-xl bg-obsidian-950 border border-slate-800 p-4 space-y-2 text-xs text-slate-300">
                          {currentNote.content.stepByStep.map((s, idx) => (
                            <p key={idx}>{s}</p>
                          ))}
                        </div>
                      </div>
                    )}

                    {currentNote.content.comparisonRows?.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="text-xs font-mono uppercase tracking-wider text-teal-400">
                          Concept Comparison
                        </h3>
                        <div className="overflow-x-auto rounded-xl border border-slate-800">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-obsidian-950 text-slate-300">
                              <tr>
                                <th className="p-2.5">Aspect</th>
                                <th className="p-2.5">Target Concept</th>
                                <th className="p-2.5">Alternative</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800 text-slate-300">
                              {currentNote.content.comparisonRows.map((row, idx) => (
                                <tr key={idx}>
                                  <td className="p-2.5 font-medium text-white">{row.aspect}</td>
                                  <td className="p-2.5">{row.conceptA}</td>
                                  <td className="p-2.5">{row.conceptB}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-xl border border-slate-800 bg-obsidian-950/75 p-4 space-y-1.5">
                        <p className="text-xs font-mono text-amber-300 uppercase">Short-Answer Draft</p>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {currentNote.content.shortAnswer}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-obsidian-950/75 p-4 space-y-1.5">
                        <p className="text-xs font-mono text-cyan-300 uppercase">Long-Answer Outline</p>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {currentNote.content.longAnswer}
                        </p>
                      </div>
                    </div>

                    {/* Citations */}
                    <div className="pt-3 border-t border-slate-800 space-y-2">
                      <p className="text-xs font-mono uppercase tracking-wider text-slate-400">
                        Verified Source References
                      </p>
                      {currentNote.citations.length === 0 ? (
                        <p className="text-xs text-slate-500">No source chunks cited.</p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {currentNote.citations.map((cit, idx) => (
                            <span
                              key={idx}
                              className="px-2.5 py-1 rounded-lg bg-obsidian-950 border border-teal-500/25 text-[11px] font-mono text-teal-300"
                            >
                              {cit.sourceType}: {cit.title} ({cit.reference})
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: YouTube Lectures */}
      {activeTab === 'lectures' && (
        <div className="space-y-4">
          {youtube_videos.length === 0 ? (
            <div className="studio-card p-8 text-center text-sm text-slate-400">
              No lecture videos mapped to this subject yet. Administrators can add YouTube channels and videos in Admin CMS.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {youtube_videos.map((vid) => (
                <div key={vid.id} className="studio-card p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                        <PlaySquare className="w-4 h-4 text-teal-400 shrink-0" />
                        {vid.title}
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">
                        {vid.duration_label ? `Duration: ${vid.duration_label} · ` : ''}
                        Transcript Status:{' '}
                        <span
                          className={
                            vid.transcript_status === 'UNAVAILABLE'
                              ? 'text-amber-300'
                              : 'text-emerald-300'
                          }
                        >
                          {vid.transcript_status}
                        </span>
                      </p>
                    </div>
                  </div>

                  {vid.video_id && (
                    <div className="aspect-video rounded-xl overflow-hidden border border-slate-800 bg-black">
                      <iframe
                        src={`https://www.youtube.com/embed/${vid.video_id}`}
                        title={vid.title}
                        className="w-full h-full"
                        allowFullScreen
                      />
                    </div>
                  )}

                  {vid.transcript_status === 'UNAVAILABLE' && (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                      Captions/transcript unavailable automatically for this video; study synthesis will not claim unverified video contents.
                    </div>
                  )}

                  {vid.timestamps.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-mono text-teal-400 uppercase">Key Timestamps</p>
                      <div className="flex flex-wrap gap-2">
                        {vid.timestamps.map((ts, i) => (
                          <span
                            key={i}
                            className="px-2.5 py-1 rounded-lg bg-obsidian-950 border border-slate-800 text-xs text-slate-300 font-mono"
                          >
                            {ts.time} — {ts.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PYQs */}
      {activeTab === 'pyq' && (
        <div className="space-y-4">
          {questions.length === 0 ? (
            <div className="studio-card p-8 text-center text-sm text-slate-400">
              No extracted PYQ questions for this subject yet.
            </div>
          ) : (
            <div className="space-y-3">
              {questions.map((q) => (
                <div key={q.id} className="studio-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-[11px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">
                        Year {q.exam_year}
                      </span>
                      <span className="text-teal-400">{q.part_label} · {q.marks} Marks</span>
                      <span className="text-slate-400">{q.repeat_group}</span>
                    </div>
                    <p className="text-sm text-slate-200">{q.question_text}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Syllabus & PDFs */}
      {activeTab === 'syllabus' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="studio-card p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-teal-400" />
              Syllabus Documents
            </h3>
            {syllabus_documents.length === 0 ? (
              <p className="text-xs text-slate-400">No syllabus PDFs uploaded yet.</p>
            ) : (
              syllabus_documents.map((doc) => (
                <div key={doc.id} className="p-3 rounded-xl border border-slate-800 bg-obsidian-950/75 text-xs">
                  <p className="font-semibold text-white">{doc.title}</p>
                  <p className="text-slate-400 mt-0.5">
                    {doc.file_name} · {doc.page_count} pages · {doc.processing_status}
                  </p>
                </div>
              ))
            )}
          </div>
          <div className="studio-card p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-400" />
              Study Material PDFs
            </h3>
            {study_pdfs.length === 0 ? (
              <p className="text-xs text-slate-400">No study material PDFs uploaded yet.</p>
            ) : (
              study_pdfs.map((doc) => (
                <div key={doc.id} className="p-3 rounded-xl border border-slate-800 bg-obsidian-950/75 text-xs">
                  <p className="font-semibold text-white">{doc.title}</p>
                  <p className="text-slate-400 mt-0.5">
                    {doc.file_name} · {doc.page_count} pages · {doc.processing_status}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
