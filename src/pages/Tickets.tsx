import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, Plus } from "lucide-react";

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

type TicketStatus =
  | "open"
  | "in_progress"
  | "waiting_for_customer"
  | "resolved"
  | "closed";

type TicketPriority = "low" | "normal" | "high" | "urgent";

type OrganizationRole = "owner" | "admin" | "agent" | "customer";

type SortField =
  | "subject"
  | "status"
  | "priority"
  | "assigneeName"
  | "created_at";

interface Ticket {
  id: string;
  subject: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  assigned_agent_id: string | null;
  created_at: string;
  assigneeName: string | null;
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

const priorityOrder: Record<TicketPriority, number> = {
  low: 1,
  normal: 2,
  high: 3,
  urgent: 4,
};

const statusOrder: Record<TicketStatus, number> = {
  open: 1,
  in_progress: 2,
  waiting_for_customer: 3,
  resolved: 4,
  closed: 5,
};

export default function Tickets() {
  const { user } = useAuth();
  const { activeOrganizationId, loading: organizationsLoading } =
    useOrganization();
  const navigate = useNavigate();

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [role, setRole] = useState<OrganizationRole | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  // Sorting
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Fetch tickets and organization role
  // Fetch tickets for the selected organization
  useEffect(() => {
    let isMounted = true;

    async function fetchTickets() {
      if (organizationsLoading) return;

      if (!user || !activeOrganizationId) {
        setTickets([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");
        setCurrentPage(1);

        const { data: ticketData, error: ticketError } = await supabase
          .from("tickets")
          .select(
            "id, subject, description, status, priority, assigned_agent_id, created_at",
          )
          .eq("organization_id", activeOrganizationId)
          .order("created_at", { ascending: false });

        if (ticketError) throw ticketError;

        // Get unique assigned agent IDs
        const assignedIds = [
          ...new Set(
            (ticketData ?? [])
              .map((ticket) => ticket.assigned_agent_id)
              .filter((id): id is string => Boolean(id)),
          ),
        ];

        // Fetch agent profiles
        let profileMap: Record<string, string> = {};

        if (assignedIds.length > 0) {
          const { data: profiles, error: profileError } = await supabase
            .from("profiles")
            .select("id, full_name")
            .in("id", assignedIds);

          if (profileError) throw profileError;

          profileMap = Object.fromEntries(
            (profiles ?? []).map((profile) => [
              profile.id,
              profile.full_name || "Unknown user",
            ]),
          );
        }

        // Format tickets
        const formattedTickets: Ticket[] = (ticketData ?? []).map((ticket) => ({
          ...ticket,
          status: ticket.status as TicketStatus,
          priority: ticket.priority as TicketPriority,
          assigneeName: ticket.assigned_agent_id
            ? profileMap[ticket.assigned_agent_id] || "Unknown user"
            : null,
        }));

        if (isMounted) {
          setTickets(formattedTickets);
        }
      } catch (err) {
        console.error("Failed to fetch tickets:", err);

        if (isMounted) {
          setTickets([]);
          setError(
            err instanceof Error ? err.message : "Something went wrong.",
          );
        }
      } finally {
        if (isMounted && !organizationsLoading) {
          setLoading(false);
        }
      }
    }

    fetchTickets();

    return () => {
      isMounted = false;
    };
  }, [user, activeOrganizationId, organizationsLoading]);

  // Filter tickets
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

  // Sort tickets
  const sortedTickets = useMemo(() => {
    return [...filteredTickets].sort((a, b) => {
      let comparison = 0;

      switch (sortField) {
        case "subject":
          comparison = a.subject.localeCompare(b.subject);
          break;

        case "status":
          comparison = statusOrder[a.status] - statusOrder[b.status];
          break;

        case "priority":
          comparison = priorityOrder[a.priority] - priorityOrder[b.priority];
          break;

        case "assigneeName":
          comparison = (a.assigneeName || "").localeCompare(
            b.assigneeName || "",
          );
          break;

        case "created_at":
          comparison =
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          break;
      }

      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [filteredTickets, sortField, sortDirection]);

  // Pagination calculations
  const totalPages = Math.ceil(sortedTickets.length / pageSize);

  const paginatedTickets = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;

    return sortedTickets.slice(startIndex, startIndex + pageSize);
  }, [sortedTickets, currentPage, pageSize]);

  const startItem =
    sortedTickets.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;

  const endItem = Math.min(currentPage * pageSize, sortedTickets.length);

  // Handle sorting
  function handleSort(field: SortField) {
    if (sortField === field) {
      setSortDirection((previous) => (previous === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }

    setCurrentPage(1);
  }

  function sortIndicator(field: SortField) {
    if (sortField !== field) return "↕";

    return sortDirection === "asc" ? "↑" : "↓";
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  // Export filtered and sorted tickets as CSV
  function handleExportCsv() {
    const headers = [
      "Ticket ID",
      "Subject",
      "Description",
      "Status",
      "Priority",
      "Assignee",
      "Created At",
    ];

    const rows = sortedTickets.map((ticket) => [
      ticket.id,
      ticket.subject,
      ticket.description,
      statusLabels[ticket.status],
      priorityLabels[ticket.priority],
      ticket.assigneeName || "Unassigned",
      formatDate(ticket.created_at),
    ]);

    // Escape CSV values and guard against spreadsheet formula injection.
    const escapeCsvValue = (value: string) => {
      const safeValue = /^[\s]*[=+\-@]/.test(value) ? `'${value}` : value;

      return `"${safeValue.replace(/"/g, '""')}"`;
    };

    const csvContent = [
      headers.map(escapeCsvValue).join(","),
      ...rows.map((row) => row.map(escapeCsvValue).join(",")),
    ].join("\r\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `supportdesk-tickets-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  // Role-specific descriptions
  const pageDescription = (() => {
    switch (role) {
      case "customer":
        return "View and track the support requests you have submitted.";

      case "agent":
        return "View and manage tickets assigned to you.";

      case "owner":
      case "admin":
        return "Manage and track your organization's support tickets.";

      default:
        return "View your organization's support tickets.";
    }
  })();

  return (
    <div className="space-y-6">
      {/* Page heading and actions */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tickets</h1>

          <p className="text-sm text-muted-foreground">{pageDescription}</p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={handleExportCsv}
            disabled={loading || sortedTickets.length === 0}
          >
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>

          <Button onClick={() => navigate("/tickets/new")}>
            <Plus className="mr-2 h-4 w-4" />
            New Ticket
          </Button>
        </div>
      </div>

      {/* Search and filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          placeholder="Search tickets..."
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setCurrentPage(1);
          }}
          className="sm:max-w-sm"
        />

        <select
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value);
            setCurrentPage(1);
          }}
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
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
          onChange={(event) => {
            setPriorityFilter(event.target.value);
            setCurrentPage(1);
          }}
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="all">All priorities</option>
          <option value="low">Low</option>
          <option value="normal">Normal</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </div>

      {/* Ticket table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <button onClick={() => handleSort("subject")}>
                  Ticket {sortIndicator("subject")}
                </button>
              </TableHead>

              <TableHead>
                <button onClick={() => handleSort("status")}>
                  Status {sortIndicator("status")}
                </button>
              </TableHead>

              <TableHead>
                <button onClick={() => handleSort("priority")}>
                  Priority {sortIndicator("priority")}
                </button>
              </TableHead>

              <TableHead>
                <button onClick={() => handleSort("assigneeName")}>
                  Assignee {sortIndicator("assigneeName")}
                </button>
              </TableHead>

              <TableHead>
                <button onClick={() => handleSort("created_at")}>
                  Created {sortIndicator("created_at")}
                </button>
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {loading || organizationsLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center">
                  Loading tickets...
                </TableCell>
              </TableRow>
            ) : error ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="h-32 text-center text-destructive"
                >
                  {error}
                </TableCell>
              </TableRow>
            ) : paginatedTickets.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="h-32 text-center text-muted-foreground"
                >
                  No tickets found.
                </TableCell>
              </TableRow>
            ) : (
              paginatedTickets.map((ticket) => (
                <TableRow
                  key={ticket.id}
                  className="cursor-pointer"
                  onClick={() => navigate(`/tickets/${ticket.id}`)}
                >
                  <TableCell>
                    <div className="max-w-[280px]">
                      <p className="truncate font-medium">{ticket.subject}</p>

                      <p className="truncate text-xs text-muted-foreground">
                        {ticket.id.slice(0, 8)}
                      </p>
                    </div>
                  </TableCell>

                  <TableCell>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[ticket.status]}`}
                    >
                      {statusLabels[ticket.status]}
                    </span>
                  </TableCell>

                  <TableCell>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${priorityStyles[ticket.priority]}`}
                    >
                      {priorityLabels[ticket.priority]}
                    </span>
                  </TableCell>

                  <TableCell className="text-sm">
                    {ticket.assigneeName || (
                      <span className="text-muted-foreground">Unassigned</span>
                    )}
                  </TableCell>

                  <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                    {formatDate(ticket.created_at)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {!loading && !error && (
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span>
              Showing {startItem}–{endItem} of {sortedTickets.length}
            </span>

            <select
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setCurrentPage(1);
              }}
              className="h-8 rounded-md border border-input bg-background px-2 text-sm"
            >
              <option value={10}>10 per page</option>
              <option value={20}>20 per page</option>
              <option value={50}>50 per page</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((page) => page - 1)}
            >
              Previous
            </Button>

            <span className="text-sm text-muted-foreground">
              Page {totalPages === 0 ? 0 : currentPage} of {totalPages}
            </span>

            <Button
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((page) => page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
