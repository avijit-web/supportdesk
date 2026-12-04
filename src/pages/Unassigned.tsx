import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "@/contexts/OrganizationContext";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface Ticket {
  id: string;
  subject: string;
  status: string;
  priority: string;
  created_at: string;
}

type OrganizationRole = "owner" | "admin" | "agent" | "customer";

export default function Unassigned() {
  const { user } = useAuth();
  const { activeOrganizationId, loading: organizationsLoading } =
    useOrganization();

  const navigate = useNavigate();

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [role, setRole] = useState<OrganizationRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadTickets() {
      if (organizationsLoading) return;

      if (!user || !activeOrganizationId) {
        setTickets([]);
        setRole(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const { data: membership, error: membershipError } = await supabase
          .from("organization_members")
          .select("role")
          .eq("organization_id", activeOrganizationId)
          .eq("user_id", user.id)
          .maybeSingle();

        if (membershipError) throw membershipError;

        const userRole = membership?.role as OrganizationRole | undefined;

        if (!userRole || !["owner", "admin"].includes(userRole)) {
          if (!cancelled) {
            setRole(userRole ?? null);
            setTickets([]);
          }
          return;
        }

        const { data, error: ticketsError } = await supabase
          .from("tickets")
          .select("id, subject, status, priority, created_at")
          .eq("organization_id", activeOrganizationId)
          .is("assigned_agent_id", null)
          .order("created_at", { ascending: false });

        if (ticketsError) throw ticketsError;

        if (!cancelled) {
          setRole(userRole);
          setTickets(data ?? []);
        }
      } catch (err) {
        console.error("Unassigned tickets loading error:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load unassigned tickets.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadTickets();

    return () => {
      cancelled = true;
    };
  }, [user, activeOrganizationId, organizationsLoading]);

  if (loading || organizationsLoading) {
    return <div className="p-6">Loading unassigned tickets...</div>;
  }

  if (error) {
    return (
      <div className="p-6 text-sm text-destructive">
        Failed to load tickets: {error}
      </div>
    );
  }

  if (!user) return null;

  if (!activeOrganizationId) {
    return <div className="p-6">Please select an organization.</div>;
  }

  if (role !== "owner" && role !== "admin") {
    return (
      <div className="p-6">
        <h1 className="text-xl font-semibold">Access restricted</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Only organization owners and admins can view unassigned tickets.
        </p>
        <Button className="mt-4" onClick={() => navigate("/tickets")}>
          Back to Tickets
        </Button>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Unassigned Tickets</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Tickets that haven't been assigned to a support agent.
        </p>
      </div>

      <div className="rounded-xl border bg-card p-5">
        <p className="text-sm text-muted-foreground">
          Total unassigned tickets
        </p>
        <p className="mt-2 text-3xl font-semibold">{tickets.length}</p>
      </div>

      <div className="rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ticket</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Created</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {tickets.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="h-24 text-center text-muted-foreground"
                >
                  No unassigned tickets found.
                </TableCell>
              </TableRow>
            ) : (
              tickets.map((ticket) => (
                <TableRow
                  key={ticket.id}
                  className="cursor-pointer"
                  onClick={() => navigate(`/tickets/${ticket.id}`)}
                >
                  <TableCell className="font-medium">
                    {ticket.subject}
                  </TableCell>
                  <TableCell>{ticket.status.replaceAll("_", " ")}</TableCell>
                  <TableCell className="capitalize">
                    {ticket.priority}
                  </TableCell>
                  <TableCell>
                    {new Date(ticket.created_at).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
