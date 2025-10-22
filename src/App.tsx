import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// Auth
import { AuthProvider } from "./contexts/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import ErrorBoundary from "./components/ErrorBoundary";

// Pages
import LoginPage from "./pages/LoginPage";
import DashboardLayout from "./components/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import JobForm from "./pages/JobForm";
import JobList from "./pages/JobList";
import LocalJobsList from "./pages/LocalJobsList";
import LocalJobForm from "./pages/LocalJobForm";
import BannersList from "./pages/BannersList";
import BannerForm from "./pages/BannerForm";
import PremiumPostersList from "./pages/PremiumPostersList";
import PremiumPosterForm from "./pages/PremiumPosterForm";
import CategoriesList from "./pages/CategoriesList";
import CategoryForm from "./pages/CategoryForm";
import CategoriesManagement from "./pages/CategoriesManagement";
import UsersList from "./pages/UsersList";
import Analytics from "./pages/Analytics";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route 
                  path="/" 
                  element={
                    <ProtectedRoute>
                      <DashboardLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Navigate to="/dashboard" replace />} />
                  <Route path="dashboard" element={<Dashboard />} />
                  <Route path="jobs/new" element={<JobForm />} />
                  <Route path="jobs/edit/:id" element={<JobForm />} />
                  <Route path="jobs" element={<JobList />} />
                  <Route path="local-jobs" element={<LocalJobsList />} />
                  <Route path="local-jobs/new" element={<LocalJobForm />} />
                  <Route path="local-jobs/edit/:id" element={<LocalJobForm />} />
                  <Route path="banners" element={<BannersList />} />
                  <Route path="banners/new" element={<BannerForm />} />
                  <Route path="banners/edit/:id" element={<BannerForm />} />
                  <Route path="premium-posters" element={<PremiumPostersList />} />
                  <Route path="premium-posters/new" element={<PremiumPosterForm />} />
                  <Route path="premium-posters/edit/:id" element={<PremiumPosterForm />} />
                  <Route path="categories" element={<CategoriesManagement />} />
                  <Route path="categories-old" element={<CategoriesList />} />
                  <Route path="categories/new" element={<CategoryForm />} />
                  <Route path="categories/edit/:id" element={<CategoryForm />} />
                  <Route path="users" element={<UsersList />} />
                  <Route path="analytics" element={<Analytics />} />
                </Route>
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </TooltipProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;