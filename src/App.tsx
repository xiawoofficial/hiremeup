import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AdminRoute } from "@/components/AdminRoute";
import { BottomNavigation } from "@/components/BottomNavigation";
import { IncomingRequestPopup } from "@/components/IncomingRequestPopup";
import { PendingRequestPopup } from "@/components/PendingRequestPopup";
import { ClientOffersPopup } from "@/components/ClientOffersPopup";
import HomePage from "./pages/HomePage";
import ServicesPage from "./pages/ServicesPage";
import ActivityPage from "./pages/ActivityPage";
import ProfilePage from "./pages/ProfilePage";
import JobHistoryPage from "./pages/JobHistoryPage";
import EarningsPage from "./pages/EarningsPage";

// Admin Pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminProviders from "./pages/admin/AdminProviders";
import AdminBookings from "./pages/admin/AdminBookings";
import AdminCategories from "./pages/admin/AdminCategories";
import AdminEarnings from "./pages/admin/AdminEarnings";
import AdminReviews from "./pages/admin/AdminReviews";
import AdminNotifications from "./pages/admin/AdminNotifications";
import AdminReports from "./pages/admin/AdminReports";
import AdminSettings from "./pages/admin/AdminSettings";

import AuthPage from "./pages/AuthPage";
import ProviderOnboardingPage from "./pages/ProviderOnboardingPage";
import BookingChatPage from "./pages/BookingChatPage";
import ActiveJobPage from "./pages/ActiveJobPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <IncomingRequestPopup />
          <PendingRequestPopup />
          <ClientOffersPopup />
          <Routes>
            <Route path="/auth" element={<AuthPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <div className="min-h-screen bg-background">
                    <HomePage />
                    <BottomNavigation />
                  </div>
                </ProtectedRoute>
              }
            />
            <Route
              path="/services"
              element={
                <ProtectedRoute>
                  <div className="min-h-screen bg-background">
                    <ServicesPage />
                    <BottomNavigation />
                  </div>
                </ProtectedRoute>
              }
            />
            <Route
              path="/activity"
              element={
                <ProtectedRoute>
                  <div className="min-h-screen bg-background">
                    <ActivityPage />
                    <BottomNavigation />
                  </div>
                </ProtectedRoute>
              }
            />
            <Route
              path="/job-history"
              element={
                <ProtectedRoute>
                  <div className="min-h-screen bg-background">
                    <JobHistoryPage />
                    <BottomNavigation />
                  </div>
                </ProtectedRoute>
              }
            />
            <Route
              path="/earnings"
              element={
                <ProtectedRoute>
                  <div className="min-h-screen bg-background">
                    <EarningsPage />
                    <BottomNavigation />
                  </div>
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <div className="min-h-screen bg-background">
                    <ProfilePage />
                    <BottomNavigation />
                  </div>
                </ProtectedRoute>
              }
            />
            
            {/* Provider Onboarding */}
            <Route path="/provider-onboarding" element={<ProviderOnboardingPage />} />
            
            {/* Booking Chat/Call Page */}
            <Route
              path="/booking/:bookingId"
              element={
                <ProtectedRoute>
                  <BookingChatPage />
                </ProtectedRoute>
              }
            />
            
            {/* Active Job Page - Live location + Chat */}
            <Route
              path="/active-job/:bookingId"
              element={
                <ProtectedRoute>
                  <ActiveJobPage />
                </ProtectedRoute>
              }
            />
            
            {/* Admin Routes */}
            <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
            <Route path="/admin/users" element={<AdminRoute><AdminUsers /></AdminRoute>} />
            <Route path="/admin/providers" element={<AdminRoute><AdminProviders /></AdminRoute>} />
            <Route path="/admin/bookings" element={<AdminRoute><AdminBookings /></AdminRoute>} />
            <Route path="/admin/categories" element={<AdminRoute><AdminCategories /></AdminRoute>} />
            <Route path="/admin/earnings" element={<AdminRoute><AdminEarnings /></AdminRoute>} />
            <Route path="/admin/reviews" element={<AdminRoute><AdminReviews /></AdminRoute>} />
            <Route path="/admin/notifications" element={<AdminRoute><AdminNotifications /></AdminRoute>} />
            <Route path="/admin/reports" element={<AdminRoute><AdminReports /></AdminRoute>} />
            <Route path="/admin/settings" element={<AdminRoute><AdminSettings /></AdminRoute>} />
            
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
