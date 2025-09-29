import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Navigation from "@/components/Navigation";
import Landing from "@/pages/Landing";
import Signup from "@/pages/Signup";
import Confirmation from "@/pages/Confirmation";
import QuizStart from "@/pages/QuizStart";
import QuizTake from "@/pages/QuizTake";
import QuizResult from "@/pages/QuizResult";
import Dashboard from "@/pages/Dashboard";
import WhatIsThis from "@/pages/WhatIsThis";
import Contact from "@/pages/Contact";
import UnsubscribePage from "@/pages/UnsubscribePage";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <Switch>
        <Route path="/" component={Landing} />
        <Route path="/signup" component={Signup} />
        <Route path="/confirm" component={Confirmation} />
        <Route path="/quiz/start" component={QuizStart} />
        <Route path="/quiz/take/:instanceId" component={QuizTake} />
        <Route path="/quiz/result/:instanceId" component={QuizResult} />
        <Route path="/results/:instanceId" component={QuizResult} />
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/what-is-this" component={WhatIsThis} />
        <Route path="/contact" component={Contact} />
        <Route path="/unsubscribe" component={UnsubscribePage} />
        <Route component={NotFound} />
      </Switch>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
