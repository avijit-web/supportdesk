import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "@/contexts/OrganizationContext";
import { supabase } from "@/lib/supabase";

import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  CartesianGrid,
} from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";

interface Ticket {
  id: string;
  subject: string;
  status: string;
  priority: string;
  customer_id: string;
  assigned_agent_id: string | null;
  created_at: string;
}

type OrganizationRole = "owner" | "admin" | "agent" | "customer";

interface DashboardData {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  statusData: { status: string; count: number }[];
  priorityData: { priority: string; count: number }[];
  recentTickets: Ticket[];
  assignedTickets: Ticket[];
}

const emptyDashboard: DashboardData = {
  total: 0,
  open: 0,
  inProgress: 0,
  resolved: 0,
  statusData: [],
  priorityData: [],
  recentTickets: [],
  assignedTickets: [],
};

const statusChartConfig = {
  open: {
    label: "Open",
    color: "var(--chart-1)",
  },
  inProgress: {
    label: "In Progress",
    color: "var(--chart-2)",
  },
  waiting: {
    label: "Waiting for Customer",
    color: "var(--chart-3)",
  },
  resolved: {
    label: "Resolved",
    color: "var(--chart-4)",
  },
  closed: {
    label: "Closed",
    color: "var(--chart-5)",
  },
} satisfies ChartConfig;

const priorityChartConfig = {
  count: {
    label: "Tickets",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig;

const statusColorKeys = ["open", "inProgress", "waiting", "resolved", "closed"];

const priorityColors: Record<string, string> = {
  Low: "#3B82F6",
  Normal: "#22C55E",
  High: "#F97316",
  Urgent: "#EF4444",
};

export default function Dashboard() {
  const { user } = useAuth();

  const { activeOrganizationId, loading: organizationsLoading } =
    useOrganization();

  const [dashboard, setDashboard] = useState(emptyDashboard);
  const [role, setRole] = useState<OrganizationRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      if (organizationsLoading) return;

      if (!user || !activeOrganizationId) {
        setDashboard(emptyDashboard);
        setRole(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        // 1. Get the user's role in the selected organization
        const { data: membership, error: membershipError } = await supabase
          .from("organization_members")
          .select("role")
          .eq("organization_id", activeOrganizationId)
          .eq("user_id", user.id)
          .maybeSingle();

        if (membershipError) throw membershipError;

        if (!membership) {
          if (!cancelled) {
            setDashboard(emptyDashboard);
            setRole(null);
          }
          return;
        }

        const userRole = membership.role as OrganizationRole;

        // 2. Fetch tickets for the selected organization
        // RLS determines which tickets this user is allowed to see.
        const { data: tickets, error: ticketsError } = await supabase
          .from("tickets")
          .select(
            "id, subject, status, priority, customer_id, assigned_agent_id, created_at",
          )
          .eq("organization_id", activeOrganizationId)
          .order("created_at", { ascending: false });

        if (ticketsError) throw ticketsError;

        const allTickets = (tickets ?? []) as Ticket[];

        // 3. Calculate status counts
        const countStatus = (status: string) =>
          allTickets.filter((ticket) => ticket.status === status).length;

        // 4. Calculate priority counts
        const countPriority = (priority: string) =>
          allTickets.filter((ticket) => ticket.priority === priority).length;

        const statusData = [
          { status: "Open", count: countStatus("open") },
          { status: "In Progress", count: countStatus("in_progress") },
          {
            status: "Waiting for Customer",
            count: countStatus("waiting_for_customer"),
          },
          { status: "Resolved", count: countStatus("resolved") },
          { status: "Closed", count: countStatus("closed") },
        ];

        const priorityData = [
          { priority: "Low", count: countPriority("low") },
          { priority: "Normal", count: countPriority("normal") },
          { priority: "High", count: countPriority("high") },
          { priority: "Urgent", count: countPriority("urgent") },
        ];

        // 5. Tickets assigned to the current user (staff only)
        const assignedTickets =
          userRole === "customer"
            ? []
            : allTickets
                .filter((ticket) => ticket.assigned_agent_id === user.id)
                .slice(0, 5);

        // 6. Update dashboard
        if (!cancelled) {
          setRole(userRole);

          setDashboard({
            total: allTickets.length,
            open: countStatus("open"),
            inProgress: countStatus("in_progress"),
            resolved: countStatus("resolved"),
            statusData,
            priorityData,
            recentTickets: allTickets.slice(0, 5),
            assignedTickets,
          });
        }
      } catch (err) {
        console.error("Dashboard loading error:", err);

        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load dashboard.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [user, activeOrganizationId, organizationsLoading]);

  if (loading || organizationsLoading) {
    return <div className="p-6">Loading dashboard...</div>;
  }

  if (error) {
    return (
      <div className="p-6 text-sm text-destructive">
        Failed to load dashboard: {error}
      </div>
    );
  }

  if (!user) return null;

  if (!activeOrganizationId) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Select an organization to view its dashboard.
        </p>
      </div>
    );
  }

  const isCustomer = role === "customer";

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>

      <p className="mt-1 text-sm text-muted-foreground">
        {isCustomer
          ? "Here's an overview of your support requests."
          : "Welcome back! Here's your support overview."}
      </p>

      {/* Metric Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total Tickets"
          value={dashboard.total}
          color="blue"
        />

        <MetricCard title="Open Tickets" value={dashboard.open} color="amber" />

        <MetricCard
          title="In Progress"
          value={dashboard.inProgress}
          color="violet"
        />

        <MetricCard
          title="Resolved"
          value={dashboard.resolved}
          color="emerald"
        />
      </div>

      {/* Charts */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border bg-card p-5">
          <div className="mb-4">
            <h2 className="font-semibold">Tickets by Status</h2>
            <p className="text-sm text-muted-foreground">
              Distribution of tickets across different statuses
            </p>
          </div>

          <ChartContainer
            config={statusChartConfig}
            className="mx-auto h-[300px] w-full"
          >
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent hideLabel />} />

              <Pie
                data={dashboard.statusData}
                dataKey="count"
                nameKey="status"
                innerRadius={65}
                outerRadius={105}
                paddingAngle={3}
                strokeWidth={3}
              >
                {dashboard.statusData.map((item, index) => (
                  <Cell
                    key={item.status}
                    fill={`var(--color-${statusColorKeys[index]})`}
                  />
                ))}
              </Pie>

              <ChartLegend content={<ChartLegendContent />} />
            </PieChart>
          </ChartContainer>
        </section>

        <section className="rounded-xl border bg-card p-5">
          <div className="mb-4">
            <h2 className="font-semibold">Tickets by Priority</h2>
            <p className="text-sm text-muted-foreground">
              Distribution of tickets based on priority
            </p>
          </div>

          <ChartContainer
            config={priorityChartConfig}
            className="h-[300px] w-full"
          >
            <BarChart
              data={dashboard.priorityData}
              margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
            >
              <CartesianGrid vertical={false} />

              <XAxis
                dataKey="priority"
                tickLine={false}
                axisLine={false}
                tickMargin={10}
              />

              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent hideLabel />}
              />

              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {dashboard.priorityData.map((item) => (
                  <Cell
                    key={item.priority}
                    fill={priorityColors[item.priority]}
                  />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        </section>
      </div>

      {/* Ticket Lists */}
      <div
        className={`mt-8 grid gap-6 ${
          isCustomer ? "grid-cols-1" : "lg:grid-cols-2"
        }`}
      >
        <TicketList
          title={isCustomer ? "My Recent Requests" : "Recent Tickets"}
          tickets={dashboard.recentTickets}
        />

        {!isCustomer && (
          <TicketList
            title="My Assigned Tickets"
            tickets={dashboard.assignedTickets}
          />
        )}
      </div>
    </div>
  );
}

function MetricCard({
  title,
  value,
  color,
}: {
  title: string;
  value: number;
  color: "blue" | "amber" | "violet" | "emerald";
}) {
  const colorClasses = {
    blue: "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300",
    amber:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300",
    violet:
      "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-900 dark:bg-violet-950/40 dark:text-violet-300",
    emerald:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300",
  };

  return (
    <div
      className={`rounded-xl border p-5 transition-shadow hover:shadow-md ${colorClasses[color]}`}
    >
      <p className="text-sm font-medium opacity-80">{title}</p>
      <p className="mt-2 text-3xl font-semibold">{value}</p>
    </div>
  );
}

function TicketList({ title, tickets }: { title: string; tickets: Ticket[] }) {
  return (
    <section className="rounded-xl border bg-card p-5">
      <h2 className="font-semibold">{title}</h2>

      {tickets.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">No tickets found.</p>
      ) : (
        <div className="mt-4 space-y-4">
          {tickets.map((ticket) => (
            <div key={ticket.id} className="border-b pb-3 last:border-0">
              <p className="font-medium">{ticket.subject}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {ticket.status.replaceAll("_", " ")} · {ticket.priority}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
