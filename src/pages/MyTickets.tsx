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
  const navigate = useNavigate();

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;

    const fetchMyTickets = async () => {
      setLoading(true);
      setError("");

      try {
        // Fetch tickets assigned to the logged-in user
        const { data: ticketData, error: ticketError } = await supabase
          .from("tickets")
          .select(
            "id, subject, description, status, priority, customer_id, organization_id, created_at",
          )
          .eq("assigned_agent_id", user.id)
          .order("created_at", { ascending: false });

        if (ticketError) throw ticketError;

        const fetchedTickets = ticketData ?? [];
        setTickets(fetchedTickets);

        // Fetch customer profiles for these tickets
        const customerIds = [
          ...new Set(fetchedTickets.map((ticket) => ticket.customer_id)),
        ];

        if (customerIds.length > 0) {
          const { data: customerData, error: customerError } = await supabase
            .from("profiles")
            .select("id, full_name")
            .in("id", customerIds);

          if (customerError) throw customerError;

          setCustomers(customerData ?? []);
        } else {
          setCustomers([]);
        }
      } catch (err) {
        console.error("Error fetching assigned tickets:", err);
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while fetching tickets.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchMyTickets();
  }, [user]);

  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      const matchesSearch =
        ticket.subject.toLowerCase().includes(search.toLowerCase()) ||
        ticket.description.toLowerCase().includes(search.toLowerCase());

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
    return new Date(date).toLocaleDateString();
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

  if (loading) {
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
      {/* Page heading */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Tickets</h1>
        <p className="text-sm text-muted-foreground">
          Tickets currently assigned to you.
        </p>
      </div>

      {/* Summary */}
      <div className="rounded-lg border p-4">
        <p className="text-sm text-muted-foreground">Total assigned tickets</p>
        <p className="mt-1 text-2xl font-bold">{tickets.length}</p>
      </div>

      {/* Filters */}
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

      {/* Tickets table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ticket</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Created</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {filteredTickets.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="h-32 text-center text-muted-foreground"
                >
                  {tickets.length === 0
                    ? "No tickets are assigned to you yet."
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

                  <TableCell>{getCustomerName(ticket.customer_id)}</TableCell>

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
        Showing {filteredTickets.length} of {tickets.length} assigned tickets.
      </p>
    </div>
  );
}
