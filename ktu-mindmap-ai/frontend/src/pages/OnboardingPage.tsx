import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { BranchOption, SchemeOption, SemesterOption, SubjectSummary } from '@/types';
import { toast } from 'sonner';
import { ArrowRight, CheckSquare, GraduationCap, Square } from 'lucide-react';

export const OnboardingPage: React.FC = () => {
  const { user, refreshMe } = useAuth();
  const navigate = useNavigate();

  const [schemes, setSchemes] = useState<SchemeOption[]>([]);
  const [branches, setBranches] = useState<BranchOption[]>([]);
  const [semesters, setSemesters] = useState<SemesterOption[]>([]);
  const [subjects, setSubjects] = useState<SubjectSummary[]>([]);

  const [schemeCode, setSchemeCode] = useState(user?.profile.scheme_code || 'KTU_2024');
  const [branchCode, setBranchCode] = useState(user?.profile.branch_code || 'IT');
  const [semesterCode, setSemesterCode] = useState(user?.profile.semester_code || 'S5');
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<number[]>(
    user?.profile.selected_subject_ids || []
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .getCatalogOptions({
        scheme_code: schemeCode,
        branch_code: branchCode,
        semester_code: semesterCode,
      })
      .then((res) => {
        setSchemes(res.schemes);
        setBranches(res.branches);
        setSemesters(res.semesters);
        setSubjects(res.subjects);
        if (res.subjects.length > 0 && selectedSubjectIds.length === 0) {
          setSelectedSubjectIds(res.subjects.map((s: SubjectSummary) => s.id));
        }
      })
      .catch(() => undefined);
  }, [schemeCode, branchCode, semesterCode]);

  const toggleSubject = (id: number) => {
    setSelectedSubjectIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.saveOnboarding({
        scheme_code: schemeCode,
        branch_code: branchCode,
        semester_code: semesterCode,
        selected_subject_ids: selectedSubjectIds,
      });
      await refreshMe();
      toast.success('Academic profile personalized.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save onboarding.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="studio-card p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-teal-500/15 border border-teal-500/30 text-teal-300 flex items-center justify-center shrink-0">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-white">
              Personalize Your KTU Workspace
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Select your KTU admission scheme, engineering branch, semester, and subjects. You can switch anytime.
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">University</label>
              <input
                disabled
                value="APJ Abdul Kalam Technological University (KTU)"
                className="studio-input opacity-75 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Admission Scheme
              </label>
              <select
                className="studio-select"
                value={schemeCode}
                onChange={(e) => {
                  setSchemeCode(e.target.value);
                  setSelectedSubjectIds([]);
                }}
              >
                {schemes.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Branch</label>
              <select
                className="studio-select"
                value={branchCode}
                onChange={(e) => {
                  setBranchCode(e.target.value);
                  setSelectedSubjectIds([]);
                }}
              >
                {branches.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.code} — {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Semester</label>
              <select
                className="studio-select"
                value={semesterCode}
                onChange={(e) => {
                  setSemesterCode(e.target.value);
                  setSelectedSubjectIds([]);
                }}
              >
                {semesters.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code} — {s.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2.5">
            <label className="block text-xs font-medium text-slate-300">
              Subjects Available for {branchCode} · {semesterCode}
            </label>
            {subjects.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-700 p-5 text-xs text-slate-400">
                No subjects seeded yet for {schemeCode} / {branchCode} / {semesterCode}. You can still proceed or add subjects via Admin CMS (hint: IT S5, CSE S4, and ECE S4 contain rich sample datasets!).
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {subjects.map((sub) => {
                  const checked = selectedSubjectIds.includes(sub.id);
                  return (
                    <button
                      type="button"
                      key={sub.id}
                      onClick={() => toggleSubject(sub.id)}
                      className={`flex items-start gap-3 p-3.5 rounded-xl border text-left transition-colors ${
                        checked
                          ? 'border-teal-400/50 bg-teal-500/10'
                          : 'border-slate-800 bg-obsidian-950/70 hover:border-slate-700'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="text-xs font-mono text-teal-300">{sub.course_code}</p>
                        <p className="text-sm font-semibold text-white mt-0.5">{sub.title}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {sub.credits} credits · {sub.category}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 text-obsidian-950 font-bold text-sm transition-all"
            >
              <span>{saving ? 'Saving...' : 'Generate Personalized Dashboard'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
