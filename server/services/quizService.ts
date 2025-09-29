import { storage } from "../storage";
import type { User, QuizQuestion, QuizInstance } from "@shared/schema";

export class QuizService {
  
  getCurrentWeekMonday(date: Date = new Date()): Date {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    d.setDate(diff);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  async selectQuestions(subject: string, topic: string, weekOf: Date, count = 5): Promise<QuizQuestion[]> {
    const questions = await storage.getQuestionsForWeek(subject, topic, weekOf, count);
    
    if (questions.length < count) {
      throw new Error(`Not enough questions for ${subject}/${topic} for week ${weekOf.toISOString().split('T')[0]}`);
    }

    // Shuffle questions
    return this.shuffleArray(questions).slice(0, count);
  }

  async startQuiz(userId: string, subject: string, dateFor: Date): Promise<{
    instance: QuizInstance;
    questions: QuizQuestion[];
    sessionToken: string;
  }> {
    const user = await storage.getUserById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Check if user already has a quiz for this subject today
    const existingQuiz = await storage.getUserQuizForDay(userId, subject, dateFor);
    if (existingQuiz) {
      const questions = await this.getQuestionsForInstance(existingQuiz.id);
      // Create new session token for existing quiz
      const sessionToken = await storage.createSessionToken(existingQuiz.id);
      return { instance: existingQuiz, questions, sessionToken };
    }

    // Get user's topic preference for this subject
    const topics = user.topics as Record<string, string>;
    const topic = topics[subject];
    
    if (!topic) {
      throw new Error(`No topic preference set for ${subject}`);
    }

    // Get questions for current week
    const weekOf = this.getCurrentWeekMonday(dateFor);
    const questions = await this.selectQuestions(subject, topic, weekOf);

    // Create quiz instance with selected question IDs
    const instance = await storage.createQuizInstance({
      userId,
      subject,
      topic,
      dateFor: dateFor.toISOString().split('T')[0],
      questionIds: questions.map(q => q.id),
    });

    // Create session token for anti-cheat validation
    const sessionToken = await storage.createSessionToken(instance.id);

    // Log quiz start event
    await storage.logBehavioralEvent(instance.id, 'quiz_started', {
      userId,
      subject,
      topic,
      questionCount: questions.length,
    });

    return { instance, questions, sessionToken };
  }

  async submitAnswer(
    quizInstanceId: string, 
    questionId: string, 
    selectedIndex: number,
    sessionToken: string,
    responseTimeMs?: number
  ): Promise<{
    isCorrect: boolean;
    correctIndex: number;
  }> {
    // Mandatory session token validation for anti-cheat
    if (!sessionToken) {
      await storage.flagSuspiciousActivity(quizInstanceId, 'Missing session token');
      throw new Error('Session token is required');
    }
    
    const validation = await storage.validateSessionToken(sessionToken);
    if (!validation.isValid || validation.quizInstanceId !== quizInstanceId) {
      await storage.flagSuspiciousActivity(quizInstanceId, 'Invalid session token');
      throw new Error('Invalid session token');
    }

    // Get the question to check correct answer
    const questions = await this.getQuestionsForInstance(quizInstanceId);
    const question = questions.find(q => q.id === questionId);
    
    if (!question) {
      throw new Error('Question not found');
    }

    const isCorrect = selectedIndex === question.correctIndex;

    // Get current response count for sequence number
    const existingResponses = await storage.getQuizResponses(quizInstanceId);
    const sequenceNumber = existingResponses.length + 1;

    // Calculate server-side response time (ignore client-provided timing)
    const serverResponseTimeMs = await storage.calculateServerResponseTime(quizInstanceId, questionId);
    
    // Anti-cheat checks using server-side timing
    if (serverResponseTimeMs < 2000) {
      await storage.flagSuspiciousActivity(quizInstanceId, `Fast response detected: ${serverResponseTimeMs}ms`);
      // Invalidate session for extremely fast responses (likely automated)
      if (serverResponseTimeMs < 800) {
        await storage.invalidateSessionToken(sessionToken);
        throw new Error('Session invalidated due to suspicious activity');
      }
    }
    
    if (serverResponseTimeMs > 300000) {
      await storage.flagSuspiciousActivity(quizInstanceId, `Suspiciously slow response: ${serverResponseTimeMs}ms`);
    }

    // Check for duplicate submissions
    const existingResponse = existingResponses.find(r => r.questionId === questionId);
    if (existingResponse) {
      await storage.flagSuspiciousActivity(quizInstanceId, `Duplicate answer submission for question ${questionId}`);
      throw new Error('Answer already submitted for this question');
    }

    // Save response with anti-cheat data using server-calculated timing
    await storage.saveQuizResponse({
      quizInstanceId,
      questionId,
      selectedIndex,
      isCorrect,
      responseTimeMs: serverResponseTimeMs, // Use server-calculated timing
      sequenceNumber,
    });

    // Log answer submission event with server-calculated timing
    await storage.logBehavioralEvent(quizInstanceId, 'answer_submitted', {
      questionId,
      selectedIndex,
      isCorrect,
      responseTimeMs: serverResponseTimeMs, // Use server-calculated timing
      sequenceNumber,
    });

    return {
      isCorrect,
      correctIndex: question.correctIndex,
    };
  }

  async completeQuiz(quizInstanceId: string): Promise<{
    score: number;
    total: number;
    duration: number;
  }> {
    const instance = await storage.getQuizInstance(quizInstanceId);
    if (!instance) {
      throw new Error('Quiz instance not found');
    }

    const responses = await storage.getQuizResponses(quizInstanceId);
    const score = responses.filter(r => r.isCorrect).length;
    const total = responses.length;
    
    const duration = instance.startedAt 
      ? Math.floor((Date.now() - instance.startedAt.getTime()) / 1000)
      : 0;

    await storage.completeQuizInstance(quizInstanceId, score, duration);

    return { score, total, duration };
  }

  private async getQuestionsForInstance(instanceId: string): Promise<QuizQuestion[]> {
    // Get the quiz instance to get the stored question IDs
    const instance = await storage.getQuizInstance(instanceId);
    if (!instance) {
      return [];
    }

    // For new instances with stored question IDs, use them
    if (instance.questionIds && Array.isArray(instance.questionIds) && instance.questionIds.length > 0) {
      const questions = await storage.getQuestionsByIds(instance.questionIds as string[]);
      return questions;
    }

    // Fallback for old instances without stored question IDs (backward compatibility)
    const weekOf = this.getCurrentWeekMonday(new Date(instance.dateFor));
    const questions = await this.selectQuestions(instance.subject, instance.topic, weekOf);
    
    return questions;
  }

  private shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  async getDashboardStats() {
    const activeUsers = await storage.getActiveUsers();
    const recentQuizzes = await storage.getRecentQuizzes(100);
    const subjectStats = await storage.getSubjectStats(7);
    
    const totalQuizzes = recentQuizzes.length;
    const avgScore = recentQuizzes.length > 0 
      ? Math.round(recentQuizzes.reduce((sum, q) => sum + (q.score / q.total * 100), 0) / recentQuizzes.length)
      : 0;
    
    const schools = new Set(activeUsers.map(u => u.school)).size;

    return {
      activeStudents: activeUsers.length,
      totalQuizzes,
      avgScore,
      schools,
      subjectStats,
      recentQuizzes: recentQuizzes.slice(0, 20), // Latest 20 for table
    };
  }
}

export const quizService = new QuizService();
