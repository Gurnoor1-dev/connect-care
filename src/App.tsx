import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { LoadingScreen } from "@/components/LoadingScreen";
import Index from "@/pages/Index";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
const HowItWorks = lazy(() => import("@/pages/HowItWorks"));
const Specialists = lazy(() => import("@/pages/Specialists"));
const BookAppointment = lazy(() => import("@/pages/BookAppointment"));
const About = lazy(() => import("@/pages/About"));
const Contact = lazy(() => import("@/pages/Contact"));
const TrustCenter = lazy(() => import("@/pages/TrustCenter"));
const Privacy = lazy(() => import("@/pages/Policies").then((module) => ({ default: module.Privacy })));
const Terms = lazy(() => import("@/pages/Policies").then((module) => ({ default: module.Terms })));
const Cancellation = lazy(() => import("@/pages/Policies").then((module) => ({ default: module.Cancellation })));
const NotFound = lazy(() => import("@/pages/NotFound"));
const Login = lazy(() => import("@/pages/auth/Login"));
const Signup = lazy(() => import("@/pages/auth/Signup"));
const VerifyOtp = lazy(() => import("@/pages/auth/VerifyOtp"));
const ForgotPassword = lazy(() => import("@/pages/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("@/pages/auth/ResetPassword"));
const AuthCallback = lazy(() => import("@/pages/auth/AuthCallback"));
const AcceptInvite = lazy(() => import("@/pages/auth/AcceptInvite"));
const CustomerOverview = lazy(() => import("@/pages/dashboard/customer/Overview"));
const CustomerAppointments = lazy(() => import("@/pages/dashboard/customer/Appointments"));
const CustomerVideoCall = lazy(() => import("@/pages/dashboard/customer/VideoCall"));
const SpecialistOverview = lazy(() => import("@/pages/dashboard/specialist/Overview"));
const SpecialistAvailability = lazy(() => import("@/pages/dashboard/specialist/Availability"));
const SpecialistTiers = lazy(() => import("@/pages/dashboard/specialist/Tiers"));
const SpecialistProfile = lazy(() => import("@/pages/dashboard/specialist/Profile"));
const SpecialistVideoCall = lazy(() => import("@/pages/dashboard/specialist/VideoCall"));
const SpecialistPatients = lazy(() => import("@/pages/dashboard/specialist/Patients"));
const AdminOverview = lazy(() => import("@/pages/dashboard/admin/Overview"));
const AdminInvitations = lazy(() => import("@/pages/dashboard/admin/Invitations"));
const AdminUsers = lazy(() => import("@/pages/dashboard/admin/Users"));
const AdminTiers = lazy(() => import("@/pages/dashboard/admin/Tiers"));
const AdminPayments = lazy(() => import("@/pages/dashboard/admin/Payments"));
const DashboardRedirect = lazy(() => import("@/pages/dashboard/DashboardRedirect"));
const PaymentSuccess = lazy(() => import("@/pages/payment/Success"));
const PaymentFailure = lazy(() => import("@/pages/payment/Failure"));

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    let previousY = window.scrollY;
    let ticking = false;
    const updateScrollDirection = () => {
      const currentY = window.scrollY;
      const movingUp = currentY < previousY - 2;
      document.documentElement.classList.toggle("scrolling-up", movingUp && currentY > 24);
      previousY = currentY;
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateScrollDirection);
        ticking = true;
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.documentElement.classList.remove("scrolling-up");
    };
  }, []);
  useEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: "auto" }); }, [pathname]);
  return null;
};

const App = () => {
  const [introPhase, setIntroPhase] = useState<"loading" | "seal" | "exit" | "done">("loading");
  const beginExit = useCallback(() => setIntroPhase("seal"), []);
  useEffect(() => {
    if (introPhase !== "seal" && introPhase !== "exit") return;
    const timer = window.setTimeout(
      () => setIntroPhase(introPhase === "seal" ? "exit" : "done"),
      introPhase === "seal" ? 420 : 720,
    );
    return () => window.clearTimeout(timer);
  }, [introPhase]);

  useEffect(() => {
    const hero = new Image();
    hero.fetchPriority = "high";
    hero.src = "https://images.unsplash.com/photo-1550831107-1553da8c8464?q=80&w=1287&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D";
  }, []);

  const loading = introPhase !== "done";
  return (
    <ThemeProvider>
      <AuthProvider>
        <TooltipProvider>
          <Toaster richColors position="top-right" />
          {loading && <LoadingScreen onSeal={beginExit} phase={introPhase} />}
          <div className="site-loader-world" data-intro={introPhase}>
            <BrowserRouter>
              <ScrollToTop />
              <Suspense fallback={null}>
                <Routes>
                  <Route element={<PublicLayout />}>
                    <Route path="/" element={<Index />} />
                    <Route path="/how-it-works" element={<HowItWorks />} />
                    <Route path="/specialists" element={<Specialists />} />
                    <Route path="/book" element={<BookAppointment />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/trust" element={<TrustCenter />} />
                    <Route path="/privacy" element={<Privacy />} />
                    <Route path="/terms" element={<Terms />} />
                    <Route path="/cancellation" element={<Cancellation />} />
                  </Route>
                  <Route path="/login" element={<Login />} />
                  <Route path="/signup" element={<Signup />} />
                  <Route path="/verify-otp" element={<VerifyOtp />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/auth/callback" element={<AuthCallback />} />
                  <Route path="/invite/:token" element={<AcceptInvite />} />
                  <Route path="/payment/success" element={<PaymentSuccess />} />
                  <Route path="/payment/failure" element={<PaymentFailure />} />
                  <Route path="/dashboard" element={<ProtectedRoute />}><Route element={<DashboardLayout />}><Route index element={<DashboardRedirect />} />
                    <Route path="customer" element={<ProtectedRoute requireRole="customer" />}><Route index element={<CustomerOverview />} /><Route path="appointments" element={<CustomerAppointments />} /><Route path="book" element={<Navigate to="/book" replace />} /><Route path="call/:appointmentId" element={<CustomerVideoCall />} /></Route>
                    <Route path="specialist" element={<ProtectedRoute requireRole="specialist" />}><Route index element={<SpecialistOverview />} /><Route path="availability" element={<SpecialistAvailability />} /><Route path="tiers" element={<SpecialistTiers />} /><Route path="profile" element={<SpecialistProfile />} /><Route path="patients" element={<SpecialistPatients />} /><Route path="call/:appointmentId" element={<SpecialistVideoCall />} /></Route>
                    <Route path="admin" element={<ProtectedRoute requireRole="admin" />}><Route index element={<AdminOverview />} /><Route path="invitations" element={<AdminInvitations />} /><Route path="users" element={<AdminUsers />} /><Route path="tiers" element={<AdminTiers />} /><Route path="payments" element={<AdminPayments />} /></Route>
                  </Route></Route>
                  <Route path="/404" element={<NotFound />} />
                  <Route path="*" element={<Navigate to="/404" replace />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </div>
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};
export default App;
