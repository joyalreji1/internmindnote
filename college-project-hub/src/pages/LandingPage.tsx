import React, { useEffect, useState } from 'react';
import { HUB_PROJECTS } from '@/config/projects';
import { HubNavbar } from '@/components/HubNavbar';
import { ProjectCard } from '@/components/ProjectCard';
import { CheckCircle2, Layers, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react';

export const LandingPage: React.FC = () => {
  const [statusMap, setStatusMap] = useState<Record<string, boolean | null>>({});

  const checkAllStatuses = () => {
    const initial: Record<string, boolean | null> = {};
    for (const p of HUB_PROJECTS) initial[p.id] = null;
    setStatusMap(initial);

    HUB_PROJECTS.forEach((proj) => {
      fetch(proj.url, { mode: 'no-cors' })
        .then(() => setStatusMap((prev) => ({ ...prev, [proj.id]: true })))
        .catch(() => setStatusMap((prev) => ({ ...prev, [proj.id]: false })));
    });
  };

  useEffect(() => {
    checkAllStatuses();
  }, []);

  const onlineCount = Object.values(statusMap).filter((v) => v === true).length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <HubNavbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-navy-950 via-navy-900 to-navy-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-22">
          <div className="max-w-3xl mx-auto text-center space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/15 border border-blue-400/25 text-blue-200 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              Unified Campus Ecosystem · 3 Integrated Applications
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white">
              College Project Hub
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl mx-auto">
              Three independent college projects—covering internship placements, local-first academic
              management, and AI-powered exam preparation—integrated into one unified platform.
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-slate-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                {onlineCount} of {HUB_PROJECTS.length} services reachable
              </span>
              <button
                onClick={checkAllStatuses}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh Status
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Three Visually Distinct Project Cards */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-10 pb-16 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {HUB_PROJECTS.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              isOnline={statusMap[project.id] ?? null}
            />
          ))}
        </div>

        {/* Architecture Info Strip */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 sm:p-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-navy-900">
                  Zero-Modification Integration
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Each application runs independently on its dedicated localhost port and backend without altering original codebases.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-navy-900">
                  Preserved APIs &amp; Auth
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  InternDesk keeps its Spring Boot JWT API (:8080), KTU Manager uses local IndexedDB, and MINDMAP AI connects to FastAPI (:8000).
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-navy-900">
                  Seamless Workspace Switching
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Open any project directly inside the Hub frame with one-click navigation back to the dashboard or into a dedicated tab.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-navy-950 text-slate-400 border-t border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <p className="font-medium text-slate-300">
            College Project Hub — Unified Academic &amp; Career Platform
          </p>
          <p>InternDesk (:5173) · KTU Student Academic Manager (:5174) · KTU MINDMAP AI (:5175)</p>
        </div>
      </footer>
    </div>
  );
};
