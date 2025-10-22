import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Users, 
  FileText, 
  Eye, 
  ThumbsUp, 
  Plus, 
  TrendingUp,
  Calendar,
  Target,
  Loader2
} from "lucide-react";
import { Link } from "react-router-dom";
import { jobService, Job } from "@/services/jobService";
import { categoryService, Category } from "@/services/categoryService";
import { analyticsService, DashboardStats } from "@/services/analyticsService";

const Dashboard = () => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [analytics, setAnalytics] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      // Load jobs, categories, and analytics in parallel
      const [jobsResponse, categoriesResponse, analyticsResponse] = await Promise.all([
        jobService.getJobs(1, 10),
        categoryService.getCategories(),
        analyticsService.getDashboardStats()
      ]);
      
      setJobs(jobsResponse.data.jobs);
      setCategories(categoriesResponse.data.categories);
      setAnalytics(analyticsResponse.data);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Use real analytics data or fallback to calculated values
  const stats = analytics ? {
    totalJobs: analytics.totalJobs,
    totalUsers: analytics.totalUsers,
    totalViews: analytics.totalViews,
    totalLikes: analytics.totalLikes,
    activeJobs: analytics.activeJobs,
    pendingApplications: analytics.pendingApplications,
    featuredJobs: jobs.filter(job => job.is_featured).length,
    expiredJobs: jobs.filter(job => new Date(job.to_date) < new Date()).length,
    totalCategories: categories.length,
    growth: analytics.growth
  } : {
    totalJobs: jobs.length,
    totalUsers: 0,
    totalViews: 0,
    totalLikes: 0,
    activeJobs: jobs.filter(job => job.is_active).length,
    pendingApplications: 0,
    featuredJobs: jobs.filter(job => job.is_featured).length,
    expiredJobs: jobs.filter(job => new Date(job.to_date) < new Date()).length,
    totalCategories: categories.length,
    growth: { users: 0, views: 0, likes: 0 }
  };

  // Get recent jobs (last 3)
  const recentJobs = jobs.slice(0, 3).map(job => ({
    id: job.id,
    title: job.title,
    category: job.category,
    applications: 0, // Not available in current API
    views: 0, // Not available in current API
    likes: 0, // Not available in current API
    deadline: job.to_date,
    subtitle: job.subtitle,
    is_featured: job.is_featured,
    is_active: job.is_active
  }));

  const quickActions = [
    {
      title: "Create New Job",
      description: "Add a new job posting",
      icon: Plus,
      href: "/jobs/new",
      color: "bg-primary text-primary-foreground"
    },
    {
      title: "View All Jobs",
      description: "Manage existing jobs",
      icon: FileText,
      href: "/jobs",
      color: "bg-success text-success-foreground"
    },
    {
      title: "User Analytics",
      description: "Check user engagement",
      icon: Users,
      href: "/users",
      color: "bg-warning text-warning-foreground"
    },
    {
      title: "Performance Insights",
      description: "View detailed analytics",
      icon: TrendingUp,
      href: "/analytics",
      color: "bg-purple-500 text-white"
    }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading dashboard data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Welcome back, Admin</h2>
          <p className="text-muted-foreground mt-1">
            Here's what's happening with your job notifications today.
          </p>
        </div>
        <Button asChild className="gradient-primary shadow-primary hover:opacity-90">
          <Link to="/jobs/new">
            <Plus className="w-4 h-4 mr-2" />
            Create Job
          </Link>
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="dashboard-card dashboard-card-hover">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Jobs</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalJobs}</div>
            <p className="text-xs text-muted-foreground">
              {stats.activeJobs} active jobs
            </p>
          </CardContent>
        </Card>

        <Card className="dashboard-card dashboard-card-hover">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalUsers.toLocaleString()}</div>
            <p className={`text-xs ${stats.growth.users >= 0 ? 'text-success' : 'text-destructive'}`}>
              {stats.growth.users >= 0 ? '+' : ''}{stats.growth.users}% from last month
            </p>
          </CardContent>
        </Card>

        <Card className="dashboard-card dashboard-card-hover">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Views</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalViews.toLocaleString()}</div>
            <p className={`text-xs ${stats.growth.views >= 0 ? 'text-success' : 'text-destructive'}`}>
              {stats.growth.views >= 0 ? '+' : ''}{stats.growth.views}% from last week
            </p>
          </CardContent>
        </Card>

        <Card className="dashboard-card dashboard-card-hover">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Likes</CardTitle>
            <ThumbsUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalLikes.toLocaleString()}</div>
            <p className={`text-xs ${stats.growth.likes >= 0 ? 'text-success' : 'text-destructive'}`}>
              {stats.growth.likes >= 0 ? '+' : ''}{stats.growth.likes}% engagement rate
            </p>
          </CardContent>
        </Card>

      </div>

      {/* Quick Actions */}
      <div>
        <h3 className="text-xl font-semibold mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((action) => (
            <Card key={action.title} className="dashboard-card hover-lift cursor-pointer">
              <CardContent className="p-4">
                <Link to={action.href} className="block">
                  <div className={`inline-flex p-3 rounded-lg ${action.color} mb-3`}>
                    <action.icon className="w-6 h-6" />
                  </div>
                  <h4 className="font-semibold mb-1">{action.title}</h4>
                  <p className="text-sm text-muted-foreground">{action.description}</p>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Recent Jobs Table */}
      <Card className="dashboard-card">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Recent Job Posts</CardTitle>
              <CardDescription>
                Your latest job postings and their performance
              </CardDescription>
            </div>
            <Button variant="outline" asChild>
              <Link to="/jobs">View All</Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 font-medium">Job Title</th>
                  <th className="text-left py-3 font-medium">Category</th>
                  <th className="text-center py-3 font-medium">Applications</th>
                  <th className="text-center py-3 font-medium">Views</th>
                  <th className="text-center py-3 font-medium">Likes</th>
                  <th className="text-left py-3 font-medium">Deadline</th>
                </tr>
              </thead>
              <tbody>
                {recentJobs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-muted-foreground">
                      No jobs found. <Link to="/jobs/new" className="text-primary hover:underline">Create your first job</Link>
                    </td>
                  </tr>
                ) : (
                  recentJobs.map((job) => (
                    <tr key={job.id} className="border-b hover:bg-muted/30 transition-colors">
                      <td className="py-3 font-medium">
                        <div>
                          <div className="font-medium">{job.title}</div>
                          {job.subtitle && (
                            <div className="text-sm text-muted-foreground">{job.subtitle}</div>
                          )}
                        </div>
                      </td>
                      <td className="py-3">
                        <span className="inline-flex px-2 py-1 bg-primary-light text-primary text-xs rounded-full">
                          {job.category}
                        </span>
                      </td>
                      <td className="py-3 text-center">
                        <span className="text-muted-foreground">-</span>
                      </td>
                      <td className="py-3 text-center">
                        <span className="text-muted-foreground">-</span>
                      </td>
                      <td className="py-3 text-center">
                        <span className="text-muted-foreground">-</span>
                      </td>
                      <td className="py-3 text-muted-foreground">
                        <div className="flex items-center space-x-2">
                          <span>{new Date(job.deadline).toLocaleDateString()}</span>
                          {job.is_featured && (
                            <span className="inline-flex px-1.5 py-0.5 bg-yellow-100 text-yellow-800 text-xs rounded">
                              Featured
                            </span>
                          )}
                          {!job.is_active && (
                            <span className="inline-flex px-1.5 py-0.5 bg-red-100 text-red-800 text-xs rounded">
                              Inactive
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;