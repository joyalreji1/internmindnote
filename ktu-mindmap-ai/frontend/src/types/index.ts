export type UserRole = 'STUDENT' | 'ADMIN';
export type NoteMode = 'QUICK_REVISION' | 'BEGINNER_FRIENDLY' | 'EXAM_READY';
export type ImportanceCategory = 'Very Important' | 'Important' | 'Additional';

export interface StudentProfile {
  university: string;
  scheme_code: string;
  branch_code: string;
  semester_code: string;
  selected_subject_ids: number[];
  onboarding_completed: boolean;
}

export interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
  profile: StudentProfile;
}

export interface SchemeOption {
  code: string;
  name: string;
  description: string;
}

export interface BranchOption {
  code: string;
  name: string;
}

export interface SemesterOption {
  code: string;
  title: string;
}

export interface SubjectSummary {
  id: number;
  scheme_code: string;
  branch_code: string;
  semester_code: string;
  course_code: string;
  title: string;
  credits: number;
  category: string;
  is_sample_data: boolean;
  module_count?: number;
}

export interface CitationRef {
  sourceType: string;
  title: string;
  reference: string;
  relevance?: string;
}

export interface TopicItem {
  id: number;
  title: string;
  syllabus_keywords: string;
  importance: {
    score: number;
    category: ImportanceCategory;
    reason: string;
    pyq_frequency_score: number;
    marks_weight_score: number;
    coverage_score: number;
    lecture_score: number;
  } | null;
  pyq_frequency: {
    appearance_count: number;
    total_marks_sum: number;
    years: number[];
  };
  available_modes: NoteMode[];
}

export interface ModuleItem {
  id: number;
  module_number: number;
  title: string;
  syllabus_summary: string;
  hours: number;
  completed: boolean;
  topics: TopicItem[];
}

export interface StructuredNoteContent {
  mode: NoteMode;
  summary: string;
  beginnerDefinition: string;
  keyPoints: string[];
  stepByStep: string[];
  formulasOrSyntax: string[];
  diagramMermaid: string;
  comparisonRows: Array<{ aspect: string; conceptA: string; conceptB: string }>;
  prosAndCons: { advantages: string[]; limitations: string[] };
  shortAnswer: string;
  longAnswer: string;
  sourceNotice?: string;
}

export interface GeneratedNoteItem {
  id: number;
  topic_id: number;
  mode: NoteMode;
  content: StructuredNoteContent;
  citations: CitationRef[];
  provider: string;
  saved: boolean;
  is_sample_data: boolean;
  updated_at: string;
}

export interface YoutubeVideoItem {
  id: number;
  module_id: number | null;
  title: string;
  video_url: string;
  video_id: string;
  duration_label: string;
  transcript_status: 'AVAILABLE' | 'UNAVAILABLE' | 'USER_PROVIDED';
  timestamps: Array<{ time: string; label: string }>;
  concepts: string[];
  is_sample_data: boolean;
}

export interface SubjectWorkspaceData {
  subject: SubjectSummary;
  modules: ModuleItem[];
  notes: GeneratedNoteItem[];
  youtube_videos: YoutubeVideoItem[];
  pyq_papers: Array<{
    id: number;
    title: string;
    exam_year: number;
    exam_session: string;
    processing_status: string;
    is_sample_data: boolean;
  }>;
  questions: Array<{
    id: number;
    paper_id: number;
    module_id: number | null;
    topic_id: number | null;
    question_text: string;
    marks: number;
    part_label: string;
    repeat_group: string;
    exam_year: number;
  }>;
  syllabus_documents: Array<{
    id: number;
    title: string;
    file_name: string;
    page_count: number;
    processing_status: string;
    is_sample_data: boolean;
  }>;
  study_pdfs: Array<{
    id: number;
    module_id: number | null;
    title: string;
    file_name: string;
    page_count: number;
    processing_status: string;
    is_sample_data: boolean;
  }>;
}
