import React, { createContext, useContext, useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, initializeDatabaseDefaults } from '@/db/database';
import { DEFAULT_KTU_RULE_SETS } from '@/config/ktuRules';
import {
  AcademicRuleSet,
  AppSettings,
  SemesterCode,
  StudentProfile,
  ThemePreference,
} from '@/types/academic';

const THEME_STORAGE_KEY = 'ktu_theme_preference';

interface AppContextValue {
  theme: ThemePreference;
  resolvedTheme: 'light' | 'dark';
  setTheme: (theme: ThemePreference) => void;
  activeSemester: SemesterCode | 'ALL';
  setActiveSemester: (sem: SemesterCode | 'ALL') => void;
  profile: StudentProfile | undefined;
  settings: AppSettings | undefined;
  activeRuleSet: AcademicRuleSet;
  allRuleSets: AcademicRuleSet[];
  dbReady: boolean;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dbReady, setDbReady] = useState(false);
  const [theme, setThemeState] = useState<ThemePreference>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY) as ThemePreference | null;
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'system';
  });
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>(getSystemTheme);
  const [activeSemester, setActiveSemester] = useState<SemesterCode | 'ALL'>('S1');
  const [semesterSyncedFromProfile, setSemesterSyncedFromProfile] = useState(false);

  useEffect(() => {
    initializeDatabaseDefaults()
      .catch(() => undefined)
      .finally(() => setDbReady(true));
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? 'dark' : 'light');
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'light' | 'dark' = theme === 'system' ? systemTheme : theme;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [resolvedTheme]);

  const setTheme = (next: ThemePreference) => {
    setThemeState(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  const profiles = useLiveQuery(() => db.profiles.toArray(), [], []);
  const profile = profiles?.[0];

  useEffect(() => {
    if (profile && !semesterSyncedFromProfile) {
      setActiveSemester(profile.currentSemester);
      setSemesterSyncedFromProfile(true);
    }
  }, [profile, semesterSyncedFromProfile]);

  const settings = useLiveQuery(() => db.settings.get('default'), [], undefined);
  const rulesFromDb = useLiveQuery(() => db.rules.toArray(), [], []);
  const allRuleSets = rulesFromDb && rulesFromDb.length > 0 ? rulesFromDb : DEFAULT_KTU_RULE_SETS;

  const activeRuleSet =
    allRuleSets.find((r) => r.id === profile?.schemeId) ??
    allRuleSets[0] ??
    DEFAULT_KTU_RULE_SETS[0];

  return (
    <AppContext.Provider
      value={{
        theme,
        resolvedTheme,
        setTheme,
        activeSemester,
        setActiveSemester,
        profile,
        settings,
        activeRuleSet,
        allRuleSets,
        dbReady,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used inside AppProvider');
  return ctx;
}
