import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/services/api';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Flame,
  Layers,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getDashboard()
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="py-20 text-center text-sm text-slate-400">
        Loading your KTU personalized workspace...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="studio-card p-8 text-center text-sm text-slate-300">
        Unable to load dashboard. Try refreshing or adjusting your branch/semester.
      </div>
    );
  }

  const { profile, stats, subjects, heatmap, revision_planner, recently_viewed_notes } = data;

  const badgeForCategory = (cat: string) => {
    if (cat === 'Very Important') {
      return 'bg-amber-500/15 text-amber-300 border-amber-500/35 hover:bg-amber-500/25';
    }
    if (cat === 'Important') {
      return 'bg-teal-500/15 text-teal-300 border-teal-500/35 hover:bg-teal-500/25';
    }
    return 'bg-slate-800/80 text-slate-300 border-slate-700 hover:border-slate-500';
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="studio-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-l-4 border-l-teal-400">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-teal-400 uppercase tracking-wider">
            <span>{profile.scheme_code}</span>
            <span>·</span>
            <span>{profile.branch_code}</span>
            <span>·</span>
            <span>{profile.semester_code}</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-white mt-1">
            Personalized Study Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Showing subjects, exam heatmap, and prioritized revision schedule for your active semester.
          </p>
        </div>
        <Link
          to="/onboarding"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-700 hover:border-teal-400/50 text-xs font-semibold text-slate-200 shrink-0"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-teal-400" />
          Switch Branch / Sem
        </Link>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5">
        {[
          { label: 'Subjects', value: stats.total_subjects, accent: 'text-white' },
          { label: 'Total Modules', value: stats.total_modules, accent: 'text-white' },
          { label: 'Notes Ready', value: stats.notes_generated, accent: 'text-teal-300' },
          { label: 'Completed Modules', value: stats.completed_modules, accent: 'text-emerald-300' },
          { label: 'Study Progress', value: `${stats.study_progress_percent}%`, accent: 'text-cyan-300' },
          { label: 'High-Yield Left', value: stats.important_topics_remaining, accent: 'text-amber-300' },
        ].map((kpi) => (
          <div key={kpi.label} className="studio-card p-4">
            <p className="text-[11px] font-mono text-slate-400">{kpi.label}</p>
            <p className={`font-display text-2xl font-bold mt-1 tabular-nums ${kpi.accent}`}>
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Subjects Grid */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-teal-400" />
          Your Semester Subjects
        </h2>

        {subjects.length === 0 ? (
          <div className="studio-card p-8 text-center space-y-3">
            <p className="text-sm text-slate-300">
              No subjects found for {profile.scheme_code} · {profile.branch_code} · {profile.semester_code}.
            </p>
            <Link
              to="/onboarding"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 text-obsidian-950 font-semibold text-xs"
            >
              Change Branch / Semester
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {subjects.map((sub: any) => (
              <Link
                key={sub.id}
                to={`/subjects/${sub.id}`}
                className="studio-card studio-card-hover p-5 flex items-center justify-between gap-4 group"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-teal-500/15 text-teal-300 font-mono text-[11px] font-semibold">
                      {sub.course_code}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {sub.credits} credits · {sub.module_count} modules
                    </span>
                    {sub.is_sample_data && (
                      <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[10px] font-mono">
                        Sample Data
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-base font-bold text-white group-hover:text-teal-300 transition-colors truncate">
                    {sub.title}
                  </h3>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-300 group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* KTU Exam Heatmap + Smart Preparation Planner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* KTU Exam Heatmap */}
        <div className="lg:col-span-7 studio-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-400" />
                KTU Exam Heatmap
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Module-by-module topic priority map based on uploaded PYQs &amp; syllabus coverage.
              </p>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-mono">
              <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                Very Important
              </span>
              <span className="px-2 py-0.5 rounded bg-teal-500/15 text-teal-300 border border-teal-500/30">
                Important
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                Additional
              </span>
            </div>
          </div>

          {heatmap.length === 0 ? (
            <p className="text-xs text-slate-400 py-6">No modules indexed for your selected subjects yet.</p>
          ) : (
            <div className="space-y-3">
              {heatmap.map((mod: any) => (
                <div
                  key={mod.module_id}
                  className="rounded-xl border border-slate-800 bg-obsidian-950/75 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-200">
                      {mod.subject_code} · Module {mod.module_number}: {mod.module_title}
                    </span>
                    {mod.completed && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300 font-mono">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Done
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {mod.topics.map((t: any) => (
                      <Link
                        key={t.id}
                        to={`/subjects/${mod.subject_id}?topic=${t.id}`}
                        className={`px-2.5 py-1 rounded-lg border text-xs transition-colors ${badgeForCategory(
                          t.category
                        )}`}
                        title={`Score: ${t.score} (${t.category})`}
                      >
                        {t.title}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Smart Exam Preparation Planner + Recently Viewed */}
        <div className="lg:col-span-5 space-y-5">
          <div className="studio-card p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-teal-400" />
                Smart Exam Preparation Planner
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Recommended study order prioritizing uncompleted high-importance modules.
              </p>
            </div>
            {revision_planner.length === 0 ? (
              <p className="text-xs text-emerald-300 py-3">
                All indexed modules in your active subjects are completed!
              </p>
            ) : (
              <div className="space-y-2.5">
                {revision_planner.map((blk: any) => (
                  <Link
                    key={blk.module_id}
                    to={`/subjects/${blk.subject_id}`}
                    className="block rounded-xl border border-slate-800 hover:border-teal-400/40 bg-obsidian-950/75 p-3.5 transition-colors"
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-amber-300">{blk.slot} · ~{blk.estimated_hours}h</span>
                      <span className="text-teal-400">{blk.subject_code} M{blk.module_number}</span>
                    </div>
                    <p className="text-xs font-semibold text-white mt-1">{blk.module_title}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                      Priority Focus: {blk.focus_topic}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="studio-card p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              Recently Generated Notes
            </h2>
            {recently_viewed_notes.length === 0 ? (
              <p className="text-xs text-slate-400">Open a subject to generate AI notes.</p>
            ) : (
              <div className="space-y-2">
                {recently_viewed_notes.map((n: any) => (
                  <Link
                    key={n.id}
                    to={`/subjects/${n.subject_id}?topic=${n.topic_id}`}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-800 hover:border-teal-400/40 bg-obsidian-950/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-white truncate">{n.topic_title}</p>
                      <p className="text-[10px] font-mono text-slate-400">
                        {n.mode.replace('_', ' ')}
                      </p>
                    </div>
                    <Layers className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
