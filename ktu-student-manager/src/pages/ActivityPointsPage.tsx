import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { db } from '@/db/database';
import { useAppContext } from '@/context/AppContext';
import { formatDate, todayISO } from '@/lib/utils';
import {
  ActivityApprovalStatus,
  ActivityCategory,
  ActivityRecord,
  SEMESTERS,
  SemesterCode,
} from '@/types/academic';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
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
import { Award, Edit3, Info, Plus, Search, Trash2 } from 'lucide-react';

const CATEGORIES: Array<{ value: ActivityCategory; label: string }> = [
  { value: 'WORKSHOP', label: 'Workshop' },
  { value: 'HACKATHON', label: 'Hackathon' },
  { value: 'INTERNSHIP', label: 'Internship' },
  { value: 'COMPETITION', label: 'Competition' },
  { value: 'INDUSTRIAL_VISIT', label: 'Industrial Visit' },
  { value: 'SEMINAR', label: 'Seminar' },
  { value: 'CONFERENCE', label: 'Conference' },
  { value: 'SPORTS', label: 'Sports' },
  { value: 'CULTURAL', label: 'Cultural Events' },
  { value: 'VOLUNTEERING', label: 'Volunteering / NSS / NCC' },
  { value: 'PROFESSIONAL_SOCIETY', label: 'Professional Society' },
  { value: 'ONLINE_COURSE', label: 'Online Course / MOOC' },
  { value: 'OTHER', label: 'Other' },
];

export const ActivityPointsPage: React.FC = () => {
  const { profile, activeRuleSet, activeSemester } = useAppContext();
  const activities = useLiveQuery(() => db.activities.toArray(), [], []);
  const certificates = useLiveQuery(() => db.certificates.toArray(), [], []);

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ActivityRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ActivityRecord | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ActivityCategory>('WORKSHOP');
  const [groupTag, setGroupTag] = useState<'GROUP_I' | 'GROUP_II' | 'GROUP_III' | 'UNASSIGNED'>('UNASSIGNED');
  const [organisation, setOrganisation] = useState('');
  const [date, setDate] = useState(todayISO());
  const [semester, setSemester] = useState<SemesterCode>(
    activeSemester === 'ALL' ? profile?.currentSemester ?? 'S1' : activeSemester
  );
  const [duration, setDuration] = useState('');
  const [claimedPoints, setClaimedPoints] = useState('0');
  const [approvedPoints, setApprovedPoints] = useState('0');
  const [approvalStatus, setApprovalStatus] = useState<ActivityApprovalStatus>('CLAIMED');
  const [certificateId, setCertificateId] = useState('');
  const [notes, setNotes] = useState('');

  const targetPoints =
    profile?.entryMode === 'LATERAL'
      ? activeRuleSet.activityPointsRequiredLateral
      : activeRuleSet.activityPointsRequiredRegular;

  const totals = useMemo(() => {
    const claimed = activities.reduce((sum, a) => sum + (a.claimedPoints || 0), 0);
    const verified = activities
      .filter((a) => a.approvalStatus === 'VERIFIED')
      .reduce((sum, a) => sum + (a.approvedPoints || 0), 0);
    const remaining = Math.max(0, targetPoints - verified);
    return { claimed, verified, remaining };
  }, [activities, targetPoints]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of activities) {
      const label = CATEGORIES.find((c) => c.value === a.category)?.label ?? a.category;
      const pts = a.approvalStatus === 'VERIFIED' ? a.approvedPoints : a.claimedPoints;
      map.set(label, (map.get(label) ?? 0) + pts);
    }
    return Array.from(map.entries()).map(([name, points]) => ({ name, points }));
  }, [activities]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activities
      .filter((a) => activeSemester === 'ALL' || a.semester === activeSemester)
      .filter((a) => catFilter === 'ALL' || a.category === catFilter)
      .filter((a) => statusFilter === 'ALL' || a.approvalStatus === statusFilter)
      .filter(
        (a) =>
          !q ||
          a.title.toLowerCase().includes(q) ||
          a.organisation.toLowerCase().includes(q)
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [activities, activeSemester, catFilter, statusFilter, search]);

  const openModal = (rec?: ActivityRecord) => {
    if (rec) {
      setEditing(rec);
      setTitle(rec.title);
      setCategory(rec.category);
      setGroupTag(rec.groupTag ?? 'UNASSIGNED');
      setOrganisation(rec.organisation);
      setDate(rec.date);
      setSemester(rec.semester);
      setDuration(rec.duration);
      setClaimedPoints(String(rec.claimedPoints));
      setApprovedPoints(String(rec.approvedPoints));
      setApprovalStatus(rec.approvalStatus);
      setCertificateId(rec.certificateId || '');
      setNotes(rec.notes || '');
    } else {
      setEditing(null);
      setTitle('');
      setCategory('WORKSHOP');
      setGroupTag('UNASSIGNED');
      setOrganisation('');
      setDate(todayISO());
      setSemester(activeSemester === 'ALL' ? profile?.currentSemester ?? 'S1' : activeSemester);
      setDuration('');
      setClaimedPoints('5');
      setApprovedPoints('0');
      setApprovalStatus('CLAIMED');
      setCertificateId('');
      setNotes('');
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !organisation.trim()) {
      toast.error('Activity title and organisation are required.');
      return;
    }
    const cPts = Math.max(0, Number(claimedPoints) || 0);
    const aPts = Math.max(0, Number(approvedPoints) || 0);
    const now = new Date().toISOString();

    await db.activities.put({
      id: editing?.id ?? crypto.randomUUID(),
      title: title.trim(),
      category,
      groupTag,
      organisation: organisation.trim(),
      date,
      semester,
      duration: duration.trim() || '—',
      claimedPoints: cPts,
      approvedPoints: aPts,
      approvalStatus,
      certificateId: certificateId || undefined,
      notes: notes.trim() || undefined,
      createdAt: editing?.createdAt ?? now,
      updatedAt: now,
    });

    toast.success(editing ? 'Activity updated.' : 'Activity logged.');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Activity Points Tracker"
        description="Track co-curricular & extracurricular activities. Official points must only be marked Verified once approved by your faculty advisor / KTU portal."
        actions={
          <Button onClick={() => openModal()}>
            <Plus className="w-4 h-4" />
            Add Activity
          </Button>
        }
      />

      <Card className="border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30">
        <CardContent className="p-3.5 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <p>
            Official KTU activity point allocation depends on documentary verification and your scheme&apos;s category caps.
            This app never auto-awards official points; enter your claimed and advisor-approved figures manually.
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">Approved / Verified Points</p>
            <p className="text-3xl font-bold tabular-nums mt-1">{totals.verified}</p>
            <ProgressBar value={totals.verified} max={targetPoints} className="mt-3" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">Total Claimed Points</p>
            <p className="text-3xl font-bold tabular-nums text-primary mt-1">{totals.claimed}</p>
            <p className="text-xs text-muted-foreground mt-1">Across {activities.length} entries</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">Remaining Target ({profile?.entryMode ?? 'REGULAR'})</p>
            <p className="text-3xl font-bold tabular-nums mt-1">{totals.remaining}</p>
            <p className="text-xs text-muted-foreground mt-1">Target preset: {targetPoints} pts (editable in Settings)</p>
          </CardContent>
        </Card>
      </div>

      {categoryBreakdown.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Category Breakdown</CardTitle>
            <CardDescription>Distribution of claimed/verified activity points by category</CardDescription>
          </CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryBreakdown} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="name" className="text-xs" />
                <YAxis className="text-xs" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    borderColor: 'hsl(var(--border))',
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="points" name="Points" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-2.5" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search activities..."
            className="pl-8"
          />
        </div>
        <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="ALL">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </Select>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">All Approval Statuses</option>
          <option value="PLANNED">Planned</option>
          <option value="CLAIMED">Claimed</option>
          <option value="VERIFIED">Verified</option>
          <option value="REJECTED">Rejected</option>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No activities recorded"
          description="Log workshops, hackathons, volunteering, or internships and attach supporting certificates."
          action={<Button onClick={() => openModal()}>Log First Activity</Button>}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((act) => (
            <Card key={act.id}>
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline">
                      {CATEGORIES.find((c) => c.value === act.category)?.label ?? act.category}
                    </Badge>
                    <Badge variant="secondary">{act.semester}</Badge>
                    <Badge
                      variant={
                        act.approvalStatus === 'VERIFIED'
                          ? 'success'
                          : act.approvalStatus === 'REJECTED'
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {act.approvalStatus}
                    </Badge>
                  </div>
                  <p className="text-sm font-semibold text-foreground">{act.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {act.organisation} · {formatDate(act.date)} · Duration: {act.duration}
                  </p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right text-xs tabular-nums">
                    <p>
                      Claimed: <strong>{act.claimedPoints}</strong>
                    </p>
                    <p className="text-emerald-600 dark:text-emerald-400">
                      Approved: <strong>{act.approvedPoints}</strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openModal(act)} aria-label="Edit activity">
                      <Edit3 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteTarget(act)}
                      aria-label="Delete activity"
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Activity' : 'Log Activity'}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <Label htmlFor="act-title">Activity Title *</Label>
            <Input id="act-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="act-cat">Category</Label>
              <Select
                id="act-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ActivityCategory)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="act-grp">Activity Group (Optional)</Label>
              <Select
                id="act-grp"
                value={groupTag}
                onChange={(e) =>
                  setGroupTag(e.target.value as 'GROUP_I' | 'GROUP_II' | 'GROUP_III' | 'UNASSIGNED')
                }
              >
                <option value="UNASSIGNED">Unassigned</option>
                <option value="GROUP_I">Group I (Social / Cultural / Leadership)</option>
                <option value="GROUP_II">Group II (Technical / Professional)</option>
                <option value="GROUP_III">Group III (Innovation / Research / Hackathon)</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="act-org">Organisation *</Label>
              <Input
                id="act-org"
                required
                value={organisation}
                onChange={(e) => setOrganisation(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="act-date">Date</Label>
              <Input id="act-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="act-sem">Semester</Label>
              <Select
                id="act-sem"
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
              <Label htmlFor="act-dur">Duration</Label>
              <Input
                id="act-dur"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="e.g. 2 days / 36 hours"
              />
            </div>
            <div>
              <Label htmlFor="act-cpts">Claimed Points</Label>
              <Input
                id="act-cpts"
                type="number"
                min={0}
                value={claimedPoints}
                onChange={(e) => setClaimedPoints(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="act-apts">Approved Points</Label>
              <Input
                id="act-apts"
                type="number"
                min={0}
                value={approvedPoints}
                onChange={(e) => setApprovedPoints(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="act-status">Approval Status</Label>
              <Select
                id="act-status"
                value={approvalStatus}
                onChange={(e) => setApprovalStatus(e.target.value as ActivityApprovalStatus)}
              >
                <option value="PLANNED">Planned</option>
                <option value="CLAIMED">Claimed</option>
                <option value="VERIFIED">Verified</option>
                <option value="REJECTED">Rejected</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="act-cert">Linked Certificate</Label>
              <Select
                id="act-cert"
                value={certificateId}
                onChange={(e) => setCertificateId(e.target.value)}
              >
                <option value="">None linked</option>
                {certificates.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.semester})
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <Label htmlFor="act-notes">Notes</Label>
            <Textarea id="act-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Activity</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await db.activities.delete(deleteTarget.id);
            toast.success('Activity removed.');
          }
        }}
        title="Delete Activity?"
        description={`Remove "${deleteTarget?.title}" from your activity log?`}
      />
    </div>
  );
};
