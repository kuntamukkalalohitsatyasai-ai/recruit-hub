import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  Eye, 
  Calendar,
  Filter,
  MoreHorizontal,
  ExternalLink,
  Loader2
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { jobService, Job } from "@/services/jobService";
import { categoryService, Category } from "@/services/categoryService";

const JobList = () => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0
  });
  const { toast } = useToast();

  // Load jobs and categories from API
  useEffect(() => {
    loadJobs();
    loadCategories();
  }, [pagination.page, statusFilter, categoryFilter]);

  const loadJobs = async () => {
    setLoading(true);
    try {
      console.log('Loading jobs...', { page: pagination.page, limit: pagination.limit });
      const response = await jobService.getJobs(pagination.page, pagination.limit);
      console.log('Jobs response:', response);
      setJobs(response.data.jobs);
      setPagination(response.data.pagination);
    } catch (error) {
      console.error('Error loading jobs:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load jobs. Please try again."
      });
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    setCategoriesLoading(true);
    try {
      console.log('Loading categories...');
      const response = await categoryService.getCategories();
      console.log('Categories response:', response);
      setCategories(response.data.categories);
    } catch (error) {
      console.error('Error loading categories:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load categories. Please try again."
      });
    } finally {
      setCategoriesLoading(false);
    }
  };


  // Filter jobs based on search and filters
  const filteredJobs = jobs.filter(job => {
    const matchesSearch = job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (job.subtitle && job.subtitle.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = !categoryFilter || categoryFilter === 'all' || job.category === categoryFilter;
    const matchesStatus = !statusFilter || (statusFilter === 'active' ? job.is_active : !job.is_active);
    
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const handleDelete = async (jobId: number) => {
    try {
      await jobService.deleteJob(jobId);
      setJobs(jobs.filter(job => job.id !== jobId));
      toast({
        title: "Job Deleted",
        description: "The job posting has been deleted successfully."
      });
    } catch (error) {
      console.error('Error deleting job:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete job. Please try again."
      });
    }
  };

  const handleToggleStatus = async (jobId: number) => {
    try {
      await jobService.toggleJobStatus(jobId);
      // Reload jobs to get updated status
      loadJobs();
      toast({
        title: "Status Updated",
        description: "Job status has been updated successfully."
      });
    } catch (error) {
      console.error('Error toggling job status:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update job status. Please try again."
      });
    }
  };

  const getStatusColor = (isActive: boolean) => {
    return isActive 
      ? "bg-success text-success-foreground" 
      : "bg-destructive text-destructive-foreground";
  };

  const getStatusText = (isActive: boolean) => {
    return isActive ? "Active" : "Inactive";
  };

  const isExpired = (toDate: string) => {
    return new Date(toDate) < new Date();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">Job Management</h2>
          <p className="text-muted-foreground mt-1">
            Manage all job postings and their performance
          </p>
        </div>
        <Button asChild className="gradient-primary shadow-primary hover:opacity-90">
          <Link to="/jobs/new">
            <Plus className="w-4 h-4 mr-2" />
            Create Job
          </Link>
        </Button>
      </div>

      {/* Filters */}
      <Card className="dashboard-card">
        <CardHeader>
          <CardTitle className="text-lg">Filters & Search</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search jobs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>

            {/* Category Filter */}
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories && categories.length > 0 ? (
                  categories.map((category) => (
                    <SelectItem key={category.id} value={category.name}>
                      {category.icon && <span className="mr-2">{category.icon}</span>}
                      {category.name}
                    </SelectItem>
                  ))
                ) : (
                  <SelectItem value="no-categories" disabled>No categories available</SelectItem>
                )}
              </SelectContent>
            </Select>

            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="expired">Expired</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
              </SelectContent>
            </Select>

            {/* Clear Filters */}
            <Button 
              variant="outline" 
              onClick={() => {
                setSearchTerm("");
                setCategoryFilter("");
                setStatusFilter("");
              }}
              className="w-full md:w-auto"
            >
              <Filter className="w-4 h-4 mr-2" />
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="dashboard-card">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-primary">{jobs.length}</div>
            <div className="text-sm text-muted-foreground">Total Jobs</div>
          </CardContent>
        </Card>
        <Card className="dashboard-card">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-success">
              {jobs.filter(job => job.is_active).length}
            </div>
            <div className="text-sm text-muted-foreground">Active Jobs</div>
          </CardContent>
        </Card>
        <Card className="dashboard-card">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-destructive">
              {jobs.filter(job => isExpired(job.to_date)).length}
            </div>
            <div className="text-sm text-muted-foreground">Expired Jobs</div>
          </CardContent>
        </Card>
        <Card className="dashboard-card">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-warning">
              {jobs.filter(job => job.is_featured).length}
            </div>
            <div className="text-sm text-muted-foreground">Featured Jobs</div>
          </CardContent>
        </Card>
      </div>

      {/* Jobs Table/Grid */}
      <Card className="dashboard-card">
        <CardHeader>
          <CardTitle>Job Listings</CardTitle>
          <CardDescription>
            {filteredJobs.length} of {jobs.length} jobs
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-12">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
              <p className="text-muted-foreground">Loading jobs...</p>
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-muted-foreground mb-4">
                {searchTerm || categoryFilter || statusFilter ? "No jobs found matching your filters" : "No jobs created yet"}
              </div>
              <Button asChild>
                <Link to="/jobs/new">
                  <Plus className="w-4 h-4 mr-2" />
                  Create First Job
                </Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredJobs.map((job) => (
                <div
                  key={job.id}
                  className="border rounded-lg p-4 hover:bg-card-hover transition-colors"
                >
                  <div className="flex items-start gap-4">
                    {/* Job Image */}
                    <div className="shrink-0">
                      <img
                        src={job.image_url || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face"}
                        alt={job.title}
                        className="w-16 h-16 rounded-lg object-cover border"
                      />
                    </div>

                    {/* Job Details */}
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-semibold text-lg text-foreground">
                            {job.title}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {job.subtitle}
                          </p>
                        </div>
                        
                        {/* Actions */}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <Link to={`/jobs/edit/${job.id}`}>
                                <Edit className="w-4 h-4 mr-2" />
                                Edit
                              </Link>
                            </DropdownMenuItem>
                            {job.applicationLink && (
                              <DropdownMenuItem asChild>
                                <a
                                  href={job.applicationLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  <ExternalLink className="w-4 h-4 mr-2" />
                                  View Application
                                </a>
                              </DropdownMenuItem>
                            )}
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <DropdownMenuItem
                                  onSelect={(e) => e.preventDefault()}
                                  className="text-destructive focus:text-destructive"
                                >
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  Delete
                                </DropdownMenuItem>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete Job</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to delete "{job.title}"? This action cannot be undone.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDelete(job.id)}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                  >
                                    Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      {/* Job Meta */}
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {new Date(job.from_date).toLocaleDateString()} - {new Date(job.to_date).toLocaleDateString()}
                        </div>
                        <Badge className={getStatusColor(isExpired(job.to_date) ? false : job.is_active)}>
                          {isExpired(job.to_date) ? "Expired" : getStatusText(job.is_active)}
                        </Badge>
                        <Badge variant="outline" className="bg-primary-light text-primary">
                          {job.category}
                        </Badge>
                        {job.is_featured && (
                          <Badge variant="outline" className="bg-yellow-100 text-yellow-800">
                            Featured
                          </Badge>
                        )}
                      </div>

                      {/* Description */}
                      {job.description && (
                        <div className="text-sm text-muted-foreground line-clamp-2">
                          {job.description}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default JobList;