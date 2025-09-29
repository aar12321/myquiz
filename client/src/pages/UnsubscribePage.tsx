import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";

export default function UnsubscribePage() {
  const { toast } = useToast();
  const [unsubscribeStatus, setUnsubscribeStatus] = useState<'loading' | 'success' | 'error' | 'no-token'>('loading');
  const [userEmail, setUserEmail] = useState<string>("");

  const unsubscribeMutation = useMutation({
    mutationFn: async (token: string) => {
      const response = await apiRequest("GET", `/api/unsubscribe?token=${encodeURIComponent(token)}`);
      return response.json();
    },
    onSuccess: (data) => {
      setUnsubscribeStatus('success');
      setUserEmail(data.email);
      toast({
        title: "Successfully Unsubscribed",
        description: "You will no longer receive daily quiz emails.",
      });
    },
    onError: (error) => {
      setUnsubscribeStatus('error');
      toast({
        title: "Unsubscribe Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    
    if (!token) {
      setUnsubscribeStatus('no-token');
      return;
    }

    unsubscribeMutation.mutate(token);
  }, []);

  if (unsubscribeStatus === 'loading') {
    return (
      <div className="py-16 bg-background min-h-screen flex items-center justify-center">
        <Card className="max-w-lg mx-4">
          <CardContent className="pt-6 text-center">
            <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
            <h2 className="text-xl font-bold text-foreground mb-2">Processing unsubscribe request...</h2>
            <p className="text-muted-foreground">Please wait while we update your preferences.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (unsubscribeStatus === 'no-token') {
    return (
      <div className="py-16 bg-background min-h-screen">
        <div className="max-w-lg mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="w-16 h-16 bg-destructive/10 rounded-full mx-auto mb-6 flex items-center justify-center">
            <XCircle className="w-8 h-8 text-destructive" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-4">Invalid Unsubscribe Link</h1>
          <p className="text-muted-foreground mb-6">
            The unsubscribe link appears to be invalid or incomplete. Please use the unsubscribe link from a recent DailyQuizzes email.
          </p>
          
          <Alert className="mb-6">
            <AlertDescription>
              <strong>Need help?</strong><br />
              If you continue to receive emails and cannot unsubscribe, please contact our support team.
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            <Link href="/contact">
              <Button data-testid="button-contact-support">
                Contact Support
              </Button>
            </Link>
            <br />
            <Link href="/">
              <Button variant="outline" data-testid="button-home">
                Back to Home
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (unsubscribeStatus === 'error') {
    return (
      <div className="py-16 bg-background min-h-screen">
        <div className="max-w-lg mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="w-16 h-16 bg-destructive/10 rounded-full mx-auto mb-6 flex items-center justify-center">
            <XCircle className="w-8 h-8 text-destructive" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-4">Unsubscribe Failed</h1>
          <p className="text-muted-foreground mb-6">
            We encountered an error while processing your unsubscribe request. This could mean the link has expired or is invalid.
          </p>
          
          <Alert className="mb-6">
            <AlertDescription>
              <strong>What you can do:</strong><br />
              • Try using a more recent unsubscribe link from your email<br />
              • Contact our support team for assistance
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            <Link href="/contact">
              <Button data-testid="button-contact-support">
                Contact Support
              </Button>
            </Link>
            <br />
            <Link href="/">
              <Button variant="outline" data-testid="button-home">
                Back to Home
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Success state
  return (
    <div className="py-16 bg-background min-h-screen">
      <div className="max-w-lg mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="w-16 h-16 bg-accent/10 rounded-full mx-auto mb-6 flex items-center justify-center">
          <CheckCircle className="w-8 h-8 text-accent" />
        </div>
        
        <h1 className="text-2xl font-bold text-foreground mb-4">Successfully Unsubscribed</h1>
        <p className="text-muted-foreground mb-2">
          You have been successfully unsubscribed from DailyQuizzes.
        </p>
        {userEmail && (
          <p className="text-sm text-muted-foreground mb-6">
            The email address <span className="font-medium text-foreground">{userEmail}</span> will no longer receive daily quiz emails.
          </p>
        )}
        
        <Card className="mb-6">
          <CardContent className="pt-4">
            <h3 className="font-medium text-foreground mb-2">What happens next?</h3>
            <ul className="text-sm text-muted-foreground space-y-1 text-left">
              <li>• You will stop receiving daily quiz emails immediately</li>
              <li>• Your account data remains in our system for dashboard purposes</li>
              <li>• You can resubscribe anytime by signing up again</li>
              <li>• Your quiz history and progress will be preserved</li>
            </ul>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            We're sorry to see you go! If you change your mind, you can always sign up again.
          </p>
          
          <div className="space-x-4">
            <Link href="/signup">
              <Button variant="outline" data-testid="button-resubscribe">
                Sign Up Again
              </Button>
            </Link>
            <Link href="/">
              <Button data-testid="button-home">
                Back to Home
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
