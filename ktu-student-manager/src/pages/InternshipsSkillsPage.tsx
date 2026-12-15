import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { useAppContext } from '@/context/AppContext';
import { InternshipSkillRecord, SEMESTERS, SemesterCode } from '@/types/academic';
import {
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  EmptyState,
  Input,
  Label,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { toast } from 'sonner';
import { Briefcase, Edit3, Plus, Search, Trash2 } from 'lucide-react';

export const InternshipsSkillsPage: React.FC = () => {
  const { profile } = useAppContext();
  const records = useLiveQuery(() => db.internshipsSkills.toArray(), [], []);
  const certificates = useLiveQuery(() => db.certificates.toArray(), [], []);

  const [kindFilter, setKindFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InternshipSkillRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InternshipSkillRecord | null>(null);

  const [kind, setKind] = useState<InternshipSkillRecord['kind']>('INTERNSHIP');
  const [title, setTitle] = useState('');
  const [organisation, setOrganisation] = useState('');
  const [duration, setDuration] = useState('');
  const [status, setStatus] = useState<InternshipSkillRecord['status']>('IN_PROGRESS');
  const [skillDomain, setSkillDomain] = useState<InternshipSkillRecord['skillDomain']>('LANGUAGE');
  const [proficiencyPercent, setProficiencyPercent] = useState('70');
  const [acquiredSkills, setAcquiredSkills] = useState('');
  const [certificateId, setCertificateId] = useState('');
  const [semester, setSemester] = useState<SemesterCode>(profile?.currentSemester ?? 'S1');
  const [notes, setNotes] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records
      .filter((r) => kindFilter === 'ALL' || r.kind === kindFilter)
      .filter(
        (r) =>
          !q ||
          r.title.toLowerCase().includes(q) ||
          (r.organisation && r.organisation.toLowerCase().includes(q)) ||
          r.acquiredSkills.some((s) => s.toLowerCase().includes(q))
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [records, kindFilter, search]);

  const openModal = (rec?: InternshipSkillRecord) => {
    if (rec) {
      setEditing(rec);
      setKind(rec.kind);
      setTitle(rec.title);
      setOrganisation(rec.organisation || '');
      setDuration(rec.duration || '');
      setStatus(rec.status);
      setSkillDomain(rec.skillDomain || 'LANGUAGE');
      setProficiencyPercent(String(rec.proficiencyPercent ?? 70));
      setAcquiredSkills(rec.acquiredSkills.join(', '));
      setCertificateId(rec.certificateId || '');
      setSemester(rec.semester ?? profile?.currentSemester ?? 'S1');
      setNotes(rec.notes || '');
    } else {
      setEditing(null);
      setKind('INTERNSHIP');
      setTitle('');
      setOrganisation('');
      setDuration('');
      setStatus('IN_PROGRESS');
      setSkillDomain('LANGUAGE');
      setProficiencyPercent('75');
      setAcquiredSkills('');
      setCertificateId('');
      setSemester(profile?.currentSemester ?? 'S1');
      setNotes('');
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Title / skill name is required.');
      return;
    }
    const now = new Date().toISOString();
    await db.internshipsSkills.put({
      id: editing?.id ?? crypto.randomUUID(),
      kind,
      title: title.trim(),
      organisation: organisation.trim() || undefined,
      duration: duration.trim() || undefined,
      status,
      skillDomain: kind === 'SKILL' ? skillDomain : undefined,
      proficiencyPercent: kind === 'SKILL' ? Math.min(100, Math.max(0, Number(proficiencyPercent) || 0)) : undefined,
      acquiredSkills: acquiredSkills.split(',').map((s) => s.trim()).filter(Boolean),
      certificateId: certificateId || undefined,
      semester,
      notes: notes.trim() || undefined,
      createdAt: editing?.createdAt ?? now,
      updatedAt: now,
    });
    toast.success('Record saved.');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Internships, Certifications & Skills"
        description="Maintain your record of industrial training, MOOCs, certifications, programming languages, software tools, and hardware skills."
        actions={
          <Button onClick={() => openModal()}>
            <Plus className="w-4 h-4" />
            Add Entry
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-2.5" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search internships, courses, or skills..."
            className="pl-8"
          />
        </div>
        <Select value={kindFilter} onChange={(e) => setKindFilter(e.target.value)}>
          <option value="ALL">All Types</option>
          <option value="INTERNSHIP">Internships</option>
          <option value="TRAINING">Training</option>
          <option value="COURSE">Courses</option>
          <option value="CERTIFICATION">Certifications</option>
          <option value="SKILL">Skills (Languages / Tools / Hardware)</option>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No internships or skills recorded"
          description="Track industrial internships, NPTEL/Coursera courses, technical languages, and hardware proficiencies."
          action={<Button onClick={() => openModal()}>Add First Entry</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <Card key={item.id}>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="default">{item.kind}</Badge>
                    {item.skillDomain && <Badge variant="outline">{item.skillDomain}</Badge>}
                    <Badge variant={item.status === 'COMPLETED' ? 'success' : 'secondary'}>
                      {item.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openModal(item)} aria-label="Edit entry">
                      <Edit3 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteTarget(item)}
                      aria-label="Delete entry"
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-foreground">{item.title}</h3>
                  {(item.organisation || item.duration) && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {[item.organisation, item.duration].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </div>

                {item.kind === 'SKILL' && item.proficiencyPercent !== undefined && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Self-assessed proficiency</span>
                      <span className="font-semibold tabular-nums">{item.proficiencyPercent}%</span>
                    </div>
                    <ProgressBar value={item.proficiencyPercent} />
                  </div>
                )}

                {item.acquiredSkills.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {item.acquiredSkills.map((s) => (
                      <span key={s} className="px-2 py-0.5 rounded bg-muted text-[10px]">
                        {s}
                      </span>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Entry' : 'Add Internship / Skill / Course'}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="is-kind">Type</Label>
              <Select
                id="is-kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as InternshipSkillRecord['kind'])}
              >
                <option value="INTERNSHIP">Internship</option>
                <option value="TRAINING">Industrial Training</option>
                <option value="COURSE">Course</option>
                <option value="CERTIFICATION">Professional Certification</option>
                <option value="SKILL">Skill (Language / Tool / Hardware)</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="is-status">Status</Label>
              <Select
                id="is-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as InternshipSkillRecord['status'])}
              >
                <option value="PLANNED">Planned</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="is-title">Title / Skill Name *</Label>
              <Input id="is-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>

            {kind === 'SKILL' ? (
              <>
                <div>
                  <Label htmlFor="is-domain">Skill Domain</Label>
                  <Select
                    id="is-domain"
                    value={skillDomain}
                    onChange={(e) =>
                      setSkillDomain(e.target.value as InternshipSkillRecord['skillDomain'])
                    }
                  >
                    <option value="LANGUAGE">Programming Language</option>
                    <option value="SOFTWARE">Software / Framework / Tool</option>
                    <option value="HARDWARE">Hardware / Embedded</option>
                    <option value="DOMAIN">Engineering Domain</option>
                    <option value="OTHER">Other</option>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="is-prof">Proficiency (%)</Label>
                  <Input
                    id="is-prof"
                    type="number"
                    min={0}
                    max={100}
                    value={proficiencyPercent}
                    onChange={(e) => setProficiencyPercent(e.target.value)}
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <Label htmlFor="is-org">Organisation / Platform</Label>
                  <Input
                    id="is-org"
                    value={organisation}
                    onChange={(e) => setOrganisation(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="is-dur">Duration</Label>
                  <Input
                    id="is-dur"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    placeholder="e.g. 6 weeks"
                  />
                </div>
              </>
            )}

            <div>
              <Label htmlFor="is-sem">Semester</Label>
              <Select
                id="is-sem"
                value={semester}
                onChange={(e) => setSemester(e.target.value as SemesterCode)}
              >
                {SEMESTERS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="is-cert">Supporting Certificate</Label>
              <Select
                id="is-cert"
                value={certificateId}
                onChange={(e) => setCertificateId(e.target.value)}
              >
                <option value="">None</option>
                {certificates.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="is-skills">Acquired Skills / Tags (comma separated)</Label>
              <Input
                id="is-skills"
                value={acquiredSkills}
                onChange={(e) => setAcquiredSkills(e.target.value)}
                placeholder="React, STM32, CAD"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="is-notes">Notes</Label>
            <Textarea id="is-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await db.internshipsSkills.delete(deleteTarget.id);
            toast.success('Entry deleted.');
          }
        }}
        title="Delete Entry?"
        description={`Remove "${deleteTarget?.title}"?`}
      />
    </div>
  );
};
