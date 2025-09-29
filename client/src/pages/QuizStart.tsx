import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import SubjectBadge from "@/components/SubjectBadge";
import { SUBJECTS, SUBJECT_ICONS } from "@/lib/constants";
import type { QuizStartResponse } from "@/lib/types";

export default function QuizStart() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [params, setParams] = useState<{
    uid?: string;
    date?: string;
    subject?: string;
  }>({});
  const [emailInput, setEmailInput] = useState("");
  const [showEmailInput, setShowEmailInput] = useState(false);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const uid = urlParams.get('uid');
    const date = urlParams.get('date');
    const subject = urlParams.get('subject');

    setParams({ uid: uid || undefined, date: date || undefined, subject: subject || undefined });
    
    if (!uid) {
      setShowEmailInput(true);
    }
  }, []);

  const startQuizMutation = useMutation({
    mutationFn: async (uid: string) => {
      const queryParams = new URLSearchParams({
        uid,
        date: params.date || new Date().toISOString().split('T')[0],
        subject: params.subject || 'math'
      });
      
      const response = await apiRequest("GET", `/api/quiz/start?${queryParams}`);
      return response.json() as Promise<QuizStartResponse>;
    },
    onSuccess: (data) => {
      // Store quiz data in session storage for the quiz page
      sessionStorage.setItem('currentQuiz', JSON.stringify({
        instance: data.quizInstance,
        questions: data.questions,
        user: data.user,
        sessionToken: data.sessionToken,
      }));
      setLocation(`/quiz/take/${data.quizInstance.id}`);
    },
    onError: (error) => {
      toast({
        title: "Failed to Start Quiz",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const lookupUserMutation = useMutation({
    mutationFn: async (email: string) => {
      // In a real app, you'd have an endpoint to look up user by email
      // For now, we'll simulate this
      throw new Error("User lookup not implemented - please use your UserID from the email");
    },
    onError: (error) => {
      toast({
        title: "User Lookup Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleStartQuiz = () => {
    if (params.uid) {
      startQuizMutation.mutate(params.uid);
    }
  };

  const handleEmailLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (emailInput) {
      lookupUserMutation.mutate(emailInput);
    }
  };

  if (showEmailInput && !params.uid) {
    return (
      <div className="py-16 bg-background min-h-screen">
        <div className="max-w-lg mx-auto px-4 sm:px-6 lg:px-8">
          <Card>
            <CardHeader>
              <CardTitle>Access Your Quiz</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-6">
                To start your quiz, we need to identify your account. You can find your UserID in any quiz email we've sent you.
              </p>
              
              <form onSubmit={handleEmailLookup} className="space-y-4">
                <div>
                  <Label htmlFor="email">Enter your email address</Label>
                  <Input
                    id="email"
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="your@email.com"
                    required
                    data-testid="input-email-lookup"
                  />
                </div>
                
                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={lookupUserMutation.isPending}
                  data-testid="button-lookup-user"
                >
                  {lookupUserMutation.isPending ? "Looking up..." : "Find My Account"}
                </Button>
              </form>

              <Alert className="mt-6">
                <AlertDescription>
                  <strong>Can't find your UserID?</strong><br />
                  Check your email for any DailyQuizzes messages. Your UserID appears in every quiz email we send.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const subjectKey = params.subject as keyof typeof SUBJECTS;
  const subjectName = SUBJECTS[subjectKey] || params.subject;
  const subjectIcon = SUBJECT_ICONS[subjectKey] || '📚';

  return (
    <div className="py-16 bg-background min-h-screen">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <Card>
          <CardHeader>
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center text-xl">
                {subjectIcon}
              </div>
              <div>
                <CardTitle className="text-2xl">Ready to Start Your Quiz?</CardTitle>
                <div className="flex items-center space-x-2 mt-2">
                  <SubjectBadge subject={params.subject || 'math'} />
                  <span className="text-muted-foreground">• 5 Questions • ~3 minutes</span>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="bg-muted/30 border border-border rounded-lg p-4">
                <h3 className="font-semibold text-foreground mb-2">Quiz Details</h3>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Subject: {subjectName}</li>
                  <li>• Questions: 5 multiple choice</li>
                  <li>• Time limit: 5 minutes</li>
                  <li>• Date: {params.date ? new Date(params.date).toLocaleDateString() : 'Today'}</li>
                </ul>
              </div>

              <Alert>
                <AlertDescription>
                  <strong>Important:</strong> Once you start, the timer begins immediately. Make sure you're ready to focus for the next few minutes.
                </AlertDescription>
              </Alert>

              <Button 
                onClick={handleStartQuiz}
                disabled={startQuizMutation.isPending || !params.uid}
                className="w-full"
                size="lg"
                data-testid="button-start-quiz"
              >
                {startQuizMutation.isPending ? "Starting Quiz..." : `Start ${subjectName} Quiz`}
              </Button>

              {params.uid && (
                <p className="text-sm text-muted-foreground text-center">
                  UserID: <code className="font-mono">{params.uid.substring(0, 6)}</code>
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
