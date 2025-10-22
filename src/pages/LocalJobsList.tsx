import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Edit, Trash2, MapPin, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { localJobService, LocalJob } from "@/services/localJobService";

const LocalJobsList = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [localJobs, setLocalJobs] = useState<LocalJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  });

  useEffect(() => {
    loadLocalJobs();
  }, [pagination.page]);

  const loadLocalJobs = async () => {
    setLoading(true);
    try {
      const response = await localJobService.getLocalJobs(pagination.page, pagination.limit);
      setLocalJobs(response.data.jobs);
      setPagination(response.data.pagination);
    } catch (error) {
      console.error('Error loading local jobs:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load local jobs. Please try again."
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number, title: string) => {
    try {
      await localJobService.deleteLocalJob(id);
      setLocalJobs(prev => prev.filter(job => job.id !== id));
      toast({
        title: "Job Deleted",
        description: `"${title}" has been removed from local jobs.`
      });
    } catch (error) {
      console.error('Error deleting local job:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete local job. Please try again."
      });
    }
  };

  const handleToggleStatus = async (id: number) => {
    try {
      await localJobService.toggleLocalJobStatus(id);
      loadLocalJobs(); // Reload to get updated data
      toast({
        title: "Status Updated",
        description: "Local job status has been updated."
      });
    } catch (error) {
      console.error('Error toggling local job status:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update local job status. Please try again."
      });
    }
  };

  const filteredJobs = localJobs.filter(job =>
    job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    job.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
    job.company.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusColor = (isActive: boolean) => {
    return isActive ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800";
  };

  const getStatusText = (isActive: boolean) => {
    return isActive ? "Active" : "Inactive";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Local Jobs</h1>
          <p className="text-muted-foreground">Manage local job postings in your area</p>
        </div>
        <Button 
          onClick={() => navigate("/local-jobs/new")}
          className="gradient-primary shadow-primary"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Local Job
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="dashboard-card">
          <CardHeader className="pb-3">
            <CardDescription>Total Local Jobs</CardDescription>
            <CardTitle className="text-3xl">{pagination.total}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="dashboard-card">
          <CardHeader className="pb-3">
            <CardDescription>Active Jobs</CardDescription>
            <CardTitle className="text-3xl">
              {localJobs.filter(job => job.is_active).length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="dashboard-card">
          <CardHeader className="pb-3">
            <CardDescription>Featured Jobs</CardDescription>
            <CardTitle className="text-3xl">
              {localJobs.filter(job => job.is_featured).length}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Search and Filter */}
      <Card className="dashboard-card">
        <CardHeader>
          <CardTitle>Search Local Jobs</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by title or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Jobs Table */}
      <Card className="dashboard-card">
        <CardHeader>
          <CardTitle>All Local Jobs</CardTitle>
          <CardDescription>
            {filteredJobs.length} job{filteredJobs.length !== 1 ? 's' : ''} found
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center h-40">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Image</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Posted</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredJobs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                      No local jobs found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredJobs.map((job) => (
                    <TableRow key={job.id}>
                      <TableCell>
                        {job.image_url ? (
                          <img 
                            src={job.image_url} 
                            alt={job.title}
                            className="w-12 h-12 object-cover rounded-md"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-muted rounded-md flex items-center justify-center">
                            <span className="text-xs text-muted-foreground">No Image</span>
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-medium">{job.title}</TableCell>
                      <TableCell>{job.company}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-muted-foreground" />
                          {job.location}
                        </div>
                      </TableCell>
                      <TableCell>{job.category_name || 'N/A'}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(job.is_active)}>
                          {getStatusText(job.is_active)}
                        </Badge>
                        {job.is_featured && (
                          <Badge variant="outline" className="ml-2">
                            Featured
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{new Date(job.created_at).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleStatus(job.id)}
                            className="text-blue-600 hover:text-blue-700"
                          >
                            {job.is_active ? 'Deactivate' : 'Activate'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate(`/local-jobs/edit/${job.id}`)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(job.id, job.title)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default LocalJobsList;
