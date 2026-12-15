import React, { useMemo, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { useAppContext } from '@/context/AppContext';
import { SEMESTERS, SemesterCode, ThemePreference } from '@/types/academic';
import { cn, formatDate } from '@/lib/utils';
import { GlobalSearchModal } from './GlobalSearchModal';
import { Badge, Button, Modal } from '@/components/ui/primitives';
import {
  AlertTriangle,
  Award,
  Bell,
  BookOpen,
  Calculator,
  Calendar,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FileBadge,
  FileText,
  FolderKanban,
  GraduationCap,
  Laptop,
  LayoutDashboard,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  UserCheck,
  Briefcase,
  X,
} from 'lucide-react';

interface NavGroup {
  group: string;
  items: Array<{
    to: string;
    label: string;
    icon: React.ElementType;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    group: 'Core',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/academics', label: 'Academics', icon: BookOpen },
      { to: '/attendance', label: 'Attendance', icon: UserCheck },
      { to: '/gpa', label: 'GPA Calculator', icon: Calculator },
    ],
  },
  {
    group: 'Portfolio',
    items: [
      { to: '/activity-points', label: 'Activity Points', icon: Award },
      { to: '/certificates', label: 'Certificates', icon: FileBadge },
      { to: '/projects', label: 'Projects', icon: FolderKanban },
      { to: '/internships-skills', label: 'Internships & Skills', icon: Briefcase },
    ],
  },
  {
    group: 'Tracking & Vault',
    items: [
      { to: '/backlogs', label: 'Backlogs', icon: AlertTriangle },
      { to: '/planner', label: 'Academic Planner', icon: Calendar },
      { to: '/documents', label: 'Documents', icon: FileText },
    ],
  },
  {
    group: 'System',
    items: [{ to: '/settings', label: 'Settings', icon: Settings }],
  },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    theme,
    setTheme,
    activeSemester,
    setActiveSemester,
    profile,
    settings,
    activeRuleSet,
  } = useAppContext();

  const [collapsed, setCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const location = useLocation();

  const plannerItems = useLiveQuery(() => db.plannerItems.toArray(), [], []);
  const upcomingReminders = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return plannerItems
      .filter((item) => !item.completed && item.date && item.date >= today)
      .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
      .slice(0, 6);
  }, [plannerItems]);

  const backupAgeDays = useMemo(() => {
    if (!settings?.lastBackupDate) return null;
    const diff = Date.now() - new Date(settings.lastBackupDate).getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24));
  }, [settings?.lastBackupDate]);

  const reminderBadgeCount = upcomingReminders.length + (backupAgeDays === null || backupAgeDays > 14 ? 1 : 0);

  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const nextTheme = (): ThemePreference => {
    if (theme === 'light') return 'dark';
    if (theme === 'dark') return 'system';
    return 'light';
  };

  const ThemeIcon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Laptop;

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 border-r border-border bg-card z-30 transition-all duration-200',
          collapsed ? 'lg:w-[74px]' : 'lg:w-64'
        )}
      >
        <div className="h-14 px-3.5 flex items-center justify-between border-b border-border shrink-0">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0">
              <GraduationCap className="w-4 h-4" />
            </div>
            {!collapsed && (
              <div className="leading-tight truncate">
                <p className="text-sm font-bold text-foreground truncate">KTU Manager</p>
                <p className="text-[10px] text-muted-foreground truncate">
                  {activeRuleSet.schemeName}
                </p>
              </div>
            )}
          </Link>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.group} className="space-y-1">
              {!collapsed && (
                <p className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group.group}
                </p>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors',
                        collapsed ? 'justify-center' : '',
                        isActive
                          ? 'bg-primary text-primary-foreground shadow-subtle'
                          : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                      )
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {!collapsed && (
          <div className="p-3 border-t border-border text-[11px] text-muted-foreground">
            <p className="font-medium text-foreground/80">Independent Local Companion</p>
            <p className="mt-0.5">Not an official KTU portal.</p>
          </div>
        )}
      </aside>

      {/* Main Column */}
      <div
        className={cn(
          'flex-1 flex flex-col min-w-0 pb-16 lg:pb-0 transition-all duration-200',
          collapsed ? 'lg:pl-[74px]' : 'lg:pl-64'
        )}
      >
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-14 bg-card/95 backdrop-blur border-b border-border px-3 sm:px-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link to="/" className="lg:hidden flex items-center gap-2 shrink-0">
              <div className="w-7 h-7 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
                <GraduationCap className="w-4 h-4" />
              </div>
              <span className="text-sm font-bold hidden sm:inline">KTU Manager</span>
            </Link>

            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 h-8 px-2.5 sm:px-3 rounded-lg border border-input bg-background hover:bg-muted text-xs text-muted-foreground transition-colors"
              aria-label="Global search"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search records...</span>
              <kbd className="hidden md:inline-block px-1.5 py-0.5 text-[10px] rounded bg-muted text-muted-foreground font-mono">
                Ctrl+K
              </kbd>
            </button>

            <select
              aria-label="Active semester filter"
              value={activeSemester}
              onChange={(e) => setActiveSemester(e.target.value as SemesterCode | 'ALL')}
              className="h-8 rounded-lg border border-input bg-background px-2 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="ALL">All Sem (S1–S8)</option>
              {SEMESTERS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={() => setTheme(nextTheme())}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-input bg-background hover:bg-muted text-xs font-medium text-foreground transition-colors"
              title={`Theme: ${theme} (click to switch)`}
              aria-label="Toggle theme"
            >
              <ThemeIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline capitalize">{theme}</span>
            </button>

            <button
              onClick={() => setNotificationsOpen(true)}
              className="relative h-8 w-8 rounded-lg border border-input bg-background hover:bg-muted flex items-center justify-center text-foreground transition-colors"
              aria-label="Notifications and reminders"
              title="Notifications and reminders"
            >
              <Bell className="w-3.5 h-3.5" />
              {reminderBadgeCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {reminderBadgeCount}
                </span>
              )}
            </button>

            <Link
              to="/settings"
              className="hidden sm:inline-flex items-center gap-2 h-8 px-2.5 rounded-lg border border-input bg-background hover:bg-muted text-xs font-medium transition-colors"
              title="Profile & Settings"
            >
              <div className="w-5 h-5 rounded-full bg-primary/15 text-primary text-[10px] font-bold flex items-center justify-center">
                {profile?.name?.charAt(0)?.toUpperCase() || 'S'}
              </div>
              <span className="max-w-[100px] truncate">{profile?.name || 'Student'}</span>
            </Link>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-6">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-card/95 backdrop-blur border-t border-border grid grid-cols-5 items-center px-1">
        {[
          { to: '/', label: 'Home', icon: LayoutDashboard },
          { to: '/academics', label: 'Subjects', icon: BookOpen },
          { to: '/attendance', label: 'Attend', icon: UserCheck },
          { to: '/planner', label: 'Planner', icon: Calendar },
        ].map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-medium transition-colors',
                active ? 'text-primary font-semibold' : 'text-muted-foreground'
              )}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <button
          onClick={() => setMobileMoreOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-medium text-muted-foreground"
        >
          <Menu className="w-4 h-4" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Full Menu Sheet */}
      {mobileMoreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-slate-950/60 flex items-end"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            className="w-full bg-card border-t border-border rounded-t-2xl p-5 max-h-[82vh] overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-foreground">All Modules</h2>
                <p className="text-xs text-muted-foreground">
                  {profile?.name} · {profile?.currentSemester}
                </p>
              </div>
              <button
                onClick={() => setMobileMoreOpen(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {NAV_GROUPS.map((grp) => (
              <div key={grp.group} className="space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {grp.group}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {grp.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileMoreOpen(false)}
                        className="flex items-center gap-2 p-2.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-medium"
                      >
                        <Icon className="w-4 h-4 text-primary shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search Modal */}
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* Notifications & Reminders Modal */}
      <Modal
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        title="Reminders & Storage Alerts"
        description="In-app upcoming deadlines and local backup status."
      >
        <div className="space-y-4">
          {(backupAgeDays === null || backupAgeDays > 14) && (
            <div className="rounded-lg border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs space-y-1">
              <p className="font-semibold text-amber-900 dark:text-amber-200">
                Backup recommended
              </p>
              <p className="text-amber-800 dark:text-amber-300">
                {backupAgeDays === null
                  ? 'No local backup archive exported yet. Browser storage is not a backup by itself.'
                  : `Last backup was ${backupAgeDays} days ago. Export a ZIP or JSON backup in Settings.`}
              </p>
              <Link
                to="/settings"
                onClick={() => setNotificationsOpen(false)}
                className="inline-block font-semibold text-primary hover:underline pt-1"
              >
                Open Backup &amp; Storage →
              </Link>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-semibold text-foreground">Upcoming Deadlines &amp; Exams</p>
            {upcomingReminders.length === 0 ? (
              <p className="text-xs text-muted-foreground py-3">
                No upcoming dated tasks or exams in your planner.
              </p>
            ) : (
              upcomingReminders.map((rem) => (
                <div
                  key={rem.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-border bg-muted/30"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckSquare className="w-4 h-4 text-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{rem.title}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {rem.type} · {formatDate(rem.date)}
                      </p>
                    </div>
                  </div>
                  <Badge variant={rem.priority === 'HIGH' ? 'danger' : 'secondary'}>
                    {rem.priority}
                  </Badge>
                </div>
              ))
            )}
          </div>

          <div className="pt-2 border-t border-border flex justify-end">
            <Button variant="outline" size="sm" onClick={() => setNotificationsOpen(false)}>
              Close
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
