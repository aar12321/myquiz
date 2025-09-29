import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { ALL_TOPICS, SUBJECTS } from "@/lib/constants";

interface SignupData {
  email: string;
  school: string;
  topics: {
    math: string;
    science: string;
    english: string;
    history: string;
    test: string;
  };
}

export default function Signup() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [formData, setFormData] = useState<SignupData>({
    email: "",
    school: "",
    topics: {
      math: "",
      science: "",
      english: "",
      history: "",
      test: "",
    },
  });

  const signupMutation = useMutation({
    mutationFn: async (data: SignupData) => {
      const response = await apiRequest("POST", "/api/signup", data);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Account Created!",
        description: `Check your email for confirmation. Your UserID is ${data.userId}`,
      });
      setLocation("/confirm");
    },
    onError: (error) => {
      toast({
        title: "Signup Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    if (!formData.email || !formData.school) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    // Validate topic selections
    const missingTopics = Object.entries(formData.topics)
      .filter(([_, topic]) => !topic)
      .map(([subject, _]) => SUBJECTS[subject as keyof typeof SUBJECTS]);
    
    if (missingTopics.length > 0) {
      toast({
        title: "Topic Selection Required",
        description: `Please select topics for: ${missingTopics.join(", ")}`,
        variant: "destructive",
      });
      return;
    }

    signupMutation.mutate(formData);
  };

  const handleTopicChange = (subject: string, topic: string) => {
    setFormData(prev => ({
      ...prev,
      topics: {
        ...prev.topics,
        [subject]: topic,
      },
    }));
  };

  const getSubjectColor = (subject: string) => {
    switch (subject) {
      case 'math': return 'orange';
      case 'science': return 'green';
      case 'english': return 'purple';
      case 'history': return 'red';
      case 'test': return 'indigo';
      default: return 'gray';
    }
  };

  return (
    <div className="py-16 bg-background min-h-screen">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-4">Create Your Account</h1>
          <p className="text-muted-foreground">Tell us about yourself and choose your preferred topics for each subject.</p>
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle>Sign Up for Daily Quizzes</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Email & School */}
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="email">Email Address *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="your@email.com"
                    required
                    data-testid="input-email"
                  />
                </div>
                <div>
                  <Label htmlFor="school">School Name *</Label>
                  <Input
                    id="school"
                    value={formData.school}
                    onChange={(e) => setFormData(prev => ({ ...prev, school: e.target.value }))}
                    placeholder="Your High School"
                    required
                    data-testid="input-school"
                  />
                </div>
              </div>

              {/* Subject Topic Selection */}
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-foreground">Choose Your Topics</h3>
                
                {Object.entries(ALL_TOPICS).map(([subject, topics]) => {
                  const color = getSubjectColor(subject);
                  return (
                    <Card key={subject} className={`border-${color}-200 bg-${color}-50/50 dark:bg-${color}-950/20`}>
                      <CardContent className="pt-4">
                        <div className="flex items-center space-x-2 mb-3">
                          <div className={`w-6 h-6 bg-${color}-500 rounded text-white text-xs flex items-center justify-center font-medium`}>
                            {subject[0].toUpperCase()}
                          </div>
                          <Label className={`font-medium text-${color}-800 dark:text-${color}-200`}>
                            {SUBJECTS[subject as keyof typeof SUBJECTS]}
                          </Label>
                        </div>
                        <Select 
                          value={formData.topics[subject as keyof typeof formData.topics]} 
                          onValueChange={(value) => handleTopicChange(subject, value)}
                        >
                          <SelectTrigger className="w-full" data-testid={`select-${subject}`}>
                            <SelectValue placeholder={`Select a ${subject} topic`} />
                          </SelectTrigger>
                          <SelectContent>
                            {topics.map((topic) => (
                              <SelectItem key={topic.value} value={topic.value}>
                                {topic.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              <Button 
                type="submit" 
                className="w-full"
                disabled={signupMutation.isPending}
                data-testid="button-signup"
              >
                {signupMutation.isPending ? "Creating Account..." : "Create Account & Start Learning"}
              </Button>

              <p className="text-sm text-muted-foreground text-center">
                By creating an account, you'll receive daily quiz emails at 6:00 AM ET. You can unsubscribe anytime.
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
