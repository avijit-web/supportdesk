import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Loader2,
  Save,
  UserRound,
} from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type TicketStatus =
  | "open"
  | "in_progress"
  | "waiting_for_customer"
  | "resolved"
  | "closed";

type TicketPriority = "low" | "normal" | "high" | "urgent";

type OrganizationRole = "owner" | "admin" | "agent" | "customer";

interface Ticket {
  id: string;
  organization_id: string;
  customer_id: string;
  assigned_agent_id: string | null;
  subject: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  created_at: string;
  updated_at: string;
}

interface Profile {
  id: string;
  full_name: string | null;
}

interface Agent {
  id: string;
  full_name: string | null;
  role: "owner" | "admin" | "agent";
}

const statusLabels: Record<TicketStatus, string> = {
  open: "Open",
  in_progress: "In Progress",
  waiting_for_customer: "Waiting for Customer",
  resolved: "Resolved",
  closed: "Closed",
};

const priorityLabels: Record<TicketPriority, string> = {
  low: "Low",
  normal: "Normal",
  high: "High",
  urgent: "Urgent",
};

const statusStyles: Record<TicketStatus, string> = {
  open: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  in_progress:
    "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  waiting_for_customer:
    "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
  resolved: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
  closed: "bg-muted text-muted-foreground",
};

const priorityStyles: Record<TicketPriority, string> = {
  low: "bg-muted text-muted-foreground",
  normal: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  high: "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
  urgent: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
};

function formatDate(date: string) {
  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function TicketDetails() {
  const { ticketId } = useParams<{ ticketId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [ticket, setTicket] = useState<Ticket | null>(null);

  const [customer, setCustomer] = useState<Profile | null>(null);
  const [assignee, setAssignee] = useState<Profile | null>(null);
  const [agents, setAgents] = useState<Agent[]>([]);

  const [userRole, setUserRole] = useState<OrganizationRole | null>(null);

  const [status, setStatus] = useState<TicketStatus>("open");
  const [priority, setPriority] = useState<TicketPriority>("normal");
  const [assignedAgentId, setAssignedAgentId] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Role-based permissions
  const canManageTicket =
    userRole === "owner" || userRole === "admin" || userRole === "agent";

  const canAssignAgent = userRole === "owner" || userRole === "admin";

  // Fetch ticket and related information
  const fetchTicket = useCallback(async () => {
    if (!ticketId || !user) {
      setError("Ticket ID or authenticated user is missing.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSuccess("");

      // 1. Fetch ticket (RLS determines whether the user can view it)
      const { data: ticketData, error: ticketError } = await supabase
        .from("tickets")
        .select(
          "id, organization_id, customer_id, assigned_agent_id, subject, description, status, priority, created_at, updated_at",
        )
        .eq("id", ticketId)
        .maybeSingle();

      if (ticketError) throw ticketError;

      if (!ticketData) {
        setTicket(null);
        setUserRole(null);
        setError("Ticket not found or you don't have permission to view it.");
        return;
      }

      const currentTicket = ticketData as Ticket;

      setTicket(currentTicket);

      setStatus(currentTicket.status);
      setPriority(currentTicket.priority);
      setAssignedAgentId(currentTicket.assigned_agent_id ?? "");

      // 2. Fetch current user's role in this organization
      const { data: membership, error: membershipError } = await supabase
        .from("organization_members")
        .select("role")
        .eq("organization_id", currentTicket.organization_id)
        .eq("user_id", user.id)
        .maybeSingle();

      if (membershipError) throw membershipError;

      if (!membership) {
        throw new Error("You are not a member of this organization.");
      }

      const role = membership.role as OrganizationRole;

      setUserRole(role);

      // 3. Fetch eligible organization members for displaying names
      const { data: members, error: membersError } = await supabase
        .from("organization_members")
        .select("user_id, role")
        .eq("organization_id", currentTicket.organization_id)
        .in("role", ["owner", "admin", "agent"]);

      if (membersError) throw membersError;

      const memberIds = [
        ...new Set((members ?? []).map((member) => member.user_id)),
      ];

      // 4. Fetch customer and staff profiles
      const profileIds = [
        ...new Set([currentTicket.customer_id, ...memberIds].filter(Boolean)),
      ];

      let profileMap = new Map<string, Profile>();

      if (profileIds.length > 0) {
        const { data: profiles, error: profileError } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", profileIds);

        if (profileError) throw profileError;

        profileMap = new Map(
          (profiles ?? []).map((profile) => [profile.id, profile]),
        );
      }

      setCustomer(profileMap.get(currentTicket.customer_id) ?? null);

      setAgents(
        (members ?? []).map((member) => ({
          id: member.user_id,
          full_name: profileMap.get(member.user_id)?.full_name ?? null,
          role: member.role as Agent["role"],
        })),
      );

      setAssignee(
        currentTicket.assigned_agent_id
          ? (profileMap.get(currentTicket.assigned_agent_id) ?? null)
          : null,
      );
    } catch (err) {
      console.error("Failed to fetch ticket:", err);

      setError(err instanceof Error ? err.message : "Failed to load ticket.");
    } finally {
      setLoading(false);
    }
  }, [ticketId, user]);

  useEffect(() => {
    fetchTicket();
  }, [fetchTicket]);

  // Check whether anything has changed
  const hasChanges =
    ticket !== null &&
    canManageTicket &&
    (status !== ticket.status ||
      priority !== ticket.priority ||
      (canAssignAgent && assignedAgentId !== (ticket.assigned_agent_id ?? "")));

  // Save changes
  async function handleSaveChanges() {
    if (!ticket || !hasChanges || !canManageTicket) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const updatedAt = new Date().toISOString();

      // Agents can update status and priority only.
      // Owners and admins can also change assignment.
      const updates: {
        status: TicketStatus;
        priority: TicketPriority;
        updated_at: string;
        assigned_agent_id?: string | null;
      } = {
        status,
        priority,
        updated_at: updatedAt,
      };

      if (canAssignAgent) {
        updates.assigned_agent_id = assignedAgentId || null;
      }

      const { error: updateError } = await supabase
        .from("tickets")
        .update(updates)
        .eq("id", ticket.id);

      if (updateError) throw updateError;

      const newAssignedAgentId = canAssignAgent
        ? assignedAgentId || null
        : ticket.assigned_agent_id;

      const selectedAgent = agents.find(
        (agent) => agent.id === newAssignedAgentId,
      );

      // Update local state after successful database update
      setTicket((previous) =>
        previous
          ? {
              ...previous,
              status,
              priority,
              assigned_agent_id: newAssignedAgentId,
              updated_at: updatedAt,
            }
          : previous,
      );

      setAssignee(
        selectedAgent
          ? {
              id: selectedAgent.id,
              full_name: selectedAgent.full_name,
            }
          : null,
      );

      if (canAssignAgent) {
        setAssignedAgentId(newAssignedAgentId ?? "");
      }

      setSuccess("Ticket changes saved successfully.");
    } catch (err) {
      console.error("Failed to update ticket:", err);

      setError(err instanceof Error ? err.message : "Failed to update ticket.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading ticket...
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate("/tickets")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Tickets
        </Button>

        <p className="text-sm text-destructive">
          {error || "Ticket not found."}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div>
        <Button
          variant="ghost"
          size="sm"
          className="-ml-3 mb-3"
          onClick={() => navigate("/tickets")}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Tickets
        </Button>

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <p className="mb-1 text-sm text-muted-foreground">
              Ticket #{ticket.id.slice(0, 8)}
            </p>

            <h1 className="break-words text-2xl font-semibold tracking-tight">
              {ticket.subject}
            </h1>

            <p className="mt-1 text-sm text-muted-foreground">
              Created {formatDate(ticket.created_at)}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span
              className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyles[ticket.status]}`}
            >
              {statusLabels[ticket.status]}
            </span>

            <span
              className={`rounded-full px-3 py-1 text-xs font-medium ${priorityStyles[ticket.priority]}`}
            >
              {priorityLabels[ticket.priority]}
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        {/* Main content */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Ticket Description</CardTitle>
              <CardDescription>
                Details provided when this ticket was created.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <p className="whitespace-pre-wrap text-sm leading-7">
                {ticket.description}
              </p>
            </CardContent>
          </Card>

          {/* Conversation placeholder */}
          <Card>
            <CardHeader>
              <CardTitle>Conversation</CardTitle>
              <CardDescription>
                Customer replies and internal notes will appear here.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <div className="rounded-md border border-dashed p-8 text-center">
                <p className="text-sm text-muted-foreground">
                  No conversation messages yet.
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  We'll implement replies and internal notes next.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Manage Ticket */}
          {canManageTicket && (
            <Card>
              <CardHeader>
                <CardTitle>Manage Ticket</CardTitle>
                <CardDescription>
                  Update ticket status and priority.
                  {canAssignAgent && " You can also assign an agent."}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-5">
                {/* Status */}
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>

                  <select
                    id="status"
                    value={status}
                    onChange={(event) =>
                      setStatus(event.target.value as TicketStatus)
                    }
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="waiting_for_customer">
                      Waiting for Customer
                    </option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>

                {/* Priority */}
                <div className="space-y-2">
                  <Label htmlFor="priority">Priority</Label>

                  <select
                    id="priority"
                    value={priority}
                    onChange={(event) =>
                      setPriority(event.target.value as TicketPriority)
                    }
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>

                {/* Agent assignment: owner/admin only */}
                {canAssignAgent && (
                  <div className="space-y-2">
                    <Label htmlFor="assignee">Assigned Agent</Label>

                    <select
                      id="assignee"
                      value={assignedAgentId}
                      onChange={(event) =>
                        setAssignedAgentId(event.target.value)
                      }
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      <option value="">Unassigned</option>

                      {agents.map((agent) => (
                        <option key={agent.id} value={agent.id}>
                          {agent.full_name || "Unnamed user"} ({agent.role})
                        </option>
                      ))}
                    </select>

                    <p className="text-xs text-muted-foreground">
                      Select a team member responsible for this ticket.
                    </p>
                  </div>
                )}

                {/* Save */}
                <Button
                  className="w-full"
                  onClick={handleSaveChanges}
                  disabled={!hasChanges || saving}
                >
                  {saving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save Changes
                    </>
                  )}
                </Button>

                {success && <p className="text-sm text-green-600">{success}</p>}

                {error && <p className="text-sm text-destructive">{error}</p>}
              </CardContent>
            </Card>
          )}

          {/* People */}
          <Card>
            <CardHeader>
              <CardTitle>People</CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <UserRound className="mt-0.5 h-4 w-4 text-muted-foreground" />

                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Customer</p>

                  <p className="truncate text-sm font-medium">
                    {customer?.full_name || "Unknown customer"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <UserRound className="mt-0.5 h-4 w-4 text-muted-foreground" />

                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">
                    Assigned Agent
                  </p>

                  <p className="truncate text-sm font-medium">
                    {assignee?.full_name || "Unassigned"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Dates */}
          <Card>
            <CardHeader>
              <CardTitle>Dates</CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <CalendarDays className="mt-0.5 h-4 w-4 text-muted-foreground" />

                <div>
                  <p className="text-xs text-muted-foreground">Created</p>
                  <p className="text-sm font-medium">
                    {formatDate(ticket.created_at)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CalendarDays className="mt-0.5 h-4 w-4 text-muted-foreground" />

                <div>
                  <p className="text-xs text-muted-foreground">Last Updated</p>

                  <p className="text-sm font-medium">
                    {formatDate(ticket.updated_at)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
