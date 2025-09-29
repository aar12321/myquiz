import fs from 'fs/promises';
import path from 'path';
import { parse as parseYaml } from 'yaml';
import { storage } from "../storage";
import type { InsertQuizQuestion } from "@shared/schema";

interface WeeklyQuizData {
  week_of: string;
  quizzes: {
    [subject: string]: {
      [topic: string]: Array<{
        q: string;
        answers: string[];
        correct: number;
      }>;
    };
  };
}

export class ContentLoader {
  
  async loadWeeklyContent(weekOf: Date): Promise<{
    loaded: number;
    subjects: string[];
  }> {
    const weekString = this.formatWeekOf(weekOf);
    const filePath = path.join(process.cwd(), 'content', 'weekly', `week-${weekString}.yaml`);

    try {
      const fileContent = await fs.readFile(filePath, 'utf-8');
      const data = parseYaml(fileContent) as WeeklyQuizData;

      if (!data.quizzes) {
        throw new Error('Invalid YAML format: missing quizzes section');
      }

      // Delete existing questions for this week
      await storage.deleteQuestionsForWeek(weekOf);

      const questionsToInsert: InsertQuizQuestion[] = [];
      const subjects = Object.keys(data.quizzes);

      for (const [subject, topics] of Object.entries(data.quizzes)) {
        for (const [topic, questions] of Object.entries(topics)) {
          for (const questionData of questions) {
            if (!questionData.q || !questionData.answers || questionData.correct === undefined) {
              throw new Error(`Invalid question format in ${subject}/${topic}`);
            }

            if (questionData.correct < 0 || questionData.correct >= questionData.answers.length) {
              throw new Error(`Invalid correct answer index in ${subject}/${topic}: ${questionData.correct}`);
            }

            questionsToInsert.push({
              subject,
              topic,
              questionText: questionData.q,
              answers: questionData.answers,
              correctIndex: questionData.correct,
              weekOf: weekOf.toISOString().split('T')[0],
            });
          }
        }
      }

      if (questionsToInsert.length === 0) {
        throw new Error('No questions found in YAML file');
      }

      await storage.createQuizQuestions(questionsToInsert);

      return {
        loaded: questionsToInsert.length,
        subjects,
      };

    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        throw new Error(`Weekly content file not found: ${filePath}`);
      }
      throw error;
    }
  }

  async validateWeeklyContent(weekOf: Date): Promise<{
    valid: boolean;
    errors: string[];
    questionCounts: Record<string, Record<string, number>>;
  }> {
    const weekString = this.formatWeekOf(weekOf);
    const filePath = path.join(process.cwd(), 'content', 'weekly', `week-${weekString}.yaml`);

    const errors: string[] = [];
    const questionCounts: Record<string, Record<string, number>> = {};

    try {
      const fileContent = await fs.readFile(filePath, 'utf-8');
      const data = parseYaml(fileContent) as WeeklyQuizData;

      if (!data.week_of) {
        errors.push('Missing week_of field');
      } else if (data.week_of !== weekString) {
        errors.push(`week_of mismatch: expected ${weekString}, got ${data.week_of}`);
      }

      if (!data.quizzes) {
        errors.push('Missing quizzes section');
        return { valid: false, errors, questionCounts };
      }

      const requiredSubjects = ['math', 'science', 'english', 'history', 'test'];
      
      for (const subject of requiredSubjects) {
        if (!data.quizzes[subject]) {
          errors.push(`Missing subject: ${subject}`);
          continue;
        }

        questionCounts[subject] = {};
        
        for (const [topic, questions] of Object.entries(data.quizzes[subject])) {
          if (!Array.isArray(questions)) {
            errors.push(`Invalid questions format for ${subject}/${topic}`);
            continue;
          }

          if (questions.length < 5) {
            errors.push(`Insufficient questions for ${subject}/${topic}: ${questions.length} (need at least 5)`);
          }

          questionCounts[subject][topic] = questions.length;

          questions.forEach((q, index) => {
            if (!q.q) {
              errors.push(`Missing question text for ${subject}/${topic}[${index}]`);
            }
            if (!Array.isArray(q.answers) || q.answers.length < 2) {
              errors.push(`Invalid answers for ${subject}/${topic}[${index}]`);
            }
            if (typeof q.correct !== 'number' || q.correct < 0 || q.correct >= (q.answers?.length || 0)) {
              errors.push(`Invalid correct answer index for ${subject}/${topic}[${index}]`);
            }
          });
        }
      }

    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        errors.push(`File not found: ${filePath}`);
      } else {
        errors.push(`YAML parsing error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      questionCounts,
    };
  }

  private formatWeekOf(date: Date): string {
    return date.toISOString().split('T')[0];
  }
}

export const contentLoader = new ContentLoader();
