import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Mail, Target, TrendingUp } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="py-20 bg-gradient-to-br from-primary/5 to-accent/5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
              Get 5 Short Quizzes in Your Inbox Every Morning at 6 AM
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Boost your knowledge across Math, Science, English, History, and SAT/ACT prep with personalized daily quizzes delivered straight to your email.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
              <Link href="/signup">
                <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90">
                  Start Learning Today
                </Button>
              </Link>
              <Link href="/what-is-this">
                <Button variant="outline" size="lg">
                  See How It Works
                </Button>
              </Link>
            </div>

            {/* Features Preview */}
            <div className="grid md:grid-cols-3 gap-8 mt-16">
              <Card>
                <CardContent className="pt-6 text-center">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg mx-auto mb-4 flex items-center justify-center">
                    <Mail className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">Daily Delivery</h3>
                  <p className="text-muted-foreground">Get 5 quizzes every morning at 6 AM ET, perfectly timed for your learning routine.</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="pt-6 text-center">
                  <div className="w-12 h-12 bg-accent/10 rounded-lg mx-auto mb-4 flex items-center justify-center">
                    <Target className="w-6 h-6 text-accent" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">Personalized Topics</h3>
                  <p className="text-muted-foreground">Choose specific topics within each subject to focus on areas you want to improve.</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="pt-6 text-center">
                  <div className="w-12 h-12 bg-secondary/10 rounded-lg mx-auto mb-4 flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-secondary" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">Track Progress</h3>
                  <p className="text-muted-foreground">View your performance and compare with other students from your school.</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-card border-t border-border py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
                  <span className="text-primary-foreground font-bold">📚</span>
                </div>
                <span className="text-lg font-semibold text-foreground">DailyQuizzes</span>
              </div>
              <p className="text-muted-foreground text-sm">
                Daily educational quizzes delivered to your inbox. Build knowledge, one question at a time.
              </p>
            </div>
            
            <div>
              <h4 className="font-semibold text-foreground mb-3">Platform</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/what-is-this"><span className="hover:text-foreground transition-colors cursor-pointer">How It Works</span></Link></li>
                <li><Link href="/dashboard"><span className="hover:text-foreground transition-colors cursor-pointer">Dashboard</span></Link></li>
                <li><span className="hover:text-foreground transition-colors cursor-pointer">Privacy Policy</span></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold text-foreground mb-3">Subjects</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><span className="hover:text-foreground transition-colors cursor-pointer">Mathematics</span></li>
                <li><span className="hover:text-foreground transition-colors cursor-pointer">Science</span></li>
                <li><span className="hover:text-foreground transition-colors cursor-pointer">English</span></li>
                <li><span className="hover:text-foreground transition-colors cursor-pointer">History</span></li>
                <li><span className="hover:text-foreground transition-colors cursor-pointer">SAT/ACT Prep</span></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold text-foreground mb-3">Support</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><span className="hover:text-foreground transition-colors cursor-pointer">Help Center</span></li>
                <li><Link href="/contact"><span className="hover:text-foreground transition-colors cursor-pointer">Contact Us</span></Link></li>
                <li><span className="hover:text-foreground transition-colors cursor-pointer">Terms of Service</span></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-border pt-8 mt-8 text-center text-sm text-muted-foreground">
            <p>&copy; 2024 DailyQuizzes. Made with ❤️ for students everywhere.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
