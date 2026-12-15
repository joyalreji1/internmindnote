import React, { useState } from 'react';
import { db } from '@/db/database';
import { useAppContext } from '@/context/AppContext';
import { INDEPENDENT_APP_DISCLAIMER } from '@/config/ktuRules';
import { chooseStorageFolder, detectStorageCapabilities } from '@/services/storageService';
import { EntryMode, SEMESTERS, SemesterCode } from '@/types/academic';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
} from '@/components/ui/primitives';
import { toast } from 'sonner';
import {
  CheckCircle2,
  FolderOpen,
  GraduationCap,
  HardDrive,
  Info,
  ShieldCheck,
} from 'lucide-react';

export const OnboardingView: React.FC = () => {
  const { allRuleSets } = useAppContext();
  const caps = detectStorageCapabilities();

  const [name, setName] = useState('');
  const [college, setCollege] = useState('');
  const [department, setDepartment] = useState('');
  const [branch, setBranch] = useState('');
  const [admissionYear, setAdmissionYear] = useState<number>(2024);
  const [schemeId, setSchemeId] = useState<string>('ktu-2024');
  const [currentSemester, setCurrentSemester] = useState<SemesterCode>('S1');
  const [entryMode, setEntryMode] = useState<EntryMode>('REGULAR');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [connectedFolderName, setConnectedFolderName] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleChooseFolder = async () => {
    const res = await chooseStorageFolder();
    if (res.granted && res.folderName) {
      setConnectedFolderName(res.folderName);
      toast.success(`Connected local folder "${res.folderName}/KTU Student Manager"`);
    } else if (res.error) {
      toast.info(res.error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !college.trim() || !department.trim() || !branch.trim()) {
      toast.error('Please fill in your name, college, department, and branch.');
      return;
    }

    setSaving(true);
    try {
      const now = new Date().toISOString();
      await db.profiles.put({
        id: 'primary',
        name: name.trim(),
        college: college.trim(),
        department: department.trim(),
        branch: branch.trim(),
        admissionYear,
        schemeId,
        currentSemester,
        entryMode,
        registrationNumber: registrationNumber.trim() || undefined,
        onboardingCompleted: true,
        storageNoticeAccepted: true,
        createdAt: now,
        updatedAt: now,
      });
      toast.success('Profile saved locally. Welcome to KTU Academic Manager!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-3xl space-y-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-subtle">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">KTU Student Academic Manager</h1>
              <p className="text-xs text-muted-foreground">
                Local-first personal academic companion · Semesters S1–S8
              </p>
            </div>
          </div>
          <Badge variant="outline">100% Local · No Account Needed</Badge>
        </div>

        {/* Independent App Disclaimer */}
        <Card className="border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30">
          <CardContent className="p-4 flex items-start gap-3">
            <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              {INDEPENDENT_APP_DISCLAIMER}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Set up your academic profile</CardTitle>
            <CardDescription>
              Saved privately on this device. You can edit any field later in Settings.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="onb-name">Full Name *</Label>
                  <Input
                    id="onb-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ananya Menon"
                  />
                </div>
                <div>
                  <Label htmlFor="onb-reg">KTU Registration Number (Optional)</Label>
                  <Input
                    id="onb-reg"
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    placeholder="e.g. KTE24CS001"
                  />
                </div>
                <div>
                  <Label htmlFor="onb-college">College Name *</Label>
                  <Input
                    id="onb-college"
                    required
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    placeholder="e.g. College of Engineering Trivandrum"
                  />
                </div>
                <div>
                  <Label htmlFor="onb-dept">Department *</Label>
                  <Input
                    id="onb-dept"
                    required
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="e.g. Computer Science & Engineering"
                  />
                </div>
                <div>
                  <Label htmlFor="onb-branch">Branch / Specialization *</Label>
                  <Input
                    id="onb-branch"
                    required
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    placeholder="e.g. CSE / AI & ML / ECE"
                  />
                </div>
                <div>
                  <Label htmlFor="onb-year">Admission Year *</Label>
                  <Input
                    id="onb-year"
                    type="number"
                    min={2015}
                    max={2035}
                    required
                    value={admissionYear}
                    onChange={(e) => setAdmissionYear(Number(e.target.value))}
                  />
                </div>
                <div>
                  <Label htmlFor="onb-scheme">Academic Scheme *</Label>
                  <Select
                    id="onb-scheme"
                    value={schemeId}
                    onChange={(e) => setSchemeId(e.target.value)}
                  >
                    {allRuleSets.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.schemeName} ({r.applicableYear})
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="onb-sem">Current Sem *</Label>
                    <Select
                      id="onb-sem"
                      value={currentSemester}
                      onChange={(e) => setCurrentSemester(e.target.value as SemesterCode)}
                    >
                      {SEMESTERS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="onb-entry">Entry Mode *</Label>
                    <Select
                      id="onb-entry"
                      value={entryMode}
                      onChange={(e) => setEntryMode(e.target.value as EntryMode)}
                    >
                      <option value="REGULAR">Regular (S1–S8)</option>
                      <option value="LATERAL">Lateral (S3–S8)</option>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Storage Transparency Section */}
              <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-3">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex items-start gap-2.5">
                    <HardDrive className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        How your data &amp; files are stored locally
                      </p>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        Structured academic records stay in your browser&apos;s IndexedDB. No servers receive your data.
                        {caps.fileSystemAccessSupported
                          ? ' You can optionally link a folder on your device so Certificates, Documents, and Projects save directly into visible subfolders.'
                          : ' Your browser will use managed local storage (OPFS / IndexedDB). Export ZIP backups regularly.'}
                      </p>
                    </div>
                  </div>
                  {caps.fileSystemAccessSupported && (
                    <Button type="button" variant="outline" size="sm" onClick={handleChooseFolder}>
                      <FolderOpen className="w-3.5 h-3.5" />
                      {connectedFolderName ? `Connected: ${connectedFolderName}` : 'Choose Storage Folder'}
                    </Button>
                  )}
                </div>
                {connectedFolderName && (
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Subfolders prepared inside "{connectedFolderName}/KTU Student Manager/".
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-4 pt-1 flex-wrap">
                <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                  Zero tracking · Works offline · Export JSON/ZIP anytime
                </p>
                <Button type="submit" disabled={saving}>
                  {saving ? 'Saving...' : 'Complete Setup & Open Dashboard'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
