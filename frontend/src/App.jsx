
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";

import Dashboard from "./pages/Dashboard";
import AdvisorDashboard from "./pages/AdvisorDashboard";
import FindAdvisors from "./pages/FindAdvisors";
import MyAppointments from "./pages/MyAppointments";
import Recommendations from "./pages/Recommendations";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Chat from "./pages/Chat";
import VideoCalls from "./pages/VideoCalls";
import IncomingCall from "./components/IncomingCall";
import Profile from "./pages/Profile";
import Notifications from "./pages/Notifications";

import "./App.css";

function DashboardLayout({ children }) {
  return (
    <div className="app">
      <Sidebar />

      <main className="main-content">
        <Topbar />
        <IncomingCall />
        {children}
      </main>
    </div>
  );
}
// Redirect users to the dashboard matching their role
function RoleBasedRedirect() {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Navigate
      to={user.role === "advisor" ? "/advisor" : "/dashboard"}
      replace
    />
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Home */}
          <Route path="/" element={<RoleBasedRedirect />} />

          {/* Authentication */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Student Dashboard */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={["student"]}>
                <DashboardLayout>
                  <Dashboard />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          {/* Advisor Dashboard */}
          <Route
            path="/advisor"
            element={
              <ProtectedRoute allowedRoles={["advisor"]}>
                <DashboardLayout>
                  <AdvisorDashboard />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          {/* Find Advisors */}
          <Route
            path="/find-advisors"
            element={
              <ProtectedRoute allowedRoles={["student"]}>
                <DashboardLayout>
                  <FindAdvisors />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          {/* Student Appointments */}
          <Route
            path="/appointments"
            element={
              <ProtectedRoute allowedRoles={["student"]}>
                <DashboardLayout>
                  <MyAppointments />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          {/* Student Recommendations */}
<Route
  path="/recommendations"
  element={
    <ProtectedRoute allowedRoles={["student"]}>
      <DashboardLayout>
        <Recommendations />
      </DashboardLayout>
    </ProtectedRoute>
  }
/>


          {/* Shared Pages */}
          <Route
            path="/chat"
            element={
              <ProtectedRoute allowedRoles={["student", "advisor"]}>
                <DashboardLayout>
                  <Chat />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />


          

          <Route
            path="/video-calls"
            element={
              <ProtectedRoute allowedRoles={["student", "advisor"]}>
                <DashboardLayout>
                  <VideoCalls />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute allowedRoles={["student", "advisor"]}>
                <DashboardLayout>
                  <Profile />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/notifications"
            element={
              <ProtectedRoute allowedRoles={["student", "advisor"]}>
                <DashboardLayout>
                  <Notifications />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          {/* Unknown Routes */}
          <Route path="*" element={<RoleBasedRedirect />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
