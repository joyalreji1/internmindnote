const TOKEN_KEY = 'ktu_mindmap_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`/api${path}`, { ...options, headers });
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const detail =
      typeof data === 'object' && data !== null && 'detail' in data
        ? String((data as { detail: unknown }).detail)
        : `Request failed (${res.status})`;
    throw new Error(detail);
  }

  return data as T;
}

export const api = {
  health: () => request<{ status: string; aiMode: string }>('/health'),
  register: (payload: { full_name: string; email: string; password: string }) =>
    request<{ access_token: string; user: any }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<{ access_token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  me: () => request<any>('/auth/me'),
  getCatalogOptions: (params?: { scheme_code?: string; branch_code?: string; semester_code?: string }) => {
    const qs = new URLSearchParams();
    if (params?.scheme_code) qs.set('scheme_code', params.scheme_code);
    if (params?.branch_code) qs.set('branch_code', params.branch_code);
    if (params?.semester_code) qs.set('semester_code', params.semester_code);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<any>(`/catalog/options${suffix}`);
  },
  saveOnboarding: (payload: {
    scheme_code: string;
    branch_code: string;
    semester_code: string;
    selected_subject_ids: number[];
  }) =>
    request<any>('/onboarding', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  getDashboard: () => request<any>('/dashboard'),
  getSubjectWorkspace: (subjectId: number) => request<any>(`/subjects/${subjectId}`),
  generateNote: (payload: { topic_id: number; mode: string; force_regenerate?: boolean }) =>
    request<any>('/notes/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  saveNote: (noteId: number) => request<any>(`/notes/${noteId}/save`, { method: 'POST' }),
  unsaveNote: (noteId: number) => request<any>(`/notes/${noteId}/save`, { method: 'DELETE' }),
  getSavedNotes: () => request<any[]>('/saved-notes'),
  toggleModuleProgress: (moduleId: number, completed: boolean) =>
    request<any>(`/modules/${moduleId}/progress`, {
      method: 'POST',
      body: JSON.stringify({ completed }),
    }),
  getPyqAnalysis: (subjectId: number) => request<any>(`/subjects/${subjectId}/pyq-analysis`),
  getImportantTopics: (subjectId: number) => request<any[]>(`/subjects/${subjectId}/important-topics`),
  chatAssistant: (payload: { subject_id: number; module_id?: number | null; question: string }) =>
    request<any>('/assistant/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Admin endpoints
  adminOverview: () => request<any>('/admin/overview'),
  adminAddBranch: (payload: { code: string; name: string }) =>
    request<any>('/admin/branches', { method: 'POST', body: JSON.stringify(payload) }),
  adminAddSubject: (payload: any) =>
    request<any>('/admin/subjects', { method: 'POST', body: JSON.stringify(payload) }),
  adminAddModule: (payload: any) =>
    request<any>('/admin/modules', { method: 'POST', body: JSON.stringify(payload) }),
  adminAddTopic: (payload: any) =>
    request<any>('/admin/topics', { method: 'POST', body: JSON.stringify(payload) }),
  adminUploadSyllabus: (form: FormData) =>
    request<any>('/admin/upload/syllabus', { method: 'POST', body: form }),
  adminUploadNotes: (form: FormData) =>
    request<any>('/admin/upload/notes', { method: 'POST', body: form }),
  adminUploadPyq: (form: FormData) =>
    request<any>('/admin/upload/pyq', { method: 'POST', body: form }),
  adminAddChannel: (payload: any) =>
    request<any>('/admin/youtube/channels', { method: 'POST', body: JSON.stringify(payload) }),
  adminAddVideo: (payload: any) =>
    request<any>('/admin/youtube/videos', { method: 'POST', body: JSON.stringify(payload) }),
  adminUpdateNote: (noteId: number, payload: { is_published?: boolean }) =>
    request<any>(`/admin/notes/${noteId}`, { method: 'PUT', body: JSON.stringify(payload) }),
};
