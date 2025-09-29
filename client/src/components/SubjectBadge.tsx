import { cn } from "@/lib/utils";

interface SubjectBadgeProps {
  subject: string;
  className?: string;
}

export default function SubjectBadge({ subject, className }: SubjectBadgeProps) {
  const getSubjectStyles = (subject: string) => {
    switch (subject) {
      case 'math':
        return 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950 dark:text-orange-300 dark:border-orange-800';
      case 'science':
        return 'bg-green-50 text-green-700 border-green-200 dark:bg-green-950 dark:text-green-300 dark:border-green-800';
      case 'english':
        return 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950 dark:text-purple-300 dark:border-purple-800';
      case 'history':
        return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800';
      case 'test':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950 dark:text-indigo-300 dark:border-indigo-800';
      default:
        return 'bg-muted text-muted-foreground border-border';
    }
  };

  const getSubjectLabel = (subject: string) => {
    switch (subject) {
      case 'math':
        return 'Math';
      case 'science':
        return 'Science';
      case 'english':
        return 'English';
      case 'history':
        return 'History';
      case 'test':
        return 'SAT/ACT';
      default:
        return subject;
    }
  };

  return (
    <span 
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border",
        getSubjectStyles(subject),
        className
      )}
    >
      {getSubjectLabel(subject)}
    </span>
  );
}
