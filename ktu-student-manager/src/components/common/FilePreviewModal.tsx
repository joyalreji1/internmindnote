import React, { useEffect, useState } from 'react';
import { ManagedFileRef } from '@/types/academic';
import { readManagedFile } from '@/services/storageService';
import { formatBytes } from '@/lib/utils';
import { Button, Modal } from '@/components/ui/primitives';
import { AlertTriangle, Download, ExternalLink } from 'lucide-react';

export const FilePreviewModal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  fileRef: ManagedFileRef | null;
}> = ({ open, onClose, title, fileRef }) => {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !fileRef) {
      setObjectUrl(null);
      setError(null);
      return;
    }

    let revoked = false;
    let urlCreated: string | null = null;
    setLoading(true);
    setError(null);

    readManagedFile(fileRef)
      .then((res) => {
        if (revoked) return;
        if (res.blob) {
          urlCreated = URL.createObjectURL(res.blob);
          setObjectUrl(urlCreated);
        } else {
          setError(res.error || 'Unable to load file preview.');
        }
      })
      .catch((err) => {
        if (!revoked) setError(err instanceof Error ? err.message : 'Preview error');
      })
      .finally(() => {
        if (!revoked) setLoading(false);
      });

    return () => {
      revoked = true;
      if (urlCreated) URL.revokeObjectURL(urlCreated);
    };
  }, [open, fileRef]);

  const isPdf = fileRef?.mimeType.includes('pdf') || fileRef?.originalName.toLowerCase().endsWith('.pdf');
  const isImage = fileRef?.mimeType.startsWith('image/');

  const handleDownload = () => {
    if (!objectUrl || !fileRef) return;
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = fileRef.originalName;
    a.click();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={
        fileRef
          ? `${fileRef.originalName} · ${formatBytes(fileRef.sizeBytes)} · Stored in ${fileRef.backing}`
          : undefined
      }
      maxWidthClass="max-w-4xl"
    >
      {loading ? (
        <div className="py-16 text-center text-sm text-muted-foreground">Loading local file...</div>
      ) : error ? (
        <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 p-5 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <p className="font-semibold text-foreground">File Preview Unavailable</p>
            <p className="text-muted-foreground">{error}</p>
          </div>
        </div>
      ) : objectUrl ? (
        <div className="space-y-3">
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => window.open(objectUrl, '_blank')}>
              <ExternalLink className="w-3.5 h-3.5" />
              Open in New Tab
            </Button>
            <Button size="sm" onClick={handleDownload}>
              <Download className="w-3.5 h-3.5" />
              Download
            </Button>
          </div>

          <div className="rounded-xl border border-border bg-muted/20 overflow-hidden flex items-center justify-center min-h-[360px]">
            {isImage ? (
              <img
                src={objectUrl}
                alt={fileRef?.originalName}
                className="max-h-[65vh] w-auto object-contain"
              />
            ) : isPdf ? (
              <iframe
                src={objectUrl}
                title={fileRef?.originalName}
                className="w-full h-[65vh] border-0"
              />
            ) : (
              <p className="text-xs text-muted-foreground p-6">
                Preview is available for PDF and images. Use Download or Open in New Tab to view this file.
              </p>
            )}
          </div>
        </div>
      ) : null}
    </Modal>
  );
};
