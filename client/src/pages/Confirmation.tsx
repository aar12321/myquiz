import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export default function Confirmation() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [userInfo, setUserInfo] = useState<{ userId?: string; email?: string }>({});

  const confirmMutation = useMutation({
    mutationFn: async (email: string) => {
      const response = await apiRequest("GET", `/api/confirm?email=${encodeURIComponent(email)}`);
      return response.json();
    },
    onSuccess: (data) => {
      setIsConfirmed(true);
      setUserInfo({ userId: data.userId });
      toast({
        title: "Email Confirmed!",
        description: "Your account is now active and you'll start receiving daily quizzes.",
      });
    },
    onError: (error) => {
      toast({
        title: "Confirmation Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const email = urlParams.get('email');
    
    if (email) {
      confirmMutation.mutate(email);
      setUserInfo({ email });
    } else {
      // If no email in URL, check if coming from signup
      const signupData = sessionStorage.getItem('signupData');
      if (signupData) {
        const { email: signupEmail } = JSON.parse(signupData);
        setUserInfo({ email: signupEmail });
      }
    }
  }, []);

  const handleDashboard = () => {
    setLocation("/dashboard");
  };

  if (confirmMutation.isPending) {
    return (
      <div className="py-16 bg-background min-h-screen flex items-center justify-center">
        <Card className="max-w-lg mx-4">
          <CardContent className="pt-6 text-center">
            <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
            <h2 className="text-xl font-bold text-foreground mb-2">Confirming your email...</h2>
            <p className="text-muted-foreground">Please wait while we verify your account.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="py-16 bg-background min-h-screen">
      <div className="max-w-lg mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="w-16 h-16 bg-accent/10 rounded-full mx-auto mb-6 flex items-center justify-center">
          <CheckCircle className="w-8 h-8 text-accent" />
        </div>
        
        {isConfirmed ? (
          <>
            <h1 className="text-2xl font-bold text-foreground mb-4">Welcome to DailyQuizzes!</h1>
            <p className="text-muted-foreground mb-6">
              Your email has been confirmed and your account is now active. You'll start receiving your daily quizzes tomorrow morning at 6:00 AM ET.
            </p>
            {userInfo.userId && (
              <Card className="mb-6">
                <CardContent className="pt-4">
                  <p className="text-sm text-muted-foreground">
                    <strong className="text-foreground">Your UserID:</strong>{" "}
                    <code className="bg-card px-2 py-1 rounded text-primary font-mono">
                      {userInfo.userId}
                    </code>
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Save this UserID - you'll need it to access your quizzes if you use a different device.
                  </p>
                </CardContent>
              </Card>
            )}
            <Button onClick={handleDashboard} data-testid="button-dashboard">
              View Dashboard →
            </Button>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-foreground mb-4">Check Your Email!</h1>
            <p className="text-muted-foreground mb-6">
              We've sent a confirmation email to{" "}
              {userInfo.email && (
                <span className="font-medium text-foreground">{userInfo.email}</span>
              )}
              . Click the link in the email to confirm your account and start receiving your daily quizzes.
            </p>
            <Card className="mb-6">
              <CardContent className="pt-4">
                <p className="text-sm text-muted-foreground">
                  <strong className="text-foreground">What's Next?</strong>
                </p>
                <ul className="text-sm text-muted-foreground mt-2 space-y-1">
                  <li>• Check your email inbox (and spam folder)</li>
                  <li>• Click the confirmation link</li>
                  <li>• Start receiving quizzes tomorrow at 6 AM ET</li>
                </ul>
              </CardContent>
            </Card>
            <Button onClick={handleDashboard} variant="outline" data-testid="button-preview-dashboard">
              Preview Dashboard
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
