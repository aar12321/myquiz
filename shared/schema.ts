import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  boolean,
  integer,
  date,
  uuid,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table
export const users = pgTable("users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email", { length: 255 }).notNull().unique(),
  school: varchar("school", { length: 255 }).notNull(),
  topics: jsonb("topics").notNull(), // { math: "geometry", science: "biology", etc. }
  createdAt: timestamp("created_at").defaultNow().notNull(),
  confirmedAt: timestamp("confirmed_at"),
  active: boolean("active").default(true).notNull(),
  unsubscribeToken: varchar("unsubscribe_token", { length: 255 }).notNull(),
});

// Quiz Questions
export const quizQuestions = pgTable("quiz_questions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  subject: varchar("subject", { length: 50 }).notNull(), // math|science|english|history|test
  topic: varchar("topic", { length: 100 }).notNull(),
  questionText: text("question_text").notNull(),
  answers: jsonb("answers").notNull(), // array of answer strings
  correctIndex: integer("correct_index").notNull(),
  weekOf: date("week_of").notNull(), // Monday start date
  difficulty: varchar("difficulty", { length: 20 }),
});

// Quiz Instances (when a user starts a quiz)
export const quizInstances = pgTable("quiz_instances", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull(),
  subject: varchar("subject", { length: 50 }).notNull(),
  topic: varchar("topic", { length: 100 }).notNull(),
  dateFor: date("date_for").notNull(),
  questionIds: jsonb("question_ids").default(sql`'[]'::jsonb`).notNull(), // Array of selected question UUIDs
  startedAt: timestamp("started_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
  durationSeconds: integer("duration_seconds"),
  score: integer("score").default(0).notNull(),
  total: integer("total").default(5).notNull(),
});

// Quiz Responses (individual question answers)
export const quizResponses = pgTable("quiz_responses", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  quizInstanceId: uuid("quiz_instance_id").notNull(),
  questionId: uuid("question_id").notNull(),
  selectedIndex: integer("selected_index"),
  isCorrect: boolean("is_correct").notNull(),
});

// Email Log
export const emailLogs = pgTable("email_logs", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull(),
  dateFor: date("date_for").notNull(),
  status: varchar("status", { length: 20 }).notNull(), // queued|sent|failed
  providerId: varchar("provider_id", { length: 255 }),
  error: text("error"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// School Aggregates (materialized daily)
export const schoolAggregates = pgTable("school_aggregates", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  school: varchar("school", { length: 255 }).notNull(),
  dateFor: date("date_for").notNull(),
  subject: varchar("subject", { length: 50 }).notNull(),
  topic: varchar("topic", { length: 100 }).notNull(),
  avgScore: integer("avg_score").notNull(),
  attempts: integer("attempts").notNull(),
});

// Add indexes
// export const userEmailIndex = index("user_email_idx").on(users.email);
// export const quizInstanceUserIndex = index("quiz_instance_user_idx").on(quizInstances.userId);
// export const quizQuestionsWeekIndex = index("quiz_questions_week_idx").on(quizQuestions.weekOf, quizQuestions.subject);

// Schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  confirmedAt: true,
  unsubscribeToken: true,
});

export const insertQuizQuestionSchema = createInsertSchema(quizQuestions).omit({
  id: true,
});

export const insertQuizInstanceSchema = createInsertSchema(quizInstances).omit({
  id: true,
  startedAt: true,
});

export const insertQuizResponseSchema = createInsertSchema(quizResponses).omit({
  id: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type QuizQuestion = typeof quizQuestions.$inferSelect;
export type InsertQuizQuestion = z.infer<typeof insertQuizQuestionSchema>;
export type QuizInstance = typeof quizInstances.$inferSelect;
export type InsertQuizInstance = z.infer<typeof insertQuizInstanceSchema>;
export type QuizResponse = typeof quizResponses.$inferSelect;
export type InsertQuizResponse = z.infer<typeof insertQuizResponseSchema>;
export type EmailLog = typeof emailLogs.$inferSelect;
export type SchoolAggregate = typeof schoolAggregates.$inferSelect;
