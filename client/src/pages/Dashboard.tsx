import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useQuery } from "@tanstack/react-query";
import SubjectBadge from "@/components/SubjectBadge";
import type { DashboardStats } from "@/lib/types";

export default function Dashboard() {
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ["/api/dashboard"],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  if (isLoading) {
    return (
      <div className="py-16 bg-background min-h-screen">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <div className="h-8 bg-muted rounded w-64 mb-2 animate-pulse"></div>
            <div className="h-4 bg-muted rounded w-96 animate-pulse"></div>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
            {[...Array(4)].map((_, i) => (
              <Card key={i}>
                <CardContent className="pt-6">
                  <div className="h-8 bg-muted rounded mb-1 animate-pulse"></div>
                  <div className="h-4 bg-muted rounded animate-pulse"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-16 bg-background min-h-screen flex items-center justify-center">
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-destructive mb-2">Failed to load dashboard data</p>
            <p className="text-sm text-muted-foreground">Please try again later</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const dashboardStats = stats as DashboardStats;

  return (
    <div className="py-16 bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Performance Dashboard</h1>
          <p className="text-muted-foreground">Track student performance across all subjects and schools</p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-foreground mb-1">{dashboardStats.activeStudents.toLocaleString()}</div>
              <p className="text-sm text-muted-foreground">Active Students</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-foreground mb-1">{dashboardStats.totalQuizzes.toLocaleString()}</div>
              <p className="text-sm text-muted-foreground">Quizzes Completed</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-accent mb-1">{dashboardStats.avgScore}%</div>
              <p className="text-sm text-muted-foreground">Average Score</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-foreground mb-1">{dashboardStats.schools}</div>
              <p className="text-sm text-muted-foreground">Schools</p>
            </CardContent>
          </Card>
        </div>

        {/* Subject Performance */}
        {dashboardStats.subjectStats && dashboardStats.subjectStats.length > 0 && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Average Scores by Subject (Last 7 Days)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {dashboardStats.subjectStats.map((stat) => (
                  <div key={stat.subject} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <SubjectBadge subject={stat.subject} />
                      <span className="text-sm text-muted-foreground">
                        {stat.attempts} attempts
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-semibold text-foreground">{stat.avgScore}%</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recent Activity Table */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Quiz Attempts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User ID</TableHead>
                    <TableHead>School</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Topic</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dashboardStats.recentQuizzes && dashboardStats.recentQuizzes.length > 0 ? (
                    dashboardStats.recentQuizzes.map((quiz) => (
                      <TableRow key={quiz.id}>
                        <TableCell>
                          <code className="text-primary font-mono text-sm">
                            {quiz.userId.substring(0, 6)}
                          </code>
                        </TableCell>
                        <TableCell className="text-sm">{quiz.user.school}</TableCell>
                        <TableCell>
                          <SubjectBadge subject={quiz.subject} />
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {quiz.topic}
                        </TableCell>
                        <TableCell className="text-sm font-medium text-accent">
                          {quiz.score}/{quiz.total}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {Math.floor(quiz.durationSeconds / 60)}m {quiz.durationSeconds % 60}s
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(quiz.completedAt).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                        No quiz data available yet
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
