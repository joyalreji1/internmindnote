import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '@/context/AuthContext';
import {
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  FileSearch,
  Flame,
  Layers,
  Network,
  Sparkles,
  Video,
} from 'lucide-react';

const PREVIEW_MODES = {
  QUICK_REVISION: {
    label: 'Quick Revision',
    badge: '2-Min Snapshot',
    points: [
      'Slow Start grows cwnd exponentially (1 MSS → 2 → 4 → ...) until reaching ssthresh.',
      'Congestion Avoidance applies AIMD: +1 MSS per RTT cleanly; halves window on packet loss.',
      'Triple duplicate ACK triggers Fast Retransmit without waiting for full RTO timeout.',
    ],
  },
  BEGINNER_FRIENDLY: {
    label: 'Beginner Friendly',
    badge: 'First Principles',
    points: [
      'Think of cwnd as a highway lane limit: TCP starts cautious, doubles speed when roads are clear, and taps brakes immediately when congestion appears.',
      'Two loss signals exist: mild slowdown (3 duplicate ACKs) cuts speed in half, while severe timeout resets speed back to 1 MSS.',
    ],
  },
  EXAM_READY: {
    label: 'Exam Ready',
    badge: 'Structured Answer',
    points: [
      '1. Definition: Dynamic sender-side window limiting unacknowledged bytes in flight.',
      '2. Phase Transition: Exponential growth while cwnd < ssthresh; linear AIMD growth above threshold.',
      '3. Source Citation: Sample ITT301 Notes PDF — Page 8 & Lecture Timeline 06:40.',
    ],
  },
} as const;

const SAMPLE_PYQ_DATA = [
  { topic: 'TCP Congestion Control', papers: 3, marks: 27 },
  { topic: 'Link-State vs RIP', papers: 2, marks: 14 },
  { topic: 'CIDR Route Aggregation', papers: 1, marks: 7 },
  { topic: 'DNS Resolution', papers: 1, marks: 7 },
];

export const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const [previewMode, setPreviewMode] = useState<keyof typeof PREVIEW_MODES>('BEGINNER_FRIENDLY');

  const features = [
    {
      icon: Sparkles,
      title: 'One Topic, Three Learning Modes',
      desc: 'Switch any syllabus topic instantly between Quick Revision, Beginner Friendly, and Exam Ready structured answers.',
    },
    {
      icon: FileSearch,
      title: 'PYQ Frequency Analyzer',
      desc: 'Extract questions from uploaded PYQ PDFs, group recurring concepts, and inspect historical paper frequency.',
    },
    {
      icon: Flame,
      title: 'Explainable Importance Ranking',
      desc: 'Transparent scoring combining PYQ appearances, marks weighting, study material depth, and lecture coverage.',
    },
    {
      icon: Video,
      title: 'YouTube Lecture Intelligence',
      desc: 'Map curated video lectures and timestamps directly to modules, clearly flagging when captions are unavailable.',
    },
    {
      icon: Bot,
      title: 'Source-Cited Study Assistant',
      desc: 'Ask follow-up exam questions grounded strictly in uploaded PDFs and syllabus chunks with citations.',
    },
    {
      icon: Layers,
      title: 'KTU Exam Heatmap & Planner',
      desc: 'Color-coded module heatmaps and personalized revision blocks prioritized by unfinished high-yield topics.',
    },
  ];

  const steps = [
    { num: '01', title: 'Select Scheme & Branch', detail: 'Choose KTU admission scheme, branch, semester S1–S8, and subjects.' },
    { num: '02', title: 'Index Course Sources', detail: 'Combine syllabus PDFs, notes PDFs, PYQs, and YouTube lectures.' },
    { num: '03', title: 'Rank Exam Priorities', detail: 'Spot Very Important vs Additional topics via explainable scoring.' },
    { num: '04', title: 'Master & Practice', detail: 'Switch note modes, review citations, and query the grounded AI tutor.' },
  ];

  return (
    <div className="min-h-screen bg-obsidian-950 text-slate-100 mindmap-grid">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-teal-500/15 bg-obsidian-950/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-400 to-cyan-500 text-obsidian-950 flex items-center justify-center">
              <Network className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display font-bold text-base text-white tracking-tight">
                KTU MINDMAP AI
              </span>
              <span className="hidden sm:inline ml-2 text-[11px] font-mono text-teal-400">
                Study Smart. Understand Faster. Score Better.
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-300">
            <a href="#features" className="hover:text-teal-300 transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-teal-300 transition-colors">
              How It Works
            </a>
            <a href="#preview" className="hover:text-teal-300 transition-colors">
              Notes &amp; PYQ Preview
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-obsidian-950 font-semibold text-xs transition-colors"
              >
                Open Dashboard
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="px-3.5 py-2 rounded-xl border border-slate-700 hover:border-teal-400/50 text-xs font-medium text-slate-200 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/auth"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-obsidian-950 font-semibold text-xs transition-colors"
                >
                  Start Learning
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-24">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[680px] h-[340px] rounded-full bg-teal-500/15 blur-[120px] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-8 relative">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="max-w-3xl mx-auto text-center space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-teal-500/30 bg-teal-500/10 text-teal-300 text-xs font-mono">
              <Sparkles className="w-3.5 h-3.5" />
              Syllabus + Study PDFs + YouTube Lectures + PYQ Analysis
            </div>

            <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white leading-[1.08]">
              Your Entire KTU Semester,{' '}
              <span className="bg-gradient-to-r from-teal-300 via-cyan-300 to-amber-300 bg-clip-text text-transparent">
                Simplified by AI.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl mx-auto">
              From lengthy PDFs to smart exam-ready notes. One intelligent learning platform for every KTU student.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
              <Link
                to={user ? '/dashboard' : '/auth'}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-obsidian-950 font-bold text-sm shadow-lg shadow-teal-500/20 transition-all"
              >
                Start Learning
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-700 bg-obsidian-900/70 hover:border-teal-400/40 text-slate-200 font-semibold text-sm transition-colors"
              >
                Explore Features
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Supported Semesters Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 pb-16">
        <div className="studio-card p-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-teal-400">
              Full Degree Coverage
            </p>
            <h2 className="font-display text-lg font-bold text-white mt-0.5">
              Supported Semesters &amp; Engineering Branches
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              KTU 2024 &amp; 2019 Schemes · CSE, IT, ECE, EEE, ME, CE
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'].map((sem) => (
              <span
                key={sem}
                className="px-3.5 py-2 rounded-xl border border-teal-500/25 bg-obsidian-950 text-xs font-mono font-semibold text-teal-300"
              >
                {sem}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Features Bento Grid */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-8 py-14">
        <div className="max-w-2xl mb-10">
          <span className="text-xs font-mono uppercase tracking-wider text-teal-400">
            Platform Architecture
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            Built Around Real Exam Preparation Workflows
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="studio-card studio-card-hover p-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-teal-500/15 border border-teal-500/30 text-teal-300 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display text-base font-bold text-white">{feat.title}</h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-8 py-14">
        <div className="max-w-2xl mb-10">
          <span className="text-xs font-mono uppercase tracking-wider text-amber-400">
            4-Node Learning Pipeline
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            How KTU MINDMAP AI Works
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map((s) => (
            <div key={s.num} className="studio-card p-6 border-l-2 border-l-teal-400 space-y-2">
              <span className="font-mono text-xs font-bold text-amber-400">STEP {s.num}</span>
              <h3 className="font-display text-base font-bold text-white">{s.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{s.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Notes & PYQ Preview */}
      <section id="preview" className="max-w-7xl mx-auto px-4 sm:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* AI Notes Preview */}
          <div className="lg:col-span-7 studio-card p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-mono text-teal-400 uppercase">
                  Sample AI Notes Preview
                </span>
                <h3 className="font-display text-lg font-bold text-white mt-0.5">
                  TCP Congestion Control &amp; AIMD (ITT301 Sample)
                </h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(PREVIEW_MODES) as Array<keyof typeof PREVIEW_MODES>).map((m) => (
                  <button
                    key={m}
                    onClick={() => setPreviewMode(m)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      previewMode === m
                        ? 'bg-teal-500 text-obsidian-950 font-semibold'
                        : 'bg-obsidian-950 text-slate-300 border border-slate-700 hover:border-teal-500/40'
                    }`}
                  >
                    {PREVIEW_MODES[m].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-teal-500/20 bg-obsidian-950/80 p-5 space-y-3">
              <span className="inline-flex px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/25 text-[11px] font-mono">
                {PREVIEW_MODES[previewMode].badge}
              </span>
              <ul className="space-y-2.5">
                {PREVIEW_MODES[previewMode].points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5 text-sm text-slate-200 leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-1" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* PYQ Analysis Preview */}
          <div className="lg:col-span-5 studio-card p-6 space-y-4">
            <div>
              <span className="text-[11px] font-mono text-amber-400 uppercase">
                Sample PYQ Frequency Preview
              </span>
              <h3 className="font-display text-lg font-bold text-white mt-0.5">
                Topic Appearance Chart (Sample Papers)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Past frequency reflects uploaded sample papers only and does not guarantee future exam questions.
              </p>
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={SAMPLE_PYQ_DATA} layout="vertical" margin={{ left: 10, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis type="number" stroke="#94a3b8" fontSize={11} />
                  <YAxis type="category" dataKey="topic" width={125} stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0A161D',
                      borderColor: '#14B8A6',
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="papers" name="Paper Count" fill="#14B8A6" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-teal-500/15 bg-obsidian-900/60 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-teal-400" />
            <span className="font-semibold text-slate-200">KTU MINDMAP AI</span>
            <span>· Independent AI Study Platform</span>
          </div>
          <p>Source-grounded RAG notes, PYQ analytics &amp; lecture mapping.</p>
        </div>
      </footer>
    </div>
  );
};
