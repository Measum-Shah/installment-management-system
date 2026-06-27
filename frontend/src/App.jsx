import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import ProtectedRoute from "./components/layout/ProtectedRoute.jsx";
import Sidebar from "./components/layout/Sidebar.jsx";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Customers from "./pages/Customers.jsx";
import Guarantors from "./pages/Guarantors.jsx";
import Plans from "./pages/Plans.jsx";
import Accounts from "./pages/Accounts.jsx";
import Payments from "./pages/Payments.jsx";
import Receipts from "./pages/Receipts.jsx";
import Search from "./pages/Search.jsx";
import Defaulters from "./pages/Defaulters.jsx";
import Reports from "./pages/Reports.jsx";
import Employees from "./pages/Employees.jsx";
import AuditLog from "./pages/AuditLog.jsx";
import Backup from "./pages/Backup.jsx";
import Notifications from "./pages/Notifications.jsx";
import Settings from "./pages/Settings.jsx";

function AppLayout() {
  return (
    <div className="flex min-h-screen bg-slate-100">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/plans" element={<Plans />} />
          <Route path="/accounts" element={<Accounts />} />
          <Route path="/payments" element={<Payments />} />
          <Route path="/receipts" element={<Receipts />} />
          <Route path="/search" element={<Search />} />
          <Route path="/notifications" element={<Notifications />} />

          <Route element={<ProtectedRoute requiredRole="admin" />}>
            <Route path="/guarantors" element={<Guarantors />} />
            <Route path="/defaulters" element={<Defaulters />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/employees" element={<Employees />} />
            <Route path="/audit-log" element={<AuditLog />} />
            <Route path="/backup" element={<Backup />} />
            <Route path="/settings" element={<Settings />} />
          </Route>

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/*" element={<AppLayout />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
