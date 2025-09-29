import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import QuizTimer from "@/components/QuizTimer";
import SubjectBadge from "@/components/SubjectBadge";
import { SUBJECT_ICONS } from "@/lib/constants";
import { useAntiCheat } from "@/hooks/useAntiCheat";
import type { QuizQuestion, QuizInstance } from "@/lib/types";

interface QuizData {
  instance: QuizInstance;
  questions: QuizQuestion[];
  user: { id: string; school: string; };
  sessionToken: string;
}

export default function QuizTake({ params }: { params: { instanceId: string } }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [quizData, setQuizData] = useState<QuizData | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [timeUp, setTimeUp] = useState(false);

  // Anti-cheat monitoring
  const antiCheat = useAntiCheat({
    enableDevToolsDetection: true,
    enableTabSwitchDetection: true,
    enableCopyPasteDetection: true,
    onSuspiciousActivity: (activity) => {
      toast({
        title: "Security Warning",
        description: `Suspicious activity detected: ${activity}. Please ensure academic integrity.`,
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    const storedQuiz = sessionStorage.getItem('currentQuiz');
    if (storedQuiz) {
      const data: QuizData = JSON.parse(storedQuiz);
      if (data.instance.id === params.instanceId) {
        setQuizData(data);
        // Start anti-cheat timing for the first question
        antiCheat.startQuestionTimer();
      } else {
        // Wrong quiz data
        setLocation('/');
        toast({
          title: "Quiz Not Found",
          description: "The quiz session has expired or is invalid.",
          variant: "destructive",
        });
      }
    } else {
      setLocation('/');
    }
  }, [params.instanceId, setLocation, toast]);

  // Start timer when question changes and notify server
  useEffect(() => {
    if (quizData && quizData.questions[currentQuestion]) {
      antiCheat.startQuestionTimer();
      
      // Notify server of question start for server-side timing
      const trackQuestionStart = async () => {
        try {
          await apiRequest("POST", "/api/quiz/question-start", {
            quizInstanceId: params.instanceId,
            questionId: quizData.questions[currentQuestion].id,
            sessionToken: quizData.sessionToken,
          });
        } catch (error) {
          console.error('Failed to track question start:', error);
        }
      };
      
      trackQuestionStart();
    }
  }, [currentQuestion, quizData, params.instanceId]);

  const submitAnswerMutation = useMutation({
    mutationFn: async (data: { questionId: string; selectedIndex: number }) => {
      const responseTimeMs = antiCheat.getResponseTime();
      
      const response = await apiRequest("POST", "/api/quiz/answer", {
        quizInstanceId: params.instanceId,
        questionId: data.questionId,
        selectedIndex: data.selectedIndex,
        sessionToken: quizData?.sessionToken,
        responseTimeMs,
      });
      return response.json();
    },
    onError: (error) => {
      toast({
        title: "Failed to Save Answer",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const completeQuizMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/quiz/complete", {
        quizInstanceId: params.instanceId,
        sessionToken: quizData?.sessionToken,
      });
      return response.json();
    },
    onSuccess: () => {
      setLocation(`/quiz/result/${params.instanceId}`);
    },
    onError: (error) => {
      toast({
        title: "Failed to Complete Quiz",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAnswerSelect = (answerIndex: number) => {
    setSelectedAnswer(answerIndex);
  };

  const handleNext = () => {
    if (selectedAnswer !== null && quizData) {
      const questionId = quizData.questions[currentQuestion].id;
      
      // Save answer locally
      setAnswers(prev => ({ ...prev, [currentQuestion]: selectedAnswer }));
      
      // Submit answer to backend
      submitAnswerMutation.mutate({ questionId, selectedIndex: selectedAnswer });

      if (currentQuestion < quizData.questions.length - 1) {
        // Move to next question
        setCurrentQuestion(prev => prev + 1);
        setSelectedAnswer(null);
      } else {
        // Complete quiz
        completeQuizMutation.mutate();
      }
    }
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(prev => prev - 1);
      setSelectedAnswer(answers[currentQuestion - 1] ?? null);
    }
  };

  const handleTimeUp = () => {
    setTimeUp(true);
    toast({
      title: "Time's Up!",
      description: "The quiz time limit has been reached.",
      variant: "destructive",
    });
    // Auto-complete the quiz
    completeQuizMutation.mutate();
  };

  if (!quizData) {
    return (
      <div className="py-16 bg-background min-h-screen flex items-center justify-center">
        <Card>
          <CardContent className="pt-6">
            <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-center text-muted-foreground">Loading quiz...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const question = quizData.questions[currentQuestion];
  const progress = ((currentQuestion + 1) / quizData.questions.length) * 100;
  const subjectIcon = SUBJECT_ICONS[quizData.instance.subject as keyof typeof SUBJECT_ICONS] || '📚';

  return (
    <div className="py-8 bg-background min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Quiz Header */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center text-xl">
                  {subjectIcon}
                </div>
                <div>
                  <h1 className="text-xl font-bold text-foreground">{quizData.instance.subject} Quiz</h1>
                  <p className="text-sm text-muted-foreground">{quizData.instance.topic} • {quizData.questions.length} Questions</p>
                </div>
              </div>
              <QuizTimer onTimeUp={handleTimeUp} initialSeconds={300} />
            </div>
            
            {/* Progress Bar */}
            <Progress value={progress} className="mb-2" />
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Question {currentQuestion + 1} of {quizData.questions.length}</span>
              <span>{Math.round(progress)}% Complete</span>
            </div>
          </CardContent>
        </Card>

        {/* Quiz Question */}
        <Card>
          <CardHeader>
            <h2 className="text-xl font-semibold text-foreground">
              {question.questionText}
            </h2>
          </CardHeader>
          <CardContent>
            {timeUp && (
              <Alert className="mb-6">
                <AlertDescription>
                  Time limit reached. The quiz will be submitted automatically.
                </AlertDescription>
              </Alert>
            )}

            <div className="space-y-4 mb-8">
              {question.answers.map((answer, index) => {
                const isSelected = selectedAnswer === index;
                const letter = String.fromCharCode(65 + index); // A, B, C, D...
                
                return (
                  <button
                    key={index}
                    onClick={() => !timeUp && handleAnswerSelect(index)}
                    disabled={timeUp}
                    className={`w-full text-left p-4 border rounded-lg transition-colors group ${
                      isSelected
                        ? 'border-primary bg-primary/5 border-2'
                        : 'border-border hover:border-primary hover:bg-primary/5'
                    } ${timeUp ? 'opacity-50 cursor-not-allowed' : ''}`}
                    data-testid={`answer-${index}`}
                  >
                    <div className="flex items-center">
                      <span 
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium mr-4 transition-colors ${
                          isSelected
                            ? 'bg-primary text-primary-foreground'
                            : 'border-2 border-muted text-muted-foreground group-hover:border-primary group-hover:text-primary'
                        }`}
                      >
                        {letter}
                      </span>
                      <span className="text-foreground">{answer}</span>
                    </div>
                  </button>
                );
              })}
            </div>
            
            <div className="flex justify-between">
              <Button 
                variant="outline"
                onClick={handlePrevious}
                disabled={currentQuestion === 0 || timeUp}
                data-testid="button-previous"
              >
                Previous
              </Button>
              <Button 
                onClick={handleNext}
                disabled={selectedAnswer === null || timeUp || submitAnswerMutation.isPending || completeQuizMutation.isPending}
                data-testid="button-next"
              >
                {submitAnswerMutation.isPending || completeQuizMutation.isPending 
                  ? "Saving..." 
                  : currentQuestion === quizData.questions.length - 1 
                    ? "Complete Quiz" 
                    : "Next Question"
                }
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
