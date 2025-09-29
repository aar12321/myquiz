import { useState, useEffect } from "react";

interface QuizTimerProps {
  onTimeUp?: () => void;
  initialSeconds?: number;
}

export default function QuizTimer({ onTimeUp, initialSeconds = 300 }: QuizTimerProps) {
  const [timeLeft, setTimeLeft] = useState(initialSeconds);

  useEffect(() => {
    if (timeLeft <= 0) {
      onTimeUp?.();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, onTimeUp]);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <div className="text-right">
      <div className={`text-2xl font-bold ${timeLeft < 60 ? 'text-destructive' : 'text-primary'}`}>
        {minutes}:{seconds.toString().padStart(2, '0')}
      </div>
      <p className="text-sm text-muted-foreground">Time Remaining</p>
    </div>
  );
}
