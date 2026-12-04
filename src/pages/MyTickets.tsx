import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useOrganization } from "@/contexts/OrganizationContext";

type OrganizationRole = "owner" | "admin" | "agent" | "customer";

interface Ticket {
  id: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  customer_id: string;
  organization_id: string;
  created_at: string;
}

interface Customer {
  id: string;
  full_name: string | null;
}

export default function MyTickets() {
  const { user } = useAuth();

  const { activeOrganizationId, loading: organizationsLoading } =
    useOrganization();

  const navigate = useNavigate();

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [role, setRole] = useState<OrganizationRole | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchMyTickets = async () => {
      if (organizationsLoading) return;

      if (!user || !activeOrganizationId) {
        if (isMounted) {
          setRole(null);
          setTickets([]);
          setCustomers([]);
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setError("");

      try {
        // Get the user's role in the selected organization.
        const { data: membership, error: membershipError } = await supabase
          .from("organization_members")
          .select("role")
          .eq("organization_id", activeOrganizationId)
          .eq("user_id", user.id)
          .maybeSingle();

        if (membershipError) throw membershipError;

        if (!membership) {
          if (isMounted) {
            setRole(null);
            setTickets([]);
            setCustomers([]);
          }
          return;
        }

        const userRole = membership.role as OrganizationRole;

        if (isMounted) setRole(userRole);

        // Customers see tickets they created.
        // Staff see tickets assigned to them.
        let query = supabase
          .from("tickets")
          .select(
            "id, subject, description, status, priority, customer_id, organization_id, created_at",
          )
          .eq("organization_id", activeOrganizationId);

        if (userRole === "customer") {
          query = query.eq("customer_id", user.id);
        } else {
          query = query.eq("assigned_agent_id", user.id);
        }

        const { data: ticketData, error: ticketError } = await query.order(
          "created_at",
          { ascending: false },
        );

        if (ticketError) throw ticketError;

        const fetchedTickets = ticketData ?? [];

        // Load customer profiles for staff views.
        if (userRole !== "customer") {
          const customerIds = [
            ...new Set(fetchedTickets.map((ticket) => ticket.customer_id)),
          ];

          if (customerIds.length > 0) {
            const { data: customerData, error: customerError } = await supabase
              .from("profiles")
              .select("id, full_name")
              .in("id", customerIds);

            if (customerError) throw customerError;

            if (isMounted) setCustomers(customerData ?? []);
          } else {
            if (isMounted) setCustomers([]);
          }
        } else {
          if (isMounted) setCustomers([]);
        }

        if (isMounted) {
          setTickets(fetchedTickets);
        }
      } catch (err) {
        console.error("Error fetching my tickets:", err);

        if (isMounted) {
          setTickets([]);
          setCustomers([]);
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong while fetching tickets.",
          );
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchMyTickets();

    return () => {
      isMounted = false;
    };
  }, [user, activeOrganizationId, organizationsLoading]);

  const isCustomer = role === "customer";

  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      const searchTerm = search.toLowerCase();

      const matchesSearch =
        ticket.subject.toLowerCase().includes(searchTerm) ||
        ticket.description.toLowerCase().includes(searchTerm);

      const matchesStatus =
        statusFilter === "all" || ticket.status === statusFilter;

      const matchesPriority =
        priorityFilter === "all" || ticket.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [tickets, search, statusFilter, priorityFilter]);

  const getCustomerName = (customerId: string) => {
    return (
      customers.find((customer) => customer.id === customerId)?.full_name ??
      "Unknown customer"
    );
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-IN");
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case "open":
        return "bg-blue-100 text-blue-700";
      case "in_progress":
        return "bg-yellow-100 text-yellow-700";
      case "waiting_for_customer":
        return "bg-orange-100 text-orange-700";
      case "resolved":
        return "bg-green-100 text-green-700";
      case "closed":
        return "bg-gray-100 text-gray-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const getPriorityClass = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "bg-red-100 text-red-700";
      case "high":
        return "bg-orange-100 text-orange-700";
      case "normal":
        return "bg-blue-100 text-blue-700";
      case "low":
        return "bg-gray-100 text-gray-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const formatLabel = (value: string) => {
    return value
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  if (loading || organizationsLoading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <p className="text-muted-foreground">Loading your tickets...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-destructive">{error}</p>
        <Button onClick={() => window.location.reload()}>Try Again</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {isCustomer ? "My Requests" : "My Tickets"}
        </h1>

        <p className="text-sm text-muted-foreground">
          {isCustomer
            ? "Track the support requests you have submitted."
            : "Tickets currently assigned to you."}
        </p>
      </div>

      <div className="rounded-lg border p-4">
        <p className="text-sm text-muted-foreground">
          {isCustomer ? "Total submitted requests" : "Total assigned tickets"}
        </p>

        <p className="mt-1 text-2xl font-bold">{tickets.length}</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          placeholder="Search tickets..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="sm:max-w-sm"
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-md border bg-background px-3 text-sm"
        >
          <option value="all">All statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="waiting_for_customer">Waiting for Customer</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="h-10 rounded-md border bg-background px-3 text-sm"
        >
          <option value="all">All priorities</option>
          <option value="low">Low</option>
          <option value="normal">Normal</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>

        <Button
          variant="outline"
          onClick={() => {
            setSearch("");
            setStatusFilter("all");
            setPriorityFilter("all");
          }}
        >
          Clear Filters
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ticket</TableHead>

              {!isCustomer && <TableHead>Customer</TableHead>}

              <TableHead>Status</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Created</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {filteredTickets.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={isCustomer ? 4 : 5}
                  className="h-32 text-center text-muted-foreground"
                >
                  {tickets.length === 0
                    ? isCustomer
                      ? "You haven't submitted any requests yet."
                      : "No tickets are assigned to you yet."
                    : "No tickets match your filters."}
                </TableCell>
              </TableRow>
            ) : (
              filteredTickets.map((ticket) => (
                <TableRow
                  key={ticket.id}
                  className="cursor-pointer"
                  onClick={() => navigate(`/tickets/${ticket.id}`)}
                >
                  <TableCell>
                    <div className="font-medium">{ticket.subject}</div>

                    <div className="max-w-[300px] truncate text-xs text-muted-foreground">
                      {ticket.description}
                    </div>
                  </TableCell>

                  {!isCustomer && (
                    <TableCell>{getCustomerName(ticket.customer_id)}</TableCell>
                  )}

                  <TableCell>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${getStatusClass(
                        ticket.status,
                      )}`}
                    >
                      {formatLabel(ticket.status)}
                    </span>
                  </TableCell>

                  <TableCell>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${getPriorityClass(
                        ticket.priority,
                      )}`}
                    >
                      {formatLabel(ticket.priority)}
                    </span>
                  </TableCell>

                  <TableCell>{formatDate(ticket.created_at)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <p className="text-sm text-muted-foreground">
        Showing {filteredTickets.length} of {tickets.length}{" "}
        {isCustomer ? "submitted requests" : "assigned tickets"}.
      </p>
    </div>
  );
}
