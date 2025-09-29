import {
  users,
  quizQuestions,
  quizInstances,
  quizResponses,
  quizSessionTokens,
  quizBehavioralEvents,
  emailLogs,
  schoolAggregates,
  type User,
  type InsertUser,
  type QuizQuestion,
  type InsertQuizQuestion,
  type QuizInstance,
  type InsertQuizInstance,
  type QuizResponse,
  type InsertQuizResponse,
  type EmailLog,
  type SchoolAggregate,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, gte, lte, desc, sql, inArray } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  // User operations
  getUserById(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  confirmUser(token: string): Promise<User | undefined>;
  updateUserActive(id: string, active: boolean): Promise<void>;
  getUserByUnsubscribeToken(token: string): Promise<User | undefined>;

  // Quiz Questions
  createQuizQuestions(questions: InsertQuizQuestion[]): Promise<QuizQuestion[]>;
  getQuestionsForWeek(subject: string, topic: string, weekOf: Date, limit?: number): Promise<QuizQuestion[]>;
  getQuestionsByIds(questionIds: string[]): Promise<QuizQuestion[]>;
  deleteQuestionsForWeek(weekOf: Date): Promise<void>;

  // Quiz Instances
  createQuizInstance(instance: InsertQuizInstance): Promise<QuizInstance>;
  getQuizInstance(id: string): Promise<QuizInstance | undefined>;
  completeQuizInstance(id: string, score: number, durationSeconds: number): Promise<void>;
  getUserQuizForDay(userId: string, subject: string, dateFor: Date): Promise<QuizInstance | undefined>;

  // Quiz Responses
  saveQuizResponse(response: InsertQuizResponse & { responseTimeMs?: number; sequenceNumber?: number }): Promise<void>;
  getQuizResponses(quizInstanceId: string): Promise<QuizResponse[]>;

  // Quiz Session Tokens (Anti-cheat)
  createSessionToken(quizInstanceId: string): Promise<string>;
  validateSessionToken(token: string): Promise<{ quizInstanceId: string; isValid: boolean }>;
  invalidateSessionToken(token: string): Promise<void>;
  invalidateAllTokensForQuiz(quizInstanceId: string): Promise<void>;

  // Quiz Behavioral Events (Anti-cheat)
  logBehavioralEvent(quizInstanceId: string, eventType: string, metadata?: any): Promise<void>;
  getBehavioralEvents(quizInstanceId: string): Promise<any[]>;
  flagSuspiciousActivity(quizInstanceId: string, reason: string): Promise<void>;
  trackQuestionStart(quizInstanceId: string, questionId: string): Promise<void>;
  calculateServerResponseTime(quizInstanceId: string, questionId: string): Promise<number>;

  // Email Logs
  logEmail(userId: string, dateFor: Date, status: string, providerId?: string, error?: string): Promise<void>;
  getEmailLog(userId: string, dateFor: Date): Promise<EmailLog | undefined>;

  // Dashboard queries
  getActiveUsers(): Promise<User[]>;
  getRecentQuizzes(limit?: number): Promise<Array<QuizInstance & { user: User; responses: QuizResponse[] }>>;
  getSubjectStats(days?: number): Promise<Array<{ subject: string; avgScore: number; attempts: number }>>;
  getSchoolAggregates(days?: number): Promise<SchoolAggregate[]>;
  
  // Testing/Development endpoints
  getAllQuizQuestions(): Promise<QuizQuestion[]>;
  getAllUsers(): Promise<User[]>;
}

export class DatabaseStorage implements IStorage {
  async getUserById(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(userData: InsertUser): Promise<User> {
    const unsubscribeToken = randomUUID();
    const [user] = await db
      .insert(users)
      .values({ ...userData, unsubscribeToken })
      .returning();
    return user;
  }

  async confirmUser(email: string): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ confirmedAt: new Date() })
      .where(eq(users.email, email))
      .returning();
    return user;
  }

  async updateUserActive(id: string, active: boolean): Promise<void> {
    await db.update(users).set({ active }).where(eq(users.id, id));
  }

  async getUserByUnsubscribeToken(token: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.unsubscribeToken, token));
    return user;
  }

  async createQuizQuestions(questions: InsertQuizQuestion[]): Promise<QuizQuestion[]> {
    const results = await db.insert(quizQuestions).values(questions).returning();
    return results;
  }

  async getQuestionsForWeek(subject: string, topic: string, weekOf: Date, limit = 5): Promise<QuizQuestion[]> {
    const results = await db
      .select()
      .from(quizQuestions)
      .where(
        and(
          eq(quizQuestions.subject, subject),
          eq(quizQuestions.topic, topic),
          eq(quizQuestions.weekOf, weekOf.toISOString().split('T')[0])
        )
      )
      .orderBy(quizQuestions.id) // Deterministic ordering
      .limit(limit);
    return results;
  }

  async getQuestionsByIds(questionIds: string[]): Promise<QuizQuestion[]> {
    if (questionIds.length === 0) return [];
    const results = await db
      .select()
      .from(quizQuestions)
      .where(inArray(quizQuestions.id, questionIds));
    
    // Return questions in the same order as the provided IDs
    const questionMap = new Map(results.map(q => [q.id, q]));
    return questionIds.map(id => questionMap.get(id)).filter(Boolean) as QuizQuestion[];
  }

  async deleteQuestionsForWeek(weekOf: Date): Promise<void> {
    await db.delete(quizQuestions).where(eq(quizQuestions.weekOf, weekOf.toISOString().split('T')[0]));
  }

  async createQuizInstance(instanceData: InsertQuizInstance): Promise<QuizInstance> {
    const [instance] = await db.insert(quizInstances).values(instanceData).returning();
    return instance;
  }

  async getQuizInstance(id: string): Promise<QuizInstance | undefined> {
    const [instance] = await db.select().from(quizInstances).where(eq(quizInstances.id, id));
    return instance;
  }

  async completeQuizInstance(id: string, score: number, durationSeconds: number): Promise<void> {
    await db
      .update(quizInstances)
      .set({
        completedAt: new Date(),
        score,
        durationSeconds,
      })
      .where(eq(quizInstances.id, id));
  }

  async getUserQuizForDay(userId: string, subject: string, dateFor: Date): Promise<QuizInstance | undefined> {
    const [instance] = await db
      .select()
      .from(quizInstances)
      .where(
        and(
          eq(quizInstances.userId, userId),
          eq(quizInstances.subject, subject),
          eq(quizInstances.dateFor, dateFor.toISOString().split('T')[0])
        )
      );
    return instance;
  }

  async saveQuizResponse(responseData: InsertQuizResponse): Promise<void> {
    try {
      await db.insert(quizResponses).values(responseData);
    } catch (error: any) {
      // Check if it's a unique constraint violation
      if (error.code === '23505' || error.message?.includes('unique constraint')) {
        throw new Error('Answer already submitted for this question');
      }
      throw error; // Re-throw other errors
    }
  }

  async getQuizResponses(quizInstanceId: string): Promise<QuizResponse[]> {
    const results = await db
      .select()
      .from(quizResponses)
      .where(eq(quizResponses.quizInstanceId, quizInstanceId));
    return results;
  }

  async logEmail(userId: string, dateFor: Date, status: string, providerId?: string, error?: string): Promise<void> {
    await db.insert(emailLogs).values({
      userId,
      dateFor: dateFor.toISOString().split('T')[0],
      status,
      providerId,
      error,
    });
  }

  async getEmailLog(userId: string, dateFor: Date): Promise<EmailLog | undefined> {
    const [log] = await db
      .select()
      .from(emailLogs)
      .where(and(eq(emailLogs.userId, userId), eq(emailLogs.dateFor, dateFor.toISOString().split('T')[0])));
    return log;
  }

  async getActiveUsers(): Promise<User[]> {
    const results = await db
      .select()
      .from(users)
      .where(and(eq(users.active, true), sql`${users.confirmedAt} IS NOT NULL`));
    return results;
  }

  async getRecentQuizzes(limit = 50): Promise<Array<QuizInstance & { user: User; responses: QuizResponse[] }>> {
    const results = await db
      .select({
        quizInstance: quizInstances,
        user: users,
      })
      .from(quizInstances)
      .leftJoin(users, eq(quizInstances.userId, users.id))
      .where(sql`${quizInstances.completedAt} IS NOT NULL`)
      .orderBy(desc(quizInstances.completedAt))
      .limit(limit);

    const enrichedResults = [];
    for (const result of results) {
      const responses = await this.getQuizResponses(result.quizInstance.id);
      enrichedResults.push({
        ...result.quizInstance,
        user: result.user!,
        responses,
      });
    }
    
    return enrichedResults;
  }

  async getSubjectStats(days = 7): Promise<Array<{ subject: string; avgScore: number; attempts: number }>> {
    const dateThreshold = new Date();
    dateThreshold.setDate(dateThreshold.getDate() - days);

    const results = await db
      .select({
        subject: quizInstances.subject,
        avgScore: sql<number>`AVG(${quizInstances.score})`,
        attempts: sql<number>`COUNT(*)`,
      })
      .from(quizInstances)
      .where(
        and(
          sql`${quizInstances.completedAt} IS NOT NULL`,
          gte(quizInstances.dateFor, dateThreshold.toISOString().split('T')[0])
        )
      )
      .groupBy(quizInstances.subject);

    return results.map(r => ({
      subject: r.subject,
      avgScore: Math.round(r.avgScore),
      attempts: r.attempts,
    }));
  }

  async getSchoolAggregates(days = 30): Promise<SchoolAggregate[]> {
    const dateThreshold = new Date();
    dateThreshold.setDate(dateThreshold.getDate() - days);

    const results = await db
      .select()
      .from(schoolAggregates)
      .where(gte(schoolAggregates.dateFor, dateThreshold.toISOString().split('T')[0]));
    
    return results;
  }

  // Testing/Development methods
  async getAllQuizQuestions(): Promise<QuizQuestion[]> {
    const results = await db.select().from(quizQuestions);
    return results;
  }

  async getAllUsers(): Promise<User[]> {
    const results = await db.select().from(users);
    return results;
  }

  // Anti-cheat methods
  async createSessionToken(quizInstanceId: string): Promise<string> {
    // First, invalidate any existing active tokens for this quiz instance
    await this.invalidateAllTokensForQuiz(quizInstanceId);
    
    const token = randomUUID();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes from now
    
    await db.insert(quizSessionTokens).values({
      quizInstanceId,
      token,
      expiresAt,
    });
    
    return token;
  }

  async validateSessionToken(token: string): Promise<{ quizInstanceId: string; isValid: boolean }> {
    const [result] = await db
      .select()
      .from(quizSessionTokens)
      .where(eq(quizSessionTokens.token, token));
    
    if (!result) {
      return { quizInstanceId: '', isValid: false };
    }
    
    const isValid = result.isActive && new Date() < result.expiresAt;
    return { quizInstanceId: result.quizInstanceId, isValid };
  }

  async invalidateSessionToken(token: string): Promise<void> {
    await db
      .update(quizSessionTokens)
      .set({ isActive: false })
      .where(eq(quizSessionTokens.token, token));
  }

  async invalidateAllTokensForQuiz(quizInstanceId: string): Promise<void> {
    await db
      .update(quizSessionTokens)
      .set({ isActive: false })
      .where(eq(quizSessionTokens.quizInstanceId, quizInstanceId));
  }

  async logBehavioralEvent(quizInstanceId: string, eventType: string, metadata?: any): Promise<void> {
    await db.insert(quizBehavioralEvents).values({
      quizInstanceId,
      eventType,
      metadata: metadata ? JSON.stringify(metadata) : null,
    });
  }

  async getBehavioralEvents(quizInstanceId: string): Promise<any[]> {
    const results = await db
      .select()
      .from(quizBehavioralEvents)
      .where(eq(quizBehavioralEvents.quizInstanceId, quizInstanceId))
      .orderBy(quizBehavioralEvents.timestamp);
    
    return results.map(event => ({
      ...event,
      metadata: event.metadata ? JSON.parse(event.metadata as string) : null,
    }));
  }

  async flagSuspiciousActivity(quizInstanceId: string, reason: string): Promise<void> {
    await this.logBehavioralEvent(quizInstanceId, 'suspicious_activity', { reason });
  }

  async trackQuestionStart(quizInstanceId: string, questionId: string): Promise<void> {
    await this.logBehavioralEvent(quizInstanceId, 'question_started', { 
      questionId, 
      serverTimestamp: Date.now() 
    });
  }

  async calculateServerResponseTime(quizInstanceId: string, questionId: string): Promise<number> {
    try {
      // First, try to find the specific question start event
      const questionStartEvents = await db
        .select()
        .from(quizBehavioralEvents)
        .where(
          and(
            eq(quizBehavioralEvents.quizInstanceId, quizInstanceId),
            eq(quizBehavioralEvents.eventType, 'question_started')
          )
        )
        .orderBy(desc(quizBehavioralEvents.timestamp));

      // Find the event for this specific question
      const questionStartEvent = questionStartEvents.find(event => {
        const metadata = event.metadata ? JSON.parse(event.metadata as string) : null;
        return metadata && metadata.questionId === questionId;
      });

      if (questionStartEvent) {
        const metadata = JSON.parse(questionStartEvent.metadata as string);
        return Date.now() - metadata.serverTimestamp;
      }

      // Fallback 1: Use the most recent question start event if available
      if (questionStartEvents.length > 0) {
        const latestEvent = questionStartEvents[0];
        const metadata = JSON.parse(latestEvent.metadata as string);
        console.log(`[TIMING] Using latest question start event as fallback for question ${questionId}`);
        return Date.now() - metadata.serverTimestamp;
      }

      // Fallback 2: Use quiz instance start time
      const quizInstance = await db
        .select()
        .from(quizInstances)
        .where(eq(quizInstances.id, quizInstanceId))
        .limit(1);

      if (quizInstance.length > 0) {
        console.log(`[TIMING] Using quiz start time as fallback for question ${questionId}`);
        return Date.now() - new Date(quizInstance[0].startedAt).getTime();
      }

      // Fallback 3: Use previous answer submission time
      const lastResponse = await db
        .select()
        .from(quizResponses)
        .where(eq(quizResponses.quizInstanceId, quizInstanceId))
        .orderBy(desc(quizResponses.submittedAt))
        .limit(1);

      if (lastResponse.length > 0) {
        console.log(`[TIMING] Using last response time as fallback for question ${questionId}`);
        return Date.now() - new Date(lastResponse[0].submittedAt).getTime();
      }

      console.log(`[TIMING] No timing reference found for question ${questionId}, using default 30 seconds`);
      return 30000; // Default to 30 seconds if no timing reference is available
    } catch (error) {
      console.error('Error calculating server response time:', error);
      return 30000; // Return reasonable default on error
    }
  }
}

export const storage = new DatabaseStorage();
