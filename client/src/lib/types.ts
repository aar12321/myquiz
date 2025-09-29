export interface User {
  id: string;
  email: string;
  school: string;
  topics: Record<string, string>;
  createdAt: Date;
  confirmedAt?: Date;
  active: boolean;
}

export interface QuizQuestion {
  id: string;
  subject: string;
  topic: string;
  questionText: string;
  answers: string[];
  correctIndex?: number; // Only present in results
}

export interface QuizInstance {
  id: string;
  userId: string;
  subject: string;
  topic: string;
  dateFor: Date;
  startedAt: Date;
  completedAt?: Date;
  durationSeconds?: number;
  score: number;
  total: number;
}

export interface QuizStartResponse {
  quizInstance: QuizInstance;
  questions: QuizQuestion[];
  user: {
    id: string;
    school: string;
  };
  sessionToken: string;
}

export interface DashboardStats {
  activeStudents: number;
  totalQuizzes: number;
  avgScore: number;
  schools: number;
  subjectStats: Array<{
    subject: string;
    avgScore: number;
    attempts: number;
  }>;
  recentQuizzes: Array<{
    id: string;
    userId: string;
    subject: string;
    topic: string;
    score: number;
    total: number;
    durationSeconds: number;
    completedAt: Date;
    user: {
      school: string;
    };
  }>;
}

export interface ContactForm {
  name: string;
  email: string;
  subject: string;
  message: string;
}
