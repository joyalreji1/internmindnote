import React from 'react';
import { Briefcase, GraduationCap, Network } from 'lucide-react';

export interface HubProject {
  id: 'interndesk' | 'ktu-student-manager' | 'ktu-mindmap-ai';
  name: string;
  tagline: string;
  description: string;
  url: string;
  portLabel: string;
  techStack: string[];
  startupHint: string;
  icon: React.ElementType;
  accent: {
    topBorder: string;
    iconBg: string;
    badge: string;
    button: string;
    ringHover: string;
  };
}

const interndeskUrl = import.meta.env.VITE_INTERNDESK_URL || 'http://localhost:5173';
const ktuManagerUrl = import.meta.env.VITE_KTU_MANAGER_URL || 'http://localhost:5174';
const mindmapAiUrl = import.meta.env.VITE_MINDMAP_AI_URL || 'http://localhost:5175';

export const HUB_PROJECTS: HubProject[] = [
  {
    id: 'interndesk',
    name: 'InternDesk',
    tagline: 'Centralized Internship Management Platform',
    description:
      'Our internship management project connecting students, hiring employers, and institutional placement governance with Spring Boot JWT authentication, eligibility screening, and payment workflows.',
    url: interndeskUrl,
    portLabel: import.meta.env.VITE_INTERNDESK_URL ? 'Deployed URL' : 'Frontend :5173 · API :8080',
    techStack: ['React + TypeScript', 'Spring Boot 3.2', 'JWT + H2/MySQL'],
    startupHint:
      'Start Spring Boot backend on :8080 and Vite frontend on :5173 inside INTERNDESK.',
    icon: Briefcase,
    accent: {
      topBorder: 'border-t-4 border-t-blue-600',
      iconBg: 'bg-blue-50 text-blue-600 border border-blue-100',
      badge: 'bg-blue-50 text-blue-700 border-blue-200',
      button: 'bg-blue-600 hover:bg-blue-700 text-white',
      ringHover: 'hover:border-blue-300',
    },
  },
  {
    id: 'ktu-student-manager',
    name: 'KTU Student Academic Manager',
    tagline: 'Local-First Academic Companion (S1–S8)',
    description:
      'Independent local-first personal academic companion for APJ Abdul Kalam Technological University (KTU) B.Tech students across S1–S8, featuring Dexie/IndexedDB storage, SGPA/CGPA, attendance, internal marks, and ZIP backups.',
    url: ktuManagerUrl,
    portLabel: import.meta.env.VITE_KTU_MANAGER_URL ? 'Deployed URL' : 'Frontend :5174 (Local-First)',
    techStack: ['React + TypeScript', 'Dexie / IndexedDB', 'PWA + Recharts'],
    startupHint:
      'Run `npx vite --port 5174 --strictPort` inside ktu-student-manager.',
    icon: GraduationCap,
    accent: {
      topBorder: 'border-t-4 border-t-indigo-600',
      iconBg: 'bg-indigo-50 text-indigo-600 border border-indigo-100',
      badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      button: 'bg-indigo-600 hover:bg-indigo-700 text-white',
      ringHover: 'hover:border-indigo-300',
    },
  },
  {
    id: 'ktu-mindmap-ai',
    name: 'KTU MINDMAP AI',
    tagline: 'Study Smart. Understand Faster. Score Better.',
    description:
      'AI-powered educational study platform for KTU students combining syllabus PDFs, study notes, YouTube lectures, and PYQs into 3-mode notes, explainable topic ranking, an Exam Heatmap, and grounded RAG Q&A.',
    url: mindmapAiUrl,
    portLabel: import.meta.env.VITE_MINDMAP_AI_URL ? 'Deployed URL' : 'Frontend :5175 · API :8000',
    techStack: ['React + TypeScript', 'FastAPI + SQLAlchemy', 'RAG + Recharts'],
    startupHint:
      'Start FastAPI backend on :8000 and Vite frontend on :5175 inside ktu-mindmap-ai.',
    icon: Network,
    accent: {
      topBorder: 'border-t-4 border-t-teal-600',
      iconBg: 'bg-teal-50 text-teal-600 border border-teal-100',
      badge: 'bg-teal-50 text-teal-700 border-teal-200',
      button: 'bg-teal-600 hover:bg-teal-700 text-white',
      ringHover: 'hover:border-teal-300',
    },
  },
];
