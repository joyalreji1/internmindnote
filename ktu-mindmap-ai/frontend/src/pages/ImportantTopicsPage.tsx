import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { SubjectSummary } from '@/types';
import { ArrowRight, Flame } from 'lucide-react';

export const ImportantTopicsPage: React.FC = () => {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState<SubjectSummary[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [topics, setTopics] = useState<any[]>([]);
  const [filterCat, setFilterCat] = useState('ALL');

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
    api.getImportantTopics(selectedId).then(setTopics).catch(() => setTopics([]));
  }, [selectedId]);

  const filtered = topics.filter((t) => filterCat === 'ALL' || t.category === filterCat);

  return (
    <div className="space-y-6">
      <div className="studio-card p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-l-4 border-l-amber-400">
        <div>
          <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <Flame className="w-5 h-5 text-amber-400" />
            Explainable Important-Topic Ranking
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Transparent prioritization combining PYQ frequency (40%), marks distribution (25%), study material coverage (20%), and lecture availability (15%).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            className="studio-select sm:w-64"
            value={selectedId ?? ''}
            onChange={(e) => setSelectedId(Number(e.target.value))}
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.course_code} — {s.title}
              </option>
            ))}
          </select>
          <select
            className="studio-select sm:w-44"
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
          >
            <option value="ALL">All Categories</option>
            <option value="Very Important">Very Important</option>
            <option value="Important">Important</option>
            <option value="Additional">Additional</option>
          </select>
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((item) => (
          <div key={item.topic_id} className="studio-card p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold border ${
                      item.category === 'Very Important'
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                        : item.category === 'Important'
                          ? 'bg-teal-500/15 text-teal-300 border-teal-500/35'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    {item.category} · Score {item.score}/100
                  </span>
                  <span className="text-xs font-mono text-slate-400">
                    Module {item.module_number ?? '—'} · {item.pyq_appearances} PYQ appearances
                    {item.years.length > 0 ? ` (${item.years.join(', ')})` : ''}
                  </span>
                </div>
                <h3 className="font-display text-base font-bold text-white mt-1.5">
                  {item.topic_title}
                </h3>
              </div>

              {selectedId && (
                <Link
                  to={`/subjects/${selectedId}?topic=${item.topic_id}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-500/15 text-teal-300 border border-teal-500/30 hover:bg-teal-500/25 text-xs font-semibold shrink-0"
                >
                  Open Study Notes
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>

            <p className="text-xs text-slate-300">{item.reason}</p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800 text-[11px] font-mono text-slate-400">
              <div>PYQ Freq: {item.breakdown.pyq_frequency}/40</div>
              <div>Marks Weight: {item.breakdown.marks_distribution}/25</div>
              <div>Material Depth: {item.breakdown.syllabus_material_coverage}/20</div>
              <div>Video Lecture: {item.breakdown.lecture_availability}/15</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
