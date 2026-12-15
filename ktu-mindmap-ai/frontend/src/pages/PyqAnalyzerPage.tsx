import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { SubjectSummary } from '@/types';
import { AlertTriangle, TrendingUp } from 'lucide-react';

export const PyqAnalyzerPage: React.FC = () => {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState<SubjectSummary[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [analysis, setAnalysis] = useState<any>(null);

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
        if (list[0]) setSelectedId(list[0].id);
      });
  }, [user]);

  useEffect(() => {
    if (!selectedId) return;
    api.getPyqAnalysis(selectedId).then(setAnalysis).catch(() => setAnalysis(null));
  }, [selectedId]);

  const chartData = (analysis?.topic_frequencies || []).map((t: any) => ({
    topic: t.topic_title.slice(0, 24),
    appearances: t.appearance_count,
    marks: t.total_marks_sum,
  }));

  return (
    <div className="space-y-6">
      <div className="studio-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-l-4 border-l-amber-400">
        <div>
          <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-amber-400" />
            PYQ Analysis Engine
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Inspect historical exam appearance frequency, recurring questions, and marks distributions across uploaded papers.
          </p>
        </div>

        <select
          className="studio-select sm:w-72"
          value={selectedId ?? ''}
          onChange={(e) => setSelectedId(Number(e.target.value))}
          aria-label="Select subject for PYQ analysis"
        >
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.course_code} — {s.title}
            </option>
          ))}
        </select>
      </div>

      {analysis && (
        <>
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>{analysis.disclaimer}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 studio-card p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-white">
                Topic Frequency Chart
              </h2>
              <div className="h-72">
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 8, right: 16, left: -12, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="topic" stroke="#94a3b8" fontSize={11} />
                      <YAxis stroke="#94a3b8" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0A161D',
                          borderColor: '#14B8A6',
                          borderRadius: '0.75rem',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="appearances" name="Papers Appeared" fill="#14B8A6" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="marks" name="Total Marks" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-xs text-slate-400 py-12 text-center">No PYQ frequency records yet.</p>
                )}
              </div>
            </div>

            <div className="lg:col-span-4 studio-card p-6 space-y-3">
              <h2 className="font-display text-base font-bold text-white">
                Papers Included ({analysis.included_papers.length})
              </h2>
              <div className="space-y-2">
                {analysis.included_papers.map((p: any) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl border border-slate-800 bg-obsidian-950/75 text-xs"
                  >
                    <p className="font-semibold text-white">{p.title}</p>
                    <p className="text-slate-400 mt-0.5 font-mono">
                      {p.exam_year} · {p.exam_session}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-white">
              Topic-Wise Question Collections
            </h2>
            {analysis.topic_frequencies.map((tf: any) => (
              <div key={tf.topic_id} className="studio-card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-mono text-teal-400">
                      Module {tf.module_number ?? '—'}
                    </span>
                    <h3 className="font-display text-base font-bold text-white">{tf.topic_title}</h3>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span className="px-2.5 py-1 rounded-lg bg-teal-500/15 text-teal-300">
                      {tf.appearance_count} Paper(s)
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300">
                      Years: {tf.years.length > 0 ? tf.years.join(', ') : 'None'}
                    </span>
                  </div>
                </div>

                {tf.questions.length > 0 && (
                  <ul className="space-y-1.5 text-xs text-slate-300 border-t border-slate-800 pt-3">
                    {tf.questions.map((q: any) => (
                      <li key={q.id}>
                        <span className="font-mono text-amber-300">[{q.exam_year} · {q.marks}m]</span>{' '}
                        {q.question_text}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
