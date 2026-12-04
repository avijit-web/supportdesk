import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import ProtectedRoute from "@/components/routes/ProtectedRoute";
import PublicRoute from "@/components/routes/PublicRoute";
import DashboardLayout from "@/layouts/DashboardLayout";

import Login from "@/pages/Login";
import VerifyOTP from "@/pages/VerifyOTP";
import Dashboard from "@/pages/Dashboard";
import Tickets from "@/pages/Tickets";
import TicketDetails from "@/pages/TicketDetails";
import Profile from "./pages/Profile";
import CreateTicket from "./pages/CreateTicket";
import MyTickets from "./pages/MyTickets";
import TestOrganization from "./pages/TestOrganization";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/verify-otp" element={<VerifyOTP />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/tickets" element={<Tickets />} />
            <Route path="/tickets/new" element={<CreateTicket />} />
            <Route path="/tickets/my" element={<MyTickets />} />
            <Route path="/test-organization" element={<TestOrganization />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/tickets/:ticketId" element={<TicketDetails />} />
          </Route>
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
