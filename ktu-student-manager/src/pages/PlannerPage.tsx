import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { useAppContext } from '@/context/AppContext';
import { formatDate, todayISO } from '@/lib/utils';
import {
  PlannerItem,
  PlannerItemType,
  PlannerPriority,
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
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { toast } from 'sonner';
import { Bell, Calendar, CheckSquare, Edit3, Plus, Square, Trash2 } from 'lucide-react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const PlannerPage: React.FC = () => {
  const { activeSemester, profile } = useAppContext();
  const items = useLiveQuery(() => db.plannerItems.toArray(), [], []);

  const [view, setView] = useState<'day' | 'week' | 'month' | 'timetable'>('week');
  const [focusDate, setFocusDate] = useState(todayISO());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PlannerItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PlannerItem | null>(null);

  const [type, setType] = useState<PlannerItemType>('ASSIGNMENT');
  const [title, setTitle] = useState('');
  const [semester, setSemester] = useState<SemesterCode>(profile?.currentSemester ?? 'S1');
  const [subjectCode, setSubjectCode] = useState('');
  const [date, setDate] = useState(todayISO());
  const [dayOfWeek, setDayOfWeek] = useState('0');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [location, setLocation] = useState('');
  const [priority, setPriority] = useState<PlannerPriority>('MEDIUM');
  const [notes, setNotes] = useState('');

  const scoped = useMemo(
    () =>
      items.filter((i) => activeSemester === 'ALL' || i.semester === activeSemester),
    [items, activeSemester]
  );

  const timetableItems = useMemo(
    () =>
      scoped
        .filter((i) => i.type === 'CLASS')
        .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || '')),
    [scoped]
  );

  const datedTasks = useMemo(() => {
    const nonClasses = scoped.filter((i) => i.type !== 'CLASS');
    if (view === 'day') {
      return nonClasses.filter((i) => i.date === focusDate);
    }
    if (view === 'week') {
      const start = new Date(focusDate);
      const dayIdx = (start.getDay() + 6) % 7;
      start.setDate(start.getDate() - dayIdx);
      const end = new Date(start);
      end.setDate(end.getDate() + 6);
      const startIso = start.toISOString().slice(0, 10);
      const endIso = end.toISOString().slice(0, 10);
      return nonClasses.filter((i) => !i.date || (i.date >= startIso && i.date <= endIso));
    }
    const monthPrefix = focusDate.slice(0, 7);
    return nonClasses.filter((i) => !i.date || i.date.startsWith(monthPrefix));
  }, [scoped, view, focusDate]);

  const openModal = (rec?: PlannerItem) => {
    if (rec) {
      setEditing(rec);
      setType(rec.type);
      setTitle(rec.title);
      setSemester(rec.semester);
      setSubjectCode(rec.subjectCode || '');
      setDate(rec.date || todayISO());
      setDayOfWeek(String(rec.dayOfWeek ?? 0));
      setStartTime(rec.startTime || '09:00');
      setEndTime(rec.endTime || '10:00');
      setLocation(rec.location || '');
      setPriority(rec.priority);
      setNotes(rec.notes || '');
    } else {
      setEditing(null);
      setType(view === 'timetable' ? 'CLASS' : 'ASSIGNMENT');
      setTitle('');
      setSemester(activeSemester === 'ALL' ? profile?.currentSemester ?? 'S1' : activeSemester);
      setSubjectCode('');
      setDate(focusDate);
      setDayOfWeek('0');
      setStartTime('09:00');
      setEndTime('10:00');
      setLocation('');
      setPriority('MEDIUM');
      setNotes('');
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Title is required.');
      return;
    }
    const now = new Date().toISOString();
    await db.plannerItems.put({
      id: editing?.id ?? crypto.randomUUID(),
      type,
      title: title.trim(),
      semester,
      subjectCode: subjectCode.trim().toUpperCase() || undefined,
      date: type === 'CLASS' ? undefined : date || undefined,
      dayOfWeek: type === 'CLASS' ? Number(dayOfWeek) : undefined,
      startTime: startTime || undefined,
      endTime: endTime || undefined,
      location: location.trim() || undefined,
      priority,
      completed: editing?.completed ?? false,
      notes: notes.trim() || undefined,
      createdAt: editing?.createdAt ?? now,
      updatedAt: now,
    });
    toast.success('Planner entry saved.');
    setModalOpen(false);
  };

  const toggleCompleted = async (item: PlannerItem) => {
    await db.plannerItems.update(item.id, {
      completed: !item.completed,
      updatedAt: new Date().toISOString(),
    });
  };

  const sendTestReminder = async () => {
    if (!('Notification' in window)) {
      toast.info('Browser notifications are not supported on this device; in-app reminders remain active.');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      new Notification('KTU Student Manager', {
        body: 'In-app browser reminders enabled. Note: reminders trigger while this app/browser session is open.',
      });
      await db.settings.update('default', { notificationsEnabled: true });
      toast.success('Browser notifications permitted.');
    } else {
      toast.info('Notification permission was declined. Using in-app reminder badges only.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academic Planner & Timetable"
        description="Manage weekly classes, exams, assignments, project milestones, and to-dos. Browser notifications work while the browser is active."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={sendTestReminder}>
              <Bell className="w-3.5 h-3.5" />
              Enable Reminders
            </Button>
            <Button onClick={() => openModal()}>
              <Plus className="w-4 h-4" />
              Add Schedule / Task
            </Button>
          </>
        }
      />

      {/* View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'day', label: 'Day' },
            { id: 'week', label: 'Week' },
            { id: 'month', label: 'Month' },
            { id: 'timetable', label: 'Weekly Timetable' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setView(tab.id as typeof view)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                view === tab.id
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-card text-muted-foreground border-border hover:bg-muted'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {view !== 'timetable' && (
          <Input
            type="date"
            value={focusDate}
            onChange={(e) => setFocusDate(e.target.value)}
            className="w-40 h-8 text-xs"
            aria-label="Focus date"
          />
        )}
      </div>

      {view === 'timetable' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {DAYS.slice(0, 6).map((dayName, idx) => {
            const slots = timetableItems.filter((t) => t.dayOfWeek === idx);
            return (
              <Card key={dayName}>
                <CardHeader>
                  <CardTitle className="text-sm">{dayName}</CardTitle>
                  <CardDescription>{slots.length} scheduled class(es)</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {slots.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-3">No classes scheduled.</p>
                  ) : (
                    slots.map((slot) => (
                      <div
                        key={slot.id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-border bg-muted/30"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">{slot.title}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {slot.startTime}–{slot.endTime}
                            {slot.location ? ` · ${slot.location}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-0.5">
                          <Button size="icon" variant="ghost" onClick={() => openModal(slot)}>
                            <Edit3 className="w-3.5 h-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={() => setDeleteTarget(slot)}>
                            <Trash2 className="w-3.5 h-3.5 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : datedTasks.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={`No items for this ${view} view`}
          description="Schedule exams, lab deadlines, study blocks, or personal academic to-dos."
          action={<Button onClick={() => openModal()}>Add Item</Button>}
        />
      ) : (
        <div className="space-y-2.5">
          {datedTasks
            .sort((a, b) => Number(a.completed) - Number(b.completed) || (a.date || '').localeCompare(b.date || ''))
            .map((item) => (
              <Card key={item.id}>
                <CardContent className="p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      onClick={() => toggleCompleted(item)}
                      className="text-primary shrink-0"
                      aria-label={item.completed ? 'Mark incomplete' : 'Mark complete'}
                    >
                      {item.completed ? (
                        <CheckSquare className="w-5 h-5" />
                      ) : (
                        <Square className="w-5 h-5 text-muted-foreground" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline">{item.type}</Badge>
                        <Badge
                          variant={
                            item.priority === 'HIGH'
                              ? 'danger'
                              : item.priority === 'MEDIUM'
                                ? 'warning'
                                : 'secondary'
                          }
                        >
                          {item.priority}
                        </Badge>
                        {item.subjectCode && (
                          <span className="text-[11px] font-mono text-muted-foreground">
                            {item.subjectCode}
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-sm font-medium mt-1 ${
                          item.completed ? 'line-through text-muted-foreground' : 'text-foreground'
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.date ? formatDate(item.date) : 'No date'}{' '}
                        {item.startTime ? `· ${item.startTime}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button size="icon" variant="ghost" onClick={() => openModal(item)}>
                      <Edit3 className="w-4 h-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => setDeleteTarget(item)}>
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Planner Item' : 'New Schedule / Task'}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="pl-type">Type</Label>
              <Select
                id="pl-type"
                value={type}
                onChange={(e) => setType(e.target.value as PlannerItemType)}
              >
                <option value="ASSIGNMENT">Assignment Deadline</option>
                <option value="EXAM">Exam Timetable</option>
                <option value="LAB">Lab Deadline</option>
                <option value="PROJECT">Project Milestone</option>
                <option value="STUDY">Study Session</option>
                <option value="TODO">To-Do</option>
                <option value="CLASS">Weekly Class Slot</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="pl-pri">Priority</Label>
              <Select
                id="pl-pri"
                value={priority}
                onChange={(e) => setPriority(e.target.value as PlannerPriority)}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="pl-title">Title *</Label>
              <Input id="pl-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="pl-sem">Semester</Label>
              <Select
                id="pl-sem"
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
              <Label htmlFor="pl-sub">Subject Code (Optional)</Label>
              <Input id="pl-sub" value={subjectCode} onChange={(e) => setSubjectCode(e.target.value)} />
            </div>
            {type === 'CLASS' ? (
              <div>
                <Label htmlFor="pl-day">Day of Week</Label>
                <Select id="pl-day" value={dayOfWeek} onChange={(e) => setDayOfWeek(e.target.value)}>
                  {DAYS.map((d, i) => (
                    <option key={d} value={i}>
                      {d}
                    </option>
                  ))}
                </Select>
              </div>
            ) : (
              <div>
                <Label htmlFor="pl-date">Date</Label>
                <Input id="pl-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
            )}
            <div>
              <Label htmlFor="pl-loc">Location / Room (Optional)</Label>
              <Input id="pl-loc" value={location} onChange={(e) => setLocation(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="pl-start">Start Time</Label>
              <Input id="pl-start" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="pl-end">End Time</Label>
              <Input id="pl-end" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </div>
          </div>
          <div>
            <Label htmlFor="pl-notes">Notes</Label>
            <Textarea id="pl-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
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
            await db.plannerItems.delete(deleteTarget.id);
            toast.success('Planner entry deleted.');
          }
        }}
        title="Delete Planner Entry?"
        description={`Remove "${deleteTarget?.title}"?`}
      />
    </div>
  );
};
