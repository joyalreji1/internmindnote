import React from 'react';
import { Link } from 'react-router-dom';
import { HubProject } from '@/config/projects';
import { ArrowRight, ExternalLink } from 'lucide-react';

interface ProjectCardProps {
  project: HubProject;
  isOnline: boolean | null;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project, isOnline }) => {
  const Icon = project.icon;

  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200 shadow-card hover:shadow-card-hover hover:-translate-y-1 transition-all duration-200 p-7 flex flex-col justify-between ${project.accent.topBorder} ${project.accent.ringHover}`}
    >
      <div>
        <div className="flex items-start justify-between gap-3 mb-5">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${project.accent.iconBg}`}>
            <Icon className="w-6 h-6" />
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium ${
                isOnline === true
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : isOnline === false
                    ? 'bg-slate-100 text-slate-600 border-slate-200'
                    : 'bg-slate-50 text-slate-500 border-slate-200'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isOnline === true
                    ? 'bg-emerald-500'
                    : isOnline === false
                      ? 'bg-slate-400'
                      : 'bg-amber-400 animate-pulse'
                }`}
              />
              {isOnline === true ? 'Running' : isOnline === false ? 'Offline' : 'Checking'}
            </span>
          </div>
        </div>

        <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-400">
          {project.portLabel}
        </p>
        <h2 className="font-display text-xl font-bold text-navy-900 mt-1">{project.name}</h2>
        <p className="text-xs font-medium text-slate-500 mt-0.5">{project.tagline}</p>

        <p className="text-sm text-slate-600 mt-3.5 leading-relaxed">{project.description}</p>

        <div className="mt-5 flex flex-wrap gap-1.5">
          {project.techStack.map((tech) => (
            <span
              key={tech}
              className={`px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${project.accent.badge}`}
            >
              {tech}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-7 pt-5 border-t border-slate-100 flex items-center gap-2.5">
        <Link
          to={`/projects/${project.id}`}
          className={`flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-xs ${project.accent.button}`}
        >
          <span>Open Project</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
        <a
          href={project.url}
          target="_blank"
          rel="noopener noreferrer"
          className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 hover:text-navy-900 transition-colors"
          title={`Open ${project.name} directly at ${project.url}`}
          aria-label={`Open ${project.name} in new tab`}
        >
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
};
