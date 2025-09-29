import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle } from "lucide-react";
import SubjectBadge from "@/components/SubjectBadge";

interface QuizResult {
  instance: {
    id: string;
    subject: string;
    topic: string;
    score: number;
    total: number;
    durationSeconds: number;
  };
  questions: Array<{
    id: string;
    questionText: string;
    answers: string[];
    correctIndex: number;
    userAnswer?: number;
    isCorrect: boolean;
  }>;
}

export default function QuizResult({ params }: { params: { instanceId: string } }) {
  const [, setLocation] = useLocation();
  const [result, setResult] = useState<QuizResult | null>(null);

  useEffect(() => {
    // In a real app, you'd fetch the quiz results from the API
    // For now, we'll simulate the results
    const mockResult: QuizResult = {
      instance: {
        id: params.instanceId,
        subject: 'math',
        topic: 'geometry',
        score: 4,
        total: 5,
        durationSeconds: 222, // 3 minutes 42 seconds
      },
      questions: [
        {
          id: '1',
          questionText: 'What is the sum of interior angles of a triangle?',
          answers: ['90°', '120°', '180°', '360°'],
          correctIndex: 2,
          userAnswer: 2,
          isCorrect: true,
        },
        {
          id: '2',
          questionText: 'What is the area of a circle with radius 5?',
          answers: ['75π', '25π', '10π', '50π'],
          correctIndex: 1,
          userAnswer: 0,
          isCorrect: false,
        },
        // Add more mock questions...
      ],
    };
    
    setResult(mockResult);
  }, [params.instanceId]);

  const handleDashboard = () => {
    setLocation("/dashboard");
  };

  const handleHome = () => {
    setLocation("/");
  };

  if (!result) {
    return (
      <div className="py-16 bg-background min-h-screen flex items-center justify-center">
        <Card>
          <CardContent className="pt-6">
            <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-center text-muted-foreground">Loading results...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const percentage = Math.round((result.instance.score / result.instance.total) * 100);
  const minutes = Math.floor(result.instance.durationSeconds / 60);
  const seconds = result.instance.durationSeconds % 60;

  return (
    <div className="py-16 bg-background min-h-screen">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-accent/10 rounded-full mx-auto mb-4 flex items-center justify-center">
            <span className="text-3xl font-bold text-accent">
              {result.instance.score}/{result.instance.total}
            </span>
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">
            {percentage >= 80 ? "Great Job!" : percentage >= 60 ? "Good Work!" : "Keep Practicing!"}
          </h1>
          <p className="text-muted-foreground">
            You scored {percentage}% on your {result.instance.topic} quiz
          </p>
          <p className="text-sm text-muted-foreground mt-2">
            Completed in {minutes} minutes {seconds} seconds
          </p>
        </div>
        
        {/* Performance Summary */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardContent className="pt-6 text-center">
              <div className="text-2xl font-bold text-accent mb-2">{result.instance.score}</div>
              <p className="text-sm text-muted-foreground">Correct Answers</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <div className="text-2xl font-bold text-muted-foreground mb-2">
                {result.instance.total - result.instance.score}
              </div>
              <p className="text-sm text-muted-foreground">Incorrect</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <div className="text-2xl font-bold text-primary mb-2">{percentage}%</div>
              <p className="text-sm text-muted-foreground">Accuracy</p>
            </CardContent>
          </Card>
        </div>
        
        {/* Question Review */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Question Review</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {result.questions.map((question, index) => (
                <div 
                  key={question.id} 
                  className={`border-l-4 pl-4 ${
                    question.isCorrect ? 'border-accent' : 'border-destructive'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-sm font-medium ${
                      question.isCorrect ? 'text-accent' : 'text-destructive'
                    }`}>
                      Question {index + 1} • {question.isCorrect ? 'Correct' : 'Incorrect'}
                    </span>
                    {question.isCorrect ? (
                      <CheckCircle className="w-5 h-5 text-accent" />
                    ) : (
                      <XCircle className="w-5 h-5 text-destructive" />
                    )}
                  </div>
                  <p className="text-foreground mb-2">{question.questionText}</p>
                  <p className="text-sm text-muted-foreground">
                    Your answer: {question.userAnswer !== undefined 
                      ? question.answers[question.userAnswer] 
                      : 'No answer'} {question.isCorrect ? '✓' : '✗'}
                  </p>
                  {!question.isCorrect && (
                    <p className="text-sm text-accent">
                      Correct answer: {question.answers[question.correctIndex]}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        
        <div className="text-center space-x-4">
          <Button onClick={handleDashboard} data-testid="button-dashboard">
            View Dashboard
          </Button>
          <Button variant="outline" onClick={handleHome} data-testid="button-home">
            Back to Home
          </Button>
        </div>
      </div>
    </div>
  );
}
