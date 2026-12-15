import React, { useEffect, useState } from 'react';
import { db, initializeDatabaseDefaults } from '@/db/database';
import { useAppContext } from '@/context/AppContext';
import { INDEPENDENT_APP_DISCLAIMER } from '@/config/ktuRules';
import {
  chooseStorageFolder,
  detectStorageCapabilities,
  disconnectStorageFolder,
  getConnectedFolderStatus,
  getStorageDiagnostics,
  requestBrowserPersistence,
} from '@/services/storageService';
import {
  exportFullZipBackup,
  exportJsonBackup,
  inspectBackupArchive,
  InspectedBackup,
  restoreBackupArchive,
} from '@/services/backupService';
import { formatBytes, formatDate } from '@/lib/utils';
import { EntryMode, SEMESTERS, SemesterCode, StorageMode, ThemePreference } from '@/types/academic';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Input,
  Label,
  Modal,
  PageHeader,
  Select,
} from '@/components/ui/primitives';
import { toast } from 'sonner';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Download,
  FolderOpen,
  HardDrive,
  Info,
  RefreshCw,
  RotateCcw,
  Shield,
  Sliders,
  Upload,
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const {
    profile,
    settings,
    theme,
    setTheme,
    activeRuleSet,
    allRuleSets,
  } = useAppContext();

  const caps = detectStorageCapabilities();

  // Profile form state
  const [name, setName] = useState(profile?.name ?? '');
  const [college, setCollege] = useState(profile?.college ?? '');
  const [department, setDepartment] = useState(profile?.department ?? '');
  const [branch, setBranch] = useState(profile?.branch ?? '');
  const [admissionYear, setAdmissionYear] = useState(String(profile?.admissionYear ?? 2024));
  const [schemeId, setSchemeId] = useState(profile?.schemeId ?? 'ktu-2024');
  const [currentSemester, setCurrentSemester] = useState<SemesterCode>(
    profile?.currentSemester ?? 'S1'
  );
  const [entryMode, setEntryMode] = useState<EntryMode>(profile?.entryMode ?? 'REGULAR');
  const [registrationNumber, setRegistrationNumber] = useState(profile?.registrationNumber ?? '');

  // Preferences state
  const [attTarget, setAttTarget] = useState(String(settings?.globalAttendanceTarget ?? 75));
  const [targetCgpa, setTargetCgpa] = useState(String(settings?.targetCgpa ?? 8.0));

  // Rules customization state
  const [ruleExtMin, setRuleExtMin] = useState(String(activeRuleSet.externalPassMinPercent));
  const [ruleOverallMin, setRuleOverallMin] = useState(String(activeRuleSet.overallPassMinPercent));
  const [ruleActReg, setRuleActReg] = useState(String(activeRuleSet.activityPointsRequiredRegular));
  const [ruleActLat, setRuleActLat] = useState(String(activeRuleSet.activityPointsRequiredLateral));
  const [ruleSourceUrl, setRuleSourceUrl] = useState(activeRuleSet.officialSourceUrl);

  // Storage diagnostics
  const [folderStatus, setFolderStatus] = useState<{
    connected: boolean;
    folderName?: string;
    permission: string;
  }>({ connected: false, permission: 'none' });
  const [diag, setDiag] = useState<Awaited<ReturnType<typeof getStorageDiagnostics>> | null>(null);

  // Backup import modal
  const [inspectedBackup, setInspectedBackup] = useState<InspectedBackup | null>(null);
  const [restoreStrategy, setRestoreStrategy] = useState<'merge' | 'replace'>('merge');
  const [restoring, setRestoring] = useState(false);

  // Confirm reset modal
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const refreshDiagnostics = async () => {
    const [fs, d] = await Promise.all([getConnectedFolderStatus(false), getStorageDiagnostics()]);
    setFolderStatus(fs);
    setDiag(d);
  };

  useEffect(() => {
    refreshDiagnostics();
  }, [settings?.preferredStorageMode]);

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setCollege(profile.college);
      setDepartment(profile.department);
      setBranch(profile.branch);
      setAdmissionYear(String(profile.admissionYear));
      setSchemeId(profile.schemeId);
      setCurrentSemester(profile.currentSemester);
      setEntryMode(profile.entryMode);
      setRegistrationNumber(profile.registrationNumber ?? '');
    }
  }, [profile]);

  useEffect(() => {
    setRuleExtMin(String(activeRuleSet.externalPassMinPercent));
    setRuleOverallMin(String(activeRuleSet.overallPassMinPercent));
    setRuleActReg(String(activeRuleSet.activityPointsRequiredRegular));
    setRuleActLat(String(activeRuleSet.activityPointsRequiredLateral));
    setRuleSourceUrl(activeRuleSet.officialSourceUrl);
  }, [activeRuleSet]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    await db.profiles.put({
      ...profile,
      name: name.trim(),
      college: college.trim(),
      department: department.trim(),
      branch: branch.trim(),
      admissionYear: Number(admissionYear) || profile.admissionYear,
      schemeId,
      currentSemester,
      entryMode,
      registrationNumber: registrationNumber.trim() || undefined,
      updatedAt: new Date().toISOString(),
    });
    toast.success('Profile updated.');
  };

  const savePreferences = async () => {
    await db.settings.update('default', {
      globalAttendanceTarget: Math.min(100, Math.max(1, Number(attTarget) || 75)),
      targetCgpa: Math.min(10, Math.max(0, Number(targetCgpa) || 8)),
      updatedAt: new Date().toISOString(),
    });
    toast.success('Preferences saved.');
  };

  const saveRuleOverrides = async (markVerified: boolean) => {
    await db.rules.put({
      ...activeRuleSet,
      externalPassMinPercent: Number(ruleExtMin) || 40,
      overallPassMinPercent: Number(ruleOverallMin) || 50,
      activityPointsRequiredRegular: Number(ruleActReg) || 120,
      activityPointsRequiredLateral: Number(ruleActLat) || 90,
      officialSourceUrl: ruleSourceUrl.trim() || 'https://ktu.edu.in/',
      verificationStatus: markVerified ? 'USER_VERIFIED' : activeRuleSet.verificationStatus,
      lastVerifiedDate: markVerified ? new Date().toISOString().slice(0, 10) : activeRuleSet.lastVerifiedDate,
      updatedAt: new Date().toISOString(),
    });
    toast.success(markVerified ? 'Rule set marked verified & saved.' : 'Rule parameters updated.');
  };

  const handleChooseFolder = async () => {
    const res = await chooseStorageFolder();
    if (res.granted) {
      toast.success(`Connected local folder "${res.folderName}/KTU Student Manager"`);
      refreshDiagnostics();
    } else if (res.error) {
      toast.info(res.error);
    }
  };

  const handleReconnectFolder = async () => {
    const res = await getConnectedFolderStatus(true);
    setFolderStatus(res);
    if (res.connected) {
      toast.success(`Reconnected "${res.folderName}".`);
    } else {
      toast.error('Permission still not granted. Choose the folder again or use browser fallback.');
    }
  };

  const switchStorageFallback = async (mode: StorageMode) => {
    await disconnectStorageFolder(mode);
    toast.success(`Switched document storage mode to ${mode.toUpperCase()}.`);
    refreshDiagnostics();
  };

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleJsonBackup = async () => {
    const { blob, filename } = await exportJsonBackup();
    downloadBlob(blob, filename);
    toast.success('Exported structured JSON backup.');
  };

  const handleZipBackup = async () => {
    const res = await exportFullZipBackup();
    downloadBlob(res.blob, res.filename);
    if (res.skippedFiles.length > 0) {
      toast.warning(
        `ZIP exported (${res.includedFilesCount} files). ${res.skippedFiles.length} file(s) could not be read (e.g. folder permission needed).`
      );
    } else {
      toast.success(`Full ZIP backup exported (${res.includedFilesCount} files included).`);
    }
  };

  const handleInspectRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const inspected = await inspectBackupArchive(f);
      setInspectedBackup(inspected);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid backup file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleExecuteRestore = async () => {
    if (!inspectedBackup) return;
    setRestoring(true);
    try {
      const res = await restoreBackupArchive(inspectedBackup, restoreStrategy);
      toast.success(
        `Restored ${res.restoredRecords} record(s) and ${res.restoredFiles} file(s).`
      );
      if (res.missingFiles.length > 0) {
        toast.info(
          `${res.missingFiles.length} file reference(s) had no binary blob in this archive (e.g. JSON-only backup).`
        );
      }
      setInspectedBackup(null);
      refreshDiagnostics();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Restore failed.');
    } finally {
      setRestoring(false);
    }
  };

  const handleFactoryReset = async () => {
    await Promise.all([
      db.profiles.clear(),
      db.subjects.clear(),
      db.internalMarks.clear(),
      db.attendanceEntries.clear(),
      db.attendanceConfigs.clear(),
      db.semesterGpa.clear(),
      db.activities.clear(),
      db.certificates.clear(),
      db.projects.clear(),
      db.internshipsSkills.clear(),
      db.backlogs.clear(),
      db.plannerItems.clear(),
      db.documents.clear(),
      db.fileBlobs.clear(),
      db.directoryHandles.clear(),
      db.rules.clear(),
      db.settings.clear(),
    ]);
    await initializeDatabaseDefaults();
    toast.success('All local records cleared.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings, Storage, Regulations & Backups"
        description="Manage your academic profile, theme preference, local storage mode, centralized KTU regulations, and JSON/ZIP backups."
      />

      {/* Profile */}
      <Card>
        <CardHeader>
          <CardTitle>Academic Profile</CardTitle>
          <CardDescription>Edit your personal academic profile stored in IndexedDB.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveProfile} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <Label htmlFor="set-name">Full Name</Label>
              <Input id="set-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="set-reg">Registration No.</Label>
              <Input id="set-reg" value={registrationNumber} onChange={(e) => setRegistrationNumber(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="set-college">College</Label>
              <Input id="set-college" value={college} onChange={(e) => setCollege(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="set-dept">Department</Label>
              <Input id="set-dept" value={department} onChange={(e) => setDepartment(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="set-branch">Branch</Label>
              <Input id="set-branch" value={branch} onChange={(e) => setBranch(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="set-year">Admission Year</Label>
              <Input id="set-year" type="number" value={admissionYear} onChange={(e) => setAdmissionYear(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="set-scheme">Scheme</Label>
              <Select id="set-scheme" value={schemeId} onChange={(e) => setSchemeId(e.target.value)}>
                {allRuleSets.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.schemeName}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="set-sem">Current Semester</Label>
              <Select
                id="set-sem"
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
              <Label htmlFor="set-entry">Entry Mode</Label>
              <Select
                id="set-entry"
                value={entryMode}
                onChange={(e) => setEntryMode(e.target.value as EntryMode)}
              >
                <option value="REGULAR">Regular</option>
                <option value="LATERAL">Lateral</option>
              </Select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
              <Button type="submit">Save Profile</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Theme & Targets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-primary" />
              Appearance &amp; Targets
            </CardTitle>
            <CardDescription>Theme preference is persisted locally across every page and chart.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Theme Mode</Label>
              <div className="flex gap-2">
                {(['light', 'dark', 'system'] as ThemePreference[]).map((opt) => (
                  <Button
                    key={opt}
                    type="button"
                    size="sm"
                    variant={theme === opt ? 'default' : 'outline'}
                    onClick={() => setTheme(opt)}
                    className="capitalize"
                  >
                    {opt}
                  </Button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="pref-att">Default Attendance Target (%)</Label>
                <Input
                  id="pref-att"
                  type="number"
                  min={1}
                  max={100}
                  value={attTarget}
                  onChange={(e) => setAttTarget(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="pref-cgpa">Target CGPA</Label>
                <Input
                  id="pref-cgpa"
                  type="number"
                  step="0.1"
                  min={0}
                  max={10}
                  value={targetCgpa}
                  onChange={(e) => setTargetCgpa(e.target.value)}
                />
              </div>
            </div>
            <Button size="sm" onClick={savePreferences}>Save Appearance &amp; Targets</Button>
          </CardContent>
        </Card>

        {/* Local Storage Management */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-primary" />
              Local File Storage
            </CardTitle>
            <CardDescription>
              Files stay strictly on your device. No cloud upload or external sync occurs.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/30">
              <div>
                <p className="font-semibold text-foreground">
                  Active Mode: {(settings?.preferredStorageMode ?? 'indexeddb').toUpperCase()}
                </p>
                <p className="text-muted-foreground mt-0.5">
                  {folderStatus.folderName
                    ? `Folder: "${folderStatus.folderName}/KTU Student Manager" (${folderStatus.permission})`
                    : 'Using browser-managed local storage (cleared if browser site data is wiped).'}
                </p>
              </div>
              <Badge variant={folderStatus.connected ? 'success' : 'secondary'}>
                {folderStatus.connected ? 'Connected' : 'Browser Storage'}
              </Badge>
            </div>

            {diag && (
              <div className="grid grid-cols-2 gap-2 p-3 rounded-lg border border-border text-xs">
                <div>
                  <span className="text-muted-foreground">Certificates:</span>{' '}
                  <strong>{diag.certificateCount}</strong> ({formatBytes(diag.certificateBytes)})
                </div>
                <div>
                  <span className="text-muted-foreground">Documents:</span>{' '}
                  <strong>{diag.documentCount}</strong> ({formatBytes(diag.documentBytes)})
                </div>
                <div>
                  <span className="text-muted-foreground">Browser Quota Est:</span>{' '}
                  <strong>{diag.quotaBytes ? formatBytes(diag.quotaBytes) : 'Unavailable'}</strong>
                </div>
                <div>
                  <span className="text-muted-foreground">Persistent Storage:</span>{' '}
                  <strong>{diag.persisted ? 'Granted' : 'Standard'}</strong>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {caps.fileSystemAccessSupported && (
                <Button size="sm" variant="outline" onClick={handleChooseFolder}>
                  <FolderOpen className="w-3.5 h-3.5" />
                  Choose Storage Folder
                </Button>
              )}
              {folderStatus.folderName && !folderStatus.connected && (
                <Button size="sm" onClick={handleReconnectFolder}>
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reconnect Folder
                </Button>
              )}
              {caps.opfsSupported && settings?.preferredStorageMode !== 'opfs' && (
                <Button size="sm" variant="outline" onClick={() => switchStorageFallback('opfs')}>
                  Use OPFS Fallback
                </Button>
              )}
              {settings?.preferredStorageMode !== 'indexeddb' && (
                <Button size="sm" variant="outline" onClick={() => switchStorageFallback('indexeddb')}>
                  Use IndexedDB Blobs
                </Button>
              )}
              {caps.persistentStorageSupported && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    const res = await requestBrowserPersistence();
                    toast.info(
                      res.persisted
                        ? 'Browser granted persistent storage.'
                        : 'Browser declined persistent storage guarantee; keep regular backups.'
                    );
                    refreshDiagnostics();
                  }}
                >
                  Request Persistent Storage
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Backup & Restore */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Archive className="w-4 h-4 text-primary" />
            Backup &amp; Restore
          </CardTitle>
          <CardDescription>
            Local storage is not a backup by itself. Export structured JSON or full ZIP backups (with accessible documents) periodically.
            {settings?.lastBackupDate
              ? ` Last backup: ${formatDate(settings.lastBackupDate)}.`
              : ' No backup exported yet.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Button variant="outline" onClick={handleJsonBackup}>
            <Download className="w-4 h-4" />
            Export JSON (Records Only)
          </Button>
          <Button onClick={handleZipBackup}>
            <Archive className="w-4 h-4" />
            Export Full ZIP (Records + Files)
          </Button>
          <label className="inline-flex items-center gap-2 h-9 px-4 rounded-lg border border-input bg-card hover:bg-muted text-sm font-medium cursor-pointer transition-colors">
            <Upload className="w-4 h-4" />
            Import Backup (.json / .zip)
            <input type="file" accept=".json,.zip" className="hidden" onChange={handleInspectRestoreFile} />
          </label>
        </CardContent>
      </Card>

      {/* Centralized KTU Academic Regulations */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <CardTitle>Centralized Academic Rules ({activeRuleSet.schemeName})</CardTitle>
              <CardDescription>{activeRuleSet.regulationTitle}</CardDescription>
            </div>
            <Badge variant={activeRuleSet.verificationStatus === 'UNVERIFIED_PRESET' ? 'warning' : 'success'}>
              {activeRuleSet.verificationStatus === 'UNVERIFIED_PRESET'
                ? 'Unverified Preset'
                : `User Verified${activeRuleSet.lastVerifiedDate ? ` (${activeRuleSet.lastVerifiedDate})` : ''}`}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-xs text-muted-foreground">{activeRuleSet.disclaimer}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <Label htmlFor="r-ext">External Pass Min (%)</Label>
              <Input id="r-ext" type="number" value={ruleExtMin} onChange={(e) => setRuleExtMin(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="r-ovr">Overall Pass Min (%)</Label>
              <Input id="r-ovr" type="number" value={ruleOverallMin} onChange={(e) => setRuleOverallMin(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="r-areg">Activity Points (Regular)</Label>
              <Input id="r-areg" type="number" value={ruleActReg} onChange={(e) => setRuleActReg(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="r-alat">Activity Points (Lateral)</Label>
              <Input id="r-alat" type="number" value={ruleActLat} onChange={(e) => setRuleActLat(e.target.value)} />
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              <Label htmlFor="r-url">Official KTU Regulation Source URL</Label>
              <Input id="r-url" value={ruleSourceUrl} onChange={(e) => setRuleSourceUrl(e.target.value)} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => saveRuleOverrides(false)}>
              Save Rule Edits
            </Button>
            <Button size="sm" onClick={() => saveRuleOverrides(true)}>
              <CheckCircle2 className="w-3.5 h-3.5" />
              Mark Verified &amp; Save
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Privacy, Disclaimer & Danger Zone */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-primary" />
            Privacy, Security &amp; Reset
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-xs text-muted-foreground">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              {INDEPENDENT_APP_DISCLAIMER} Local browser storage (IndexedDB / OPFS) is not automatically encrypted or isolated from other users sharing the exact same OS/browser profile.
            </p>
          </div>
          <div className="pt-2 border-t border-border flex items-center justify-between gap-4 flex-wrap">
            <div>
              <p className="font-semibold text-destructive">Clear All Local Data</p>
              <p>Permanently erases all IndexedDB tables and browser-stored blobs on this device.</p>
            </div>
            <Button variant="destructive" size="sm" onClick={() => setResetConfirmOpen(true)}>
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Everything
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Restore Preview Modal */}
      <Modal
        open={Boolean(inspectedBackup)}
        onClose={() => setInspectedBackup(null)}
        title="Inspect & Restore Backup Archive"
        description={
          inspectedBackup
            ? `Exported on ${formatDate(inspectedBackup.payload.exportedAt)} (${inspectedBackup.kind.toUpperCase()})`
            : undefined
        }
      >
        {inspectedBackup && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-2 p-3 rounded-lg bg-muted/40 border border-border">
              <div>Subjects: <strong>{inspectedBackup.counts.subjects}</strong></div>
              <div>Attendance logs: <strong>{inspectedBackup.counts.attendanceEntries}</strong></div>
              <div>Activities: <strong>{inspectedBackup.counts.activities}</strong></div>
              <div>Certificates: <strong>{inspectedBackup.counts.certificates}</strong></div>
              <div>Projects: <strong>{inspectedBackup.counts.projects}</strong></div>
              <div>Documents: <strong>{inspectedBackup.counts.documents}</strong></div>
              <div>Backlogs: <strong>{inspectedBackup.counts.backlogs}</strong></div>
              <div>Embedded files: <strong>{inspectedBackup.counts.attachedBlobs}</strong></div>
            </div>

            {inspectedBackup.duplicateSubjectCount > 0 && (
              <p className="text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Detected {inspectedBackup.duplicateSubjectCount} matching existing subject ID(s).
              </p>
            )}

            <div className="space-y-2">
              <Label>Restore Strategy</Label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={restoreStrategy === 'merge' ? 'default' : 'outline'}
                  onClick={() => setRestoreStrategy('merge')}
                >
                  Merge (Keep Existing + Update Matching)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={restoreStrategy === 'replace' ? 'destructive' : 'outline'}
                  onClick={() => setRestoreStrategy('replace')}
                >
                  Replace All Local Data
                </Button>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setInspectedBackup(null)}>
                Cancel
              </Button>
              <Button
                variant={restoreStrategy === 'replace' ? 'destructive' : 'default'}
                onClick={handleExecuteRestore}
                disabled={restoring}
              >
                {restoring ? 'Restoring...' : 'Confirm Restore'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={handleFactoryReset}
        title="Erase All Local Academic Data?"
        description="This action permanently deletes all subjects, marks, attendance, activities, certificates, and documents stored in browser IndexedDB. Connected files in an external OS folder will NOT be deleted."
        confirmLabel="Erase All Local Data"
      />
    </div>
  );
};
