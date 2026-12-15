import React, { useEffect, useState } from 'react';
import { api } from '@/services/api';
import { toast } from 'sonner';
import { FileUp, PlusCircle, ShieldCheck, Video } from 'lucide-react';

export const AdminCmsPage: React.FC = () => {
  const [overview, setOverview] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Quick Curriculum Forms
  const [subScheme, setSubScheme] = useState('KTU_2024');
  const [subBranch, setSubBranch] = useState('CSE');
  const [subSem, setSubSem] = useState('S5');
  const [subCode, setSubCode] = useState('');
  const [subTitle, setSubTitle] = useState('');

  const [modSubjectId, setModSubjectId] = useState('');
  const [modNum, setModNum] = useState('1');
  const [modTitle, setModTitle] = useState('');

  const [topicModId, setTopicModId] = useState('');
  const [topicTitle, setTopicTitle] = useState('');
  const [topicKeywords, setTopicKeywords] = useState('');

  // Upload Forms
  const [uploadKind, setUploadKind] = useState<'SYLLABUS' | 'STUDY_PDF' | 'PYQ'>('STUDY_PDF');
  const [uploadSubjId, setUploadSubjId] = useState('');
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadYear, setUploadYear] = useState('2024');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // YouTube Video Form
  const [vidSubjId, setVidSubjId] = useState('');
  const [vidModId, setVidModId] = useState('');
  const [vidUrl, setVidUrl] = useState('');
  const [vidTitle, setVidTitle] = useState('');
  const [vidTranscript, setVidTranscript] = useState('');

  const load = () => {
    api
      .adminOverview()
      .then((res) => {
        setOverview(res);
        if (res.subjects[0] && !modSubjectId) {
          setModSubjectId(String(res.subjects[0].id));
          setUploadSubjId(String(res.subjects[0].id));
          setVidSubjId(String(res.subjects[0].id));
        }
        if (res.modules[0] && !topicModId) {
          setTopicModId(String(res.modules[0].id));
        }
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Admin overview failed.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.adminAddSubject({
        scheme_code: subScheme,
        branch_code: subBranch,
        semester_code: subSem,
        course_code: subCode,
        title: subTitle,
      });
      toast.success('Subject created.');
      setSubCode('');
      setSubTitle('');
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleAddModule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.adminAddModule({
        subject_id: Number(modSubjectId),
        module_number: Number(modNum),
        title: modTitle,
      });
      toast.success('Module added.');
      setModTitle('');
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleAddTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.adminAddTopic({
        module_id: Number(topicModId),
        title: topicTitle,
        syllabus_keywords: topicKeywords,
      });
      toast.success('Topic added & importance re-evaluated.');
      setTopicTitle('');
      setTopicKeywords('');
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile || !uploadSubjId) {
      toast.error('Select subject and PDF file.');
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append('subject_id', uploadSubjId);
      form.append('title', uploadTitle || uploadFile.name);
      form.append('file', uploadFile);
      let res;
      if (uploadKind === 'SYLLABUS') {
        res = await api.adminUploadSyllabus(form);
      } else if (uploadKind === 'STUDY_PDF') {
        res = await api.adminUploadNotes(form);
      } else {
        form.append('exam_year', uploadYear);
        res = await api.adminUploadPyq(form);
      }
      toast.info(`Processing status: ${res.status} — ${res.note}`);
      setUploadTitle('');
      setUploadFile(null);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleAddVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.adminAddVideo({
        subject_id: Number(vidSubjId),
        module_id: vidModId ? Number(vidModId) : null,
        title: vidTitle,
        video_url: vidUrl,
        transcript_text: vidTranscript,
      });
      toast.success(`Video saved (Transcript status: ${res.transcript_status}).`);
      setVidUrl('');
      setVidTitle('');
      setVidTranscript('');
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save video.');
    }
  };

  const togglePublishNote = async (noteId: number, current: boolean) => {
    await api.adminUpdateNote(noteId, { is_published: !current });
    toast.success(!current ? 'Note published.' : 'Note unpublished.');
    load();
  };

  if (loading || !overview) {
    return <div className="py-16 text-center text-sm text-slate-400">Loading Admin CMS...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="studio-card p-6 border-l-4 border-l-amber-400">
        <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-amber-400" />
          Admin Content &amp; Processing Console
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Manage branches, subjects, modules, PDFs, PYQs, YouTube lectures, AI indexing statuses, and generated note publishing.
        </p>
      </div>

      {/* Curriculum Builders */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <form onSubmit={handleAddSubject} className="studio-card p-5 space-y-3">
          <h2 className="font-display text-sm font-bold text-white flex items-center gap-1.5">
            <PlusCircle className="w-4 h-4 text-teal-400" />
            Add Subject
          </h2>
          <div className="grid grid-cols-3 gap-2">
            <select className="studio-select text-xs" value={subScheme} onChange={(e) => setSubScheme(e.target.value)}>
              <option value="KTU_2024">2024</option>
              <option value="KTU_2019">2019</option>
            </select>
            <select className="studio-select text-xs" value={subBranch} onChange={(e) => setSubBranch(e.target.value)}>
              {overview.branches.map((b: any) => (
                <option key={b.code} value={b.code}>{b.code}</option>
              ))}
            </select>
            <select className="studio-select text-xs" value={subSem} onChange={(e) => setSubSem(e.target.value)}>
              {['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <input required className="studio-input" placeholder="Course Code" value={subCode} onChange={(e) => setSubCode(e.target.value)} />
          <input required className="studio-input" placeholder="Subject Title" value={subTitle} onChange={(e) => setSubTitle(e.target.value)} />
          <button type="submit" className="w-full py-2 rounded-xl bg-teal-500 text-obsidian-950 font-semibold text-xs">
            Create Subject
          </button>
        </form>

        <form onSubmit={handleAddModule} className="studio-card p-5 space-y-3">
          <h2 className="font-display text-sm font-bold text-white flex items-center gap-1.5">
            <PlusCircle className="w-4 h-4 text-teal-400" />
            Add Module
          </h2>
          <select className="studio-select text-xs" value={modSubjectId} onChange={(e) => setModSubjectId(e.target.value)}>
            {overview.subjects.map((s: any) => (
              <option key={s.id} value={s.id}>{s.course_code} — {s.title}</option>
            ))}
          </select>
          <input required type="number" min={1} max={10} className="studio-input" placeholder="Module #" value={modNum} onChange={(e) => setModNum(e.target.value)} />
          <input required className="studio-input" placeholder="Module Title" value={modTitle} onChange={(e) => setModTitle(e.target.value)} />
          <button type="submit" className="w-full py-2 rounded-xl bg-teal-500 text-obsidian-950 font-semibold text-xs">
            Create Module
          </button>
        </form>

        <form onSubmit={handleAddTopic} className="studio-card p-5 space-y-3">
          <h2 className="font-display text-sm font-bold text-white flex items-center gap-1.5">
            <PlusCircle className="w-4 h-4 text-teal-400" />
            Add Topic
          </h2>
          <select className="studio-select text-xs" value={topicModId} onChange={(e) => setTopicModId(e.target.value)}>
            {overview.modules.map((m: any) => (
              <option key={m.id} value={m.id}>M{m.module_number}: {m.title}</option>
            ))}
          </select>
          <input required className="studio-input" placeholder="Topic Title" value={topicTitle} onChange={(e) => setTopicTitle(e.target.value)} />
          <input className="studio-input" placeholder="Keywords (comma separated)" value={topicKeywords} onChange={(e) => setTopicKeywords(e.target.value)} />
          <button type="submit" className="w-full py-2 rounded-xl bg-teal-500 text-obsidian-950 font-semibold text-xs">
            Create Topic
          </button>
        </form>
      </div>

      {/* PDF Uploader & YouTube Mapper */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleUploadDocument} className="studio-card p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
            <FileUp className="w-4 h-4 text-amber-400" />
            Upload &amp; Process PDF (Syllabus / Notes / PYQ)
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <select className="studio-select text-xs" value={uploadKind} onChange={(e) => setUploadKind(e.target.value as any)}>
              <option value="SYLLABUS">Official Syllabus PDF</option>
              <option value="STUDY_PDF">Study Material PDF</option>
              <option value="PYQ">Previous-Year Question Paper</option>
            </select>
            <select className="studio-select text-xs" value={uploadSubjId} onChange={(e) => setUploadSubjId(e.target.value)}>
              {overview.subjects.map((s: any) => (
                <option key={s.id} value={s.id}>{s.course_code} — {s.title}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input className="studio-input" placeholder="Document Title" value={uploadTitle} onChange={(e) => setUploadTitle(e.target.value)} />
            {uploadKind === 'PYQ' && (
              <input type="number" className="studio-input" placeholder="Exam Year" value={uploadYear} onChange={(e) => setUploadYear(e.target.value)} />
            )}
          </div>
          <input
            type="file"
            accept=".pdf"
            onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
            className="text-xs text-slate-300"
          />
          <button
            type="submit"
            disabled={uploading}
            className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-obsidian-950 font-bold text-xs disabled:opacity-50"
          >
            {uploading ? 'Extracting & Indexing...' : 'Upload & Trigger AI Processing'}
          </button>
        </form>

        <form onSubmit={handleAddVideo} className="studio-card p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
            <Video className="w-4 h-4 text-teal-400" />
            Add YouTube Lecture Video
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <select className="studio-select text-xs" value={vidSubjId} onChange={(e) => setVidSubjId(e.target.value)}>
              {overview.subjects.map((s: any) => (
                <option key={s.id} value={s.id}>{s.course_code} — {s.title}</option>
              ))}
            </select>
            <select className="studio-select text-xs" value={vidModId} onChange={(e) => setVidModId(e.target.value)}>
              <option value="">Module (Optional)</option>
              {overview.modules
                .filter((m: any) => String(m.subject_id) === vidSubjId)
                .map((m: any) => (
                  <option key={m.id} value={m.id}>M{m.module_number}: {m.title}</option>
                ))}
            </select>
          </div>
          <input required className="studio-input" placeholder="YouTube Video URL (https://youtube.com/watch?v=...)" value={vidUrl} onChange={(e) => setVidUrl(e.target.value)} />
          <input className="studio-input" placeholder="Title (auto-fetched if reachable)" value={vidTitle} onChange={(e) => setVidTitle(e.target.value)} />
          <textarea
            rows={2}
            className="studio-input"
            placeholder="Optional verified transcript / summary (leave empty to mark Transcript Unavailable)"
            value={vidTranscript}
            onChange={(e) => setVidTranscript(e.target.value)}
          />
          <button type="submit" className="w-full py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-obsidian-950 font-bold text-xs">
            Map Video to Module
          </button>
        </form>
      </div>

      {/* Document Processing Status & Notes Publishing */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="studio-card p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-white">Document Processing Status</h2>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {overview.documents.map((doc: any) => (
              <div key={`${doc.kind}-${doc.id}`} className="p-3 rounded-xl border border-slate-800 bg-obsidian-950/75 text-xs flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-white truncate">{doc.title}</p>
                  <p className="text-slate-400 mt-0.5 truncate">{doc.kind} · {doc.note || doc.file_name}</p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded font-mono text-[10px] shrink-0 ${
                    doc.status === 'Completed'
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : doc.status === 'Failed'
                        ? 'bg-rose-500/15 text-rose-300'
                        : 'bg-amber-500/15 text-amber-300'
                  }`}
                >
                  {doc.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="studio-card p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-white">Generated Notes Publish Control</h2>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {overview.notes.map((n: any) => (
              <div key={n.id} className="p-3 rounded-xl border border-slate-800 bg-obsidian-950/75 text-xs flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-white">
                    Note #{n.id} · Topic #{n.topic_id} ({n.mode})
                  </p>
                  <p className="text-slate-400 font-mono text-[10px]">Provider: {n.provider}</p>
                </div>
                <button
                  onClick={() => togglePublishNote(n.id, n.is_published)}
                  className={`px-2.5 py-1 rounded-lg font-mono text-[11px] ${
                    n.is_published
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}
                >
                  {n.is_published ? 'Published' : 'Hidden'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
