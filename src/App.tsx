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
import Unassigned from "./pages/Unassigned";
import Resolved from "./pages/Resolved";
import TestAddMember from "./pages/TestAddMember";
import Members from "./pages/Members";
import Roles from "./pages/Roles";
import Onboarding from "./pages/Onboarding";
import TestOrganizationSettings from "./pages/TestOrganizationSettings";
import OrganizationSettings from "./pages/OrganizationSettings";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/verify-otp" element={<VerifyOTP />} />
        </Route>
        <Route element={<ProtectedRoute requireOrganization={false} />}>
          <Route path="/onboarding" element={<Onboarding />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/tickets" element={<Tickets />} />
            <Route path="/tickets/new" element={<CreateTicket />} />
            <Route path="/tickets/my" element={<MyTickets />} />
            <Route path="/test-organization" element={<TestOrganization />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/tickets/unassigned" element={<Unassigned />} />
            <Route path="/tickets/resolved" element={<Resolved />} />
            {/* <Route path="/test-add-member" element={<TestAddMember />} /> */}
            <Route path="/team/members" element={<Members />} />
            <Route path="/team/roles" element={<Roles />} />
            <Route
              path="/settings/general"
              element={<OrganizationSettings />}
            />
            {/* <Route
              path="/test-organization-settings"
              element={<TestOrganizationSettings />}
            /> */}
            <Route path="/tickets/:ticketId" element={<TicketDetails />} />
          </Route>
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
