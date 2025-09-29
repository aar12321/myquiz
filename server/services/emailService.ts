import fs from 'fs/promises';
import path from 'path';
import { Resend } from 'resend';

export interface EmailProvider {
  sendEmail(to: string, subject: string, htmlContent: string): Promise<string>;
}

export class MockEmailProvider implements EmailProvider {
  async sendEmail(to: string, subject: string, htmlContent: string): Promise<string> {
    console.log(`[MOCK EMAIL] To: ${to}, Subject: ${subject}`);
    console.log(`[MOCK EMAIL] Content preview: ${htmlContent.substring(0, 200)}...`);
    return `mock-${Date.now()}`;
  }
}

export class ResendEmailProvider implements EmailProvider {
  private resend: Resend;
  private fromEmail: string;

  constructor(apiKey: string, fromEmail: string = 'noreply@dailyquizzes.com') {
    this.resend = new Resend(apiKey);
    this.fromEmail = fromEmail;
  }

  async sendEmail(to: string, subject: string, htmlContent: string): Promise<string> {
    try {
      const { data, error } = await this.resend.emails.send({
        from: this.fromEmail,
        to: [to],
        subject: subject,
        html: htmlContent,
      });

      if (error) {
        throw new Error(`Resend API error: ${error.message}`);
      }

      if (!data?.id) {
        throw new Error('Resend API returned no email ID');
      }

      return data.id;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to send email via Resend: ${errorMessage}`);
    }
  }

  async sendBatch(emails: Array<{to: string, subject: string, html: string}>): Promise<string[]> {
    // For now, send emails one by one to avoid batch API complexity
    // In production, this can be optimized with proper rate limiting
    const results: string[] = [];

    for (const email of emails) {
      try {
        const id = await this.sendEmail(email.to, email.subject, email.html);
        results.push(id);
        
        // Add small delay to respect rate limits (Resend allows 10 req/sec)
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        throw error; // Re-throw to handle in calling code
      }
    }

    return results;
  }
}

export class EmailService {
  private provider: EmailProvider;

  constructor(provider?: EmailProvider) {
    if (provider) {
      this.provider = provider;
    } else {
      // Auto-select provider based on environment
      const resendApiKey = process.env.RESEND_API_KEY;
      const fromEmail = process.env.EMAIL_FROM || 'noreply@dailyquizzes.com';
      
      if (resendApiKey) {
        // Use Resend if API key is available (production or dev with key)
        this.provider = new ResendEmailProvider(resendApiKey, fromEmail);
        console.log('[EMAIL] Using Resend provider for email delivery');
        
        // Warn about domain verification for production readiness
        if (!process.env.EMAIL_FROM) {
          console.warn('[EMAIL] WARNING: EMAIL_FROM not set, using default. Ensure noreply@dailyquizzes.com is verified in Resend dashboard');
        } else if (!fromEmail.includes('@')) {
          console.warn('[EMAIL] WARNING: Invalid EMAIL_FROM format. Ensure it is a valid email address verified in Resend dashboard');
        } else {
          const domain = fromEmail.split('@')[1];
          console.log(`[EMAIL] Using sender email: ${fromEmail}. Ensure domain ${domain} is verified in Resend dashboard`);
        }
      } else {
        // Fall back to mock provider for development
        this.provider = new MockEmailProvider();
        console.log('[EMAIL] Using Mock provider for email delivery');
      }
    }
  }

  async sendDailyDigest(user: any, date: Date, quizLinks: any[]): Promise<string> {
    const templatePath = path.join(process.cwd(), 'server/templates/emails/daily-digest.html');
    let template = await fs.readFile(templatePath, 'utf-8');

    // Replace template variables
    const baseUrl = process.env.APP_BASE_URL || 'http://localhost:5000';
    template = template
      .replace(/{{USER_ID}}/g, user.id.substring(0, 6))
      .replace(/{{DATE}}/g, date.toLocaleDateString())
      .replace(/{{BASE_URL}}/g, baseUrl)
      .replace(/{{MATH_LINK}}/g, quizLinks.find(l => l.subject === 'math')?.link || '#')
      .replace(/{{SCIENCE_LINK}}/g, quizLinks.find(l => l.subject === 'science')?.link || '#')
      .replace(/{{ENGLISH_LINK}}/g, quizLinks.find(l => l.subject === 'english')?.link || '#')
      .replace(/{{HISTORY_LINK}}/g, quizLinks.find(l => l.subject === 'history')?.link || '#')
      .replace(/{{TEST_LINK}}/g, quizLinks.find(l => l.subject === 'test')?.link || '#')
      .replace(/{{MATH_TOPIC}}/g, user.topics.math || 'General')
      .replace(/{{SCIENCE_TOPIC}}/g, user.topics.science || 'General')
      .replace(/{{ENGLISH_TOPIC}}/g, user.topics.english || 'General')
      .replace(/{{HISTORY_TOPIC}}/g, user.topics.history || 'General')
      .replace(/{{TEST_TOPIC}}/g, user.topics.test || 'General')
      .replace(/{{UNSUBSCRIBE_LINK}}/g, `${baseUrl}/unsubscribe?token=${user.unsubscribeToken}`);

    // Validate that all placeholders have been replaced
    this.validateTemplateRendering(template);

    return await this.provider.sendEmail(
      user.email,
      'Your Daily Quizzes Are Ready! 📚',
      template
    );
  }

  private validateTemplateRendering(htmlContent: string): void {
    // Check for unreplaced {{ }} placeholders
    const unreadyPlaceholders = htmlContent.match(/\{\{[^}]+\}\}/g);
    if (unreadyPlaceholders) {
      throw new Error(`Email template has unreplaced placeholders: ${unreadyPlaceholders.join(', ')}`);
    }

    // Check for lingering ${} expressions 
    const unreplacedExpressions = htmlContent.match(/\$\{[^}]+\}/g);
    if (unreplacedExpressions) {
      throw new Error(`Email template has unreplaced expressions: ${unreplacedExpressions.join(', ')}`);
    }
  }

  async sendConfirmationEmail(user: any): Promise<string> {
    const confirmLink = `${process.env.APP_BASE_URL || 'http://localhost:5000'}/confirm?email=${encodeURIComponent(user.email)}`;
    
    const htmlContent = `
      <div style="font-family: Inter, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <div style="width: 48px; height: 48px; background: #2563eb; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 16px;">
            <span style="color: white; font-size: 24px;">📚</span>
          </div>
          <h1 style="color: #1e293b; margin: 0;">Welcome to DailyQuizzes!</h1>
        </div>
        
        <p style="color: #64748b; line-height: 1.6;">Hi there!</p>
        
        <p style="color: #64748b; line-height: 1.6;">
          Thanks for signing up! Click the button below to confirm your email address and start receiving daily quizzes at 6:00 AM ET.
        </p>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${confirmLink}" style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 600;">
            Confirm Your Account
          </a>
        </div>
        
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 20px 0;">
          <p style="margin: 0; color: #475569; font-size: 14px;">
            <strong>Your UserID:</strong> <code style="background: white; padding: 4px 8px; border-radius: 4px; color: #2563eb; font-family: monospace;">${user.id.substring(0, 6)}</code>
          </p>
          <p style="margin: 8px 0 0 0; color: #64748b; font-size: 12px;">
            Save this UserID - you'll need it to access your quizzes.
          </p>
        </div>
        
        <p style="color: #64748b; font-size: 14px; text-align: center; margin-top: 40px;">
          If you didn't create this account, you can safely ignore this email.
        </p>
      </div>
    `;

    return await this.provider.sendEmail(
      user.email,
      'Confirm Your DailyQuizzes Account',
      htmlContent
    );
  }
}

export const emailService = new EmailService();
