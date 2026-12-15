import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HubProject } from '@/config/projects';
import { AlertTriangle, ArrowLeft, ExternalLink, RotateCw } from 'lucide-react';

interface IframeWorkspaceProps {
  project: HubProject;
  reloadKey: number;
  onReload: () => void;
}

export const IframeWorkspace: React.FC<IframeWorkspaceProps> = ({
  project,
  reloadKey,
  onReload,
}) => {
  const [reachable, setReachable] = useState<boolean | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    setReachable(null);
    setLoaded(false);

    fetch(project.url, { mode: 'no-cors' })
      .then(() => {
        if (active) setReachable(true);
      })
      .catch(() => {
        if (active) setReachable(false);
      });

    return () => {
      active = false;
    };
  }, [project.url, reloadKey]);

  if (reachable === false) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-slate-50">
        <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 shadow-card p-7 space-y-4">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-navy-900">
              {project.name} is not running on {project.url}
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              {project.startupHint}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              onClick={onReload}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold"
            >
              <RotateCw className="w-3.5 h-3.5" />
              Retry Connection
            </button>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Return to Hub
            </Link>
            <a
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold"
            >
              Open Direct URL <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex-1 flex flex-col bg-slate-100">
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-50 z-10 pointer-events-none">
          <div className="text-center space-y-2">
            <div className="w-8 h-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin mx-auto" />
            <p className="text-xs font-medium text-slate-500">
              Loading {project.name} ({project.url})...
            </p>
          </div>
        </div>
      )}
      <iframe
        key={`${project.id}-${reloadKey}`}
        src={project.url}
        title={project.name}
        onLoad={() => setLoaded(true)}
        allow="clipboard-read; clipboard-write; fullscreen"
        className="w-full flex-1 min-h-[calc(100vh-4rem)] border-0 bg-white"
      />
    </div>
  );
};
