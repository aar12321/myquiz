import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { emailService } from "./services/emailService";
import { quizService } from "./services/quizService";
import { schedulerService } from "./services/schedulerService";
import { contentLoader } from "./services/contentLoader";
import { insertUserSchema } from "@shared/schema";
import { z } from "zod";

// Validation schemas
const signupSchema = insertUserSchema.extend({
  topics: z.object({
    math: z.string().optional(),
    science: z.string().optional(),
    english: z.string().optional(),
    history: z.string().optional(),
    test: z.string().optional(),
  }).refine((topics) => {
    // Require at least one topic to be selected
    return Object.values(topics).some(topic => topic && topic.length > 0);
  }, {
    message: "At least one topic must be selected"
  }),
});

const contactSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  subject: z.string().min(1),
  message: z.string().min(1),
});

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Public pages data
  app.get('/api/landing', async (_req, res) => {
    try {
      res.json({ 
        message: 'Welcome to DailyQuizzes',
        features: [
          'Daily quizzes at 6 AM ET',
          'Personalized topic selection',
          'Progress tracking',
        ]
      });
    } catch (error) {
      res.status(500).json({ message: 'Failed to load landing data' });
    }
  });

  app.get('/api/dashboard', async (_req, res) => {
    try {
      const stats = await quizService.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error('Dashboard error:', error);
      res.status(500).json({ message: 'Failed to load dashboard data' });
    }
  });

  // User signup
  app.post('/api/signup', async (req, res) => {
    try {
      const userData = signupSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(userData.email);
      if (existingUser) {
        return res.status(400).json({ message: 'Email already registered' });
      }

      // Create user
      const user = await storage.createUser(userData);
      
      // Send confirmation email
      await emailService.sendConfirmationEmail(user);

      res.json({ 
        message: 'Account created successfully',
        userId: user.id.substring(0, 6),
        email: user.email,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid data', errors: error.errors });
      }
      console.error('Signup error:', error);
      res.status(500).json({ message: 'Failed to create account' });
    }
  });

  // Email confirmation
  app.get('/api/confirm', async (req, res) => {
    try {
      const { email } = req.query;
      if (!email || typeof email !== 'string') {
        return res.status(400).json({ message: 'Email parameter required' });
      }

      const user = await storage.confirmUser(email);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      res.json({ 
        message: 'Email confirmed successfully',
        userId: user.id.substring(0, 6),
      });
    } catch (error) {
      console.error('Confirmation error:', error);
      res.status(500).json({ message: 'Failed to confirm email' });
    }
  });

  // Quiz start
  app.get('/api/quiz/start', async (req, res) => {
    try {
      const { uid, date, subject } = req.query;
      
      if (!uid || !date || !subject) {
        return res.status(400).json({ message: 'Missing required parameters' });
      }

      const user = await storage.getUserById(uid as string);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      if (!user.confirmedAt) {
        return res.status(400).json({ message: 'Email not confirmed' });
      }

      const dateFor = new Date(date as string);
      const { instance, questions, sessionToken } = await quizService.startQuiz(uid as string, subject as string, dateFor);

      res.json({
        quizInstance: instance,
        questions: questions.map(q => ({
          id: q.id,
          questionText: q.questionText,
          answers: q.answers,
          // Don't send correct answer to client
        })),
        user: {
          id: user.id.substring(0, 6),
          school: user.school,
        },
        sessionToken: sessionToken,
      });
    } catch (error) {
      console.error('Quiz start error:', error);
      res.status(500).json({ message: error instanceof Error ? error.message : 'Failed to start quiz' });
    }
  });

  // Quiz answer submission
  app.post('/api/quiz/answer', async (req, res) => {
    try {
      const { quizInstanceId, questionId, selectedIndex, sessionToken, responseTimeMs } = req.body;
      
      if (!quizInstanceId || !questionId || selectedIndex === undefined || !sessionToken) {
        return res.status(400).json({ message: 'Missing required fields (including session token)' });
      }

      const result = await quizService.submitAnswer(
        quizInstanceId, 
        questionId, 
        selectedIndex, 
        sessionToken, 
        responseTimeMs
      );
      res.json(result);
    } catch (error) {
      console.error('Submit answer error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to submit answer';
      res.status(500).json({ message: errorMessage });
    }
  });

  // Track question start for server-side timing
  app.post('/api/quiz/question-start', async (req, res) => {
    try {
      const { quizInstanceId, questionId, sessionToken } = req.body;
      
      if (!quizInstanceId || !questionId || !sessionToken) {
        return res.status(400).json({ message: 'Missing required fields' });
      }

      // Validate session token
      const validation = await storage.validateSessionToken(sessionToken);
      if (!validation.isValid || validation.quizInstanceId !== quizInstanceId) {
        return res.status(401).json({ message: 'Invalid session token' });
      }

      await storage.trackQuestionStart(quizInstanceId, questionId);
      res.json({ success: true });
    } catch (error) {
      console.error('Question start tracking error:', error);
      res.status(500).json({ message: 'Failed to track question start' });
    }
  });

  // Quiz completion
  app.post('/api/quiz/complete', async (req, res) => {
    try {
      const { quizInstanceId, sessionToken } = req.body;
      
      if (!quizInstanceId || !sessionToken) {
        return res.status(400).json({ message: 'Quiz instance ID and session token required' });
      }

      // Validate session token before completion
      const validation = await storage.validateSessionToken(sessionToken);
      if (!validation.isValid || validation.quizInstanceId !== quizInstanceId) {
        return res.status(401).json({ message: 'Invalid session token' });
      }

      // Complete the quiz
      const result = await quizService.completeQuiz(quizInstanceId);
      
      // Invalidate ALL tokens for this quiz instance after completion
      await storage.invalidateAllTokensForQuiz(quizInstanceId);
      
      res.json(result);
    } catch (error) {
      console.error('Complete quiz error:', error);
      res.status(500).json({ message: 'Failed to complete quiz' });
    }
  });

  // Contact form
  app.post('/api/contact', async (req, res) => {
    try {
      const contactData = contactSchema.parse(req.body);
      
      // In a real app, you'd send this to the owner's email
      console.log('Contact form submission:', contactData);
      
      res.json({ message: 'Message sent successfully' });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to send message' });
    }
  });

  // Unsubscribe
  app.get('/api/unsubscribe', async (req, res) => {
    try {
      const { token } = req.query;
      
      if (!token || typeof token !== 'string') {
        return res.status(400).json({ message: 'Unsubscribe token required' });
      }

      const user = await storage.getUserByUnsubscribeToken(token);
      if (!user) {
        return res.status(404).json({ message: 'Invalid unsubscribe token' });
      }

      await storage.updateUserActive(user.id, false);
      
      res.json({ 
        message: 'Successfully unsubscribed',
        email: user.email,
      });
    } catch (error) {
      console.error('Unsubscribe error:', error);
      res.status(500).json({ message: 'Failed to unsubscribe' });
    }
  });

  // Testing/Development endpoints
  app.get('/api/quiz-questions', async (_req, res) => {
    try {
      const questions = await storage.getAllQuizQuestions();
      res.json(questions);
    } catch (error) {
      console.error('Get quiz questions error:', error);
      res.status(500).json({ message: 'Failed to get quiz questions' });
    }
  });

  app.get('/api/users', async (_req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error('Get users error:', error);
      res.status(500).json({ message: 'Failed to get users' });
    }
  });

  // Simplified admin endpoints for testing
  app.post('/api/admin/refresh-content', async (_req, res) => {
    try {
      // Load content for the sample week (2024-01-08)
      const weekOf = new Date('2024-01-08');
      const result = await contentLoader.loadWeeklyContent(weekOf);
      res.json(result);
    } catch (error) {
      console.error('Content refresh error:', error);
      res.status(500).json({ message: error instanceof Error ? error.message : 'Failed to refresh content' });
    }
  });

  // Admin/Task endpoints (require secret)
  app.post('/api/tasks/run-daily-email', async (req, res) => {
    try {
      const { secret, date } = req.body;
      
      const expectedSecret = process.env.CRON_SHARED_SECRET || 'dev-secret-123';
      if (secret !== expectedSecret) {
        return res.status(401).json({ message: 'Invalid secret' });
      }

      const emailDate = date ? new Date(date) : new Date();
      const result = await schedulerService.runDailyEmail(emailDate);
      
      res.json(result);
    } catch (error) {
      console.error('Daily email error:', error);
      res.status(500).json({ message: 'Failed to send daily emails' });
    }
  });

  app.post('/api/tasks/refresh-content', async (req, res) => {
    try {
      const { secret, week_of } = req.body;
      
      const expectedSecret = process.env.CRON_SHARED_SECRET || 'dev-secret-123';
      if (secret !== expectedSecret) {
        return res.status(401).json({ message: 'Invalid secret' });
      }

      if (!week_of) {
        return res.status(400).json({ message: 'week_of parameter required (YYYY-MM-DD format)' });
      }

      const weekOf = new Date(week_of);
      const result = await contentLoader.loadWeeklyContent(weekOf);
      
      res.json(result);
    } catch (error) {
      console.error('Content refresh error:', error);
      res.status(500).json({ message: error instanceof Error ? error.message : 'Failed to refresh content' });
    }
  });

  app.get('/api/tasks/validate-content', async (req, res) => {
    try {
      const { secret, week_of } = req.query;
      
      const expectedSecret = process.env.CRON_SHARED_SECRET || 'dev-secret-123';
      if (secret !== expectedSecret) {
        return res.status(401).json({ message: 'Invalid secret' });
      }

      if (!week_of || typeof week_of !== 'string') {
        return res.status(400).json({ message: 'week_of parameter required (YYYY-MM-DD format)' });
      }

      const weekOf = new Date(week_of);
      const result = await contentLoader.validateWeeklyContent(weekOf);
      
      res.json(result);
    } catch (error) {
      console.error('Content validation error:', error);
      res.status(500).json({ message: 'Failed to validate content' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
