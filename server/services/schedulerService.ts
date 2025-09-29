import { storage } from "../storage";
import { emailService } from "./emailService";

export class SchedulerService {
  
  async runDailyEmail(date: Date = new Date()): Promise<{
    sent: number;
    failed: number;
    errors: string[];
  }> {
    const users = await storage.getActiveUsers();
    let sent = 0;
    let failed = 0;
    const errors: string[] = [];

    const dateFor = new Date(date);
    dateFor.setHours(0, 0, 0, 0);

    for (const user of users) {
      try {
        // Check if email already sent today
        const existingLog = await storage.getEmailLog(user.id, dateFor);
        if (existingLog && existingLog.status === 'sent') {
          continue; // Skip if already sent
        }

        // Rate limiting: Enforce 120ms delay between sends (8.3 req/sec) to stay under Resend's 10 req/sec limit
        if (sent > 0) {
          await new Promise(resolve => setTimeout(resolve, 120));
        }

        // Generate quiz links
        const baseUrl = process.env.APP_BASE_URL || 'http://localhost:5000';
        const quizLinks = [
          {
            subject: 'math',
            link: `${baseUrl}/quiz/start?uid=${user.id}&date=${dateFor.toISOString().split('T')[0]}&subject=math`
          },
          {
            subject: 'science',
            link: `${baseUrl}/quiz/start?uid=${user.id}&date=${dateFor.toISOString().split('T')[0]}&subject=science`
          },
          {
            subject: 'english',
            link: `${baseUrl}/quiz/start?uid=${user.id}&date=${dateFor.toISOString().split('T')[0]}&subject=english`
          },
          {
            subject: 'history',
            link: `${baseUrl}/quiz/start?uid=${user.id}&date=${dateFor.toISOString().split('T')[0]}&subject=history`
          },
          {
            subject: 'test',
            link: `${baseUrl}/quiz/start?uid=${user.id}&date=${dateFor.toISOString().split('T')[0]}&subject=test`
          }
        ];

        // Send email with retry logic (3 total attempts)
        let providerId: string | undefined;
        let attempt = 0;
        const maxAttempts = 3;

        while (attempt < maxAttempts) {
          try {
            providerId = await emailService.sendDailyDigest(user, dateFor, quizLinks);
            break; // Success, exit retry loop
          } catch (retryError) {
            attempt++;
            if (attempt >= maxAttempts) {
              throw retryError; // Final attempt failed
            }
            // Wait before retry with exponential backoff + jitter (1s, 2s base)
            const baseDelay = Math.pow(2, attempt) * 1000;
            const jitter = Math.random() * 1000; // 0-1s jitter
            await new Promise(resolve => setTimeout(resolve, baseDelay + jitter));
          }
        }
        
        // Log success
        await storage.logEmail(user.id, dateFor, 'sent', providerId);
        sent++;

      } catch (error) {
        // Log failure
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        await storage.logEmail(user.id, dateFor, 'failed', undefined, errorMessage);
        errors.push(`${user.email}: ${errorMessage}`);
        failed++;
      }
    }

    return { sent, failed, errors };
  }

  async getEmailStats(date: Date = new Date()): Promise<{
    totalUsers: number;
    sent: number;
    failed: number;
    pending: number;
  }> {
    const dateFor = new Date(date);
    dateFor.setHours(0, 0, 0, 0);

    const activeUsers = await storage.getActiveUsers();
    const totalUsers = activeUsers.length;

    // Get actual email logs for the date
    let sent = 0;
    let failed = 0;
    
    for (const user of activeUsers) {
      const log = await storage.getEmailLog(user.id, dateFor);
      if (log) {
        if (log.status === 'sent') {
          sent++;
        } else if (log.status === 'failed') {
          failed++;
        }
      }
    }

    const pending = totalUsers - sent - failed;

    return {
      totalUsers,
      sent,
      failed,
      pending,
    };
  }
}

export const schedulerService = new SchedulerService();
