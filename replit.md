# DailyQuizzes

## Overview

DailyQuizzes is a web application that delivers personalized educational content to students via email. The platform sends 5 subject-specific quizzes (Math, Science, English, History, SAT/ACT prep) every morning at 6 AM ET, allowing students to practice and track their progress across multiple subjects. The system features user signup with topic customization, timed quiz sessions, progress tracking, and a public dashboard displaying anonymized performance statistics.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **Routing**: Wouter for client-side routing with pages for landing, signup, quiz taking, results, and dashboard
- **UI Components**: Radix UI primitives with shadcn/ui component library for consistent design
- **Styling**: Tailwind CSS with CSS custom properties for theming support
- **State Management**: TanStack Query for server state management and caching
- **Forms**: React Hook Form with Zod validation for type-safe form handling

### Backend Architecture
- **Runtime**: Node.js with Express.js server framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful APIs with structured endpoints for user management, quiz operations, and dashboard data
- **Error Handling**: Centralized error middleware with structured error responses
- **Request Logging**: Custom middleware for API request logging and performance monitoring

### Data Storage Solutions
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Connection**: Neon serverless PostgreSQL with connection pooling
- **Schema**: Relational design with tables for users, quiz questions, quiz instances, responses, email logs, and school aggregates
- **Migrations**: Drizzle-kit for database schema migrations and version control

### Authentication and Authorization
- **User Authentication**: Email-based signup with confirmation tokens (no password required)
- **Session Management**: Lightweight approach using user IDs and email verification
- **Quiz Access**: URL-based authentication with user ID and date parameters for quiz access
- **Unsubscribe**: Token-based unsubscribe mechanism for email opt-out

### External Service Integrations
- **Email Delivery**: Production-ready Resend integration with automatic fallback to mock provider for development
- **Email Templates**: HTML email templates with dynamic content injection and template validation
- **Email Reliability**: Retry logic with exponential backoff, rate limiting, and error handling
- **Scheduling**: External cron service integration (cron-job.org) with fallback endpoint triggers
- **Content Management**: File-based content loading system using YAML format for weekly quiz questions

### Quiz System Architecture
- **Content Delivery**: Weekly quiz content loaded from YAML files with subject/topic organization
- **Quiz Sessions**: Timed quiz instances with progress tracking and answer storage
- **Question Selection**: Randomized question selection from topic-specific question pools
- **Results Processing**: Immediate scoring with detailed answer feedback and performance analytics

### Scheduling and Email System
- **Daily Email Delivery**: Automated daily email dispatch at 6 AM ET with personalized quiz links
- **Email Logging**: Comprehensive email delivery tracking with status monitoring
- **Content Personalization**: User topic preferences drive subject-specific content selection
- **Link Generation**: Dynamic quiz link generation with user and date context

### Dashboard and Analytics
- **Public Dashboard**: Anonymized performance statistics displaying school-level and subject-level aggregates
- **Privacy Protection**: User anonymization using partial user IDs without personal information exposure
- **Real-time Data**: Live dashboard updates with performance metrics and participation statistics
- **Subject Analytics**: Per-subject performance tracking with average scores and attempt counts

## External Dependencies

- **Database**: Neon PostgreSQL serverless database with connection pooling
- **Email Services**: Resend for production email delivery (automatically falls back to mock provider in development)
- **Scheduling Service**: External cron service (cron-job.org) for daily email triggers
- **CDN/Assets**: Google Fonts for typography (Inter, DM Sans, Fira Code, Geist Mono, Architects Daughter)
- **UI Framework**: Radix UI primitives for accessible component foundations
- **Development Tools**: Vite with React plugin, ESBuild for server bundling, TypeScript compiler
- **Monitoring**: Replit-specific development plugins for error overlay and debugging

## Environment Variables

### Production Email (Resend Integration)
- `RESEND_API_KEY`: Required for production email delivery via Resend service
- `EMAIL_FROM`: Sender email address (defaults to 'noreply@dailyquizzes.com')
- `APP_BASE_URL`: Base URL for email links (defaults to 'http://localhost:5000')

### Database Connection
- `DATABASE_URL`: PostgreSQL connection string (automatically configured by Replit)

### Scheduling Security  
- `CRON_SHARED_SECRET`: Secret key for cron job authentication (defaults to 'dev-secret-123' in development)

### Session Management
- `SESSION_SECRET`: Secret for session cookie signing (automatically configured by Replit)