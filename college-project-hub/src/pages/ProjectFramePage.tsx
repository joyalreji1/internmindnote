import React, { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { HUB_PROJECTS } from '@/config/projects';
import { HubNavbar } from '@/components/HubNavbar';
import { IframeWorkspace } from '@/components/IframeWorkspace';

export const ProjectFramePage: React.FC = () => {
  const { projectId } = useParams();
  const [reloadKey, setReloadKey] = useState(0);

  const project = HUB_PROJECTS.find((p) => p.id === projectId);
  if (!project) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <HubNavbar activeProject={project} onReloadFrame={() => setReloadKey((k) => k + 1)} />
      <IframeWorkspace
        project={project}
        reloadKey={reloadKey}
        onReload={() => setReloadKey((k) => k + 1)}
      />
    </div>
  );
};
