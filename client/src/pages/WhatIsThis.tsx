import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ChevronDown } from "lucide-react";
import { useState } from "react";

export default function WhatIsThis() {
  const [openFaq, setOpenFaq] = useState<string | null>(null);

  const toggleFaq = (id: string) => {
    setOpenFaq(openFaq === id ? null : id);
  };

  const faqItems = [
    {
      id: "free",
      question: "Is DailyQuizzes free?",
      answer: "Yes! DailyQuizzes is completely free for students. Just sign up with your email and start receiving daily quizzes."
    },
    {
      id: "change-topics",
      question: "Can I change my topic preferences?",
      answer: "Absolutely! Use the \"Manage Preferences\" link in any email to update your topic selections for each subject."
    },
    {
      id: "miss-day",
      question: "What if I miss a day?",
      answer: "No problem! Quiz links expire after 24 hours, but you'll get fresh questions the next day. Focus on consistency rather than perfection."
    },
    {
      id: "privacy",
      question: "How is my privacy protected?",
      answer: "We only store your email and school name. The dashboard shows anonymous UserIDs, never personal information. You can unsubscribe anytime."
    }
  ];

  return (
    <div className="py-16 bg-background min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-foreground mb-4">What is DailyQuizzes?</h1>
          <p className="text-xl text-muted-foreground">A simple way to build knowledge and test readiness through daily practice.</p>
        </div>
        
        <div className="grid lg:grid-cols-2 gap-12 items-center mb-12">
          <div>
            <h2 className="text-2xl font-semibold text-foreground mb-4">How It Works</h2>
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-medium mt-0.5">1</div>
                <div>
                  <h3 className="font-medium text-foreground">Sign Up & Choose Topics</h3>
                  <p className="text-muted-foreground text-sm">Select specific topics within Math, Science, English, History, and SAT/ACT prep.</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-medium mt-0.5">2</div>
                <div>
                  <h3 className="font-medium text-foreground">Receive Daily Emails</h3>
                  <p className="text-muted-foreground text-sm">Get 5 quiz links delivered to your inbox every morning at 6:00 AM ET.</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-medium mt-0.5">3</div>
                <div>
                  <h3 className="font-medium text-foreground">Take Quick Quizzes</h3>
                  <p className="text-muted-foreground text-sm">Each quiz has 5 questions and takes 2-5 minutes. Perfect for your morning routine.</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-medium mt-0.5">4</div>
                <div>
                  <h3 className="font-medium text-foreground">Track Your Progress</h3>
                  <p className="text-muted-foreground text-sm">See immediate results and compare your performance on the public dashboard.</p>
                </div>
              </div>
            </div>
          </div>
          
          {/* Sample Schedule */}
          <Card className="bg-muted/30 border-border">
            <CardContent className="pt-6">
              <h3 className="font-semibold text-foreground mb-4">Sample Daily Schedule</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between py-2 border-b border-border">
                  <span className="text-sm text-muted-foreground">6:00 AM</span>
                  <span className="text-sm text-foreground">📧 Email arrives with 5 quiz links</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border">
                  <span className="text-sm text-muted-foreground">6:15 AM</span>
                  <span className="text-sm text-foreground">📊 Math Quiz (3 minutes)</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border">
                  <span className="text-sm text-muted-foreground">6:18 AM</span>
                  <span className="text-sm text-foreground">🔬 Science Quiz (2 minutes)</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border">
                  <span className="text-sm text-muted-foreground">Later...</span>
                  <span className="text-sm text-foreground">Complete remaining subjects</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-sm text-muted-foreground">Anytime</span>
                  <span className="text-sm text-foreground">📈 Check dashboard for progress</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* FAQ */}
        <div className="mb-12">
          <h2 className="text-2xl font-semibold text-foreground mb-6 text-center">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {faqItems.map((item) => (
              <Card key={item.id}>
                <Collapsible 
                  open={openFaq === item.id} 
                  onOpenChange={() => toggleFaq(item.id)}
                >
                  <CollapsibleTrigger 
                    className="w-full p-4 text-left flex items-center justify-between hover:bg-muted/50 transition-colors"
                    data-testid={`faq-${item.id}`}
                  >
                    <span className="font-medium text-foreground">{item.question}</span>
                    <ChevronDown className={`w-4 h-4 transition-transform ${openFaq === item.id ? 'rotate-180' : ''}`} />
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="px-4 pb-4">
                      <p className="text-muted-foreground text-sm">{item.answer}</p>
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </Card>
            ))}
          </div>
        </div>

        <div className="text-center">
          <Link href="/signup">
            <Button size="lg" data-testid="button-get-started">
              Get Started Today
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
