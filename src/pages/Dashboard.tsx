import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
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

export default function Dashboard() {
  const { user } = useAuth();

  const [dashboard, setDashboard] = useState(emptyDashboard);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      if (!user) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        // 1. Find the user's organization
        const { data: memberships, error: membershipError } = await supabase
          .from("organization_members")
          .select("organization_id")
          .eq("user_id", user.id)
          .limit(1);

        if (membershipError) throw membershipError;

        if (!memberships?.length) {
          setDashboard(emptyDashboard);
          setLoading(false);
          return;
        }

        const organizationId = memberships[0].organization_id;

        // 2. Fetch organization tickets
        const { data: tickets, error: ticketsError } = await supabase
          .from("tickets")
          .select(
            "id, subject, status, priority, customer_id, assigned_agent_id, created_at",
          )
          .eq("organization_id", organizationId)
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

        // 5. Assigned tickets
        const assignedTickets = allTickets
          .filter((ticket) => ticket.assigned_agent_id === user.id)
          .slice(0, 5);

        // 6. Update dashboard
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
      } catch (err) {
        console.error("Dashboard loading error:", err);
        setError(
          err instanceof Error ? err.message : "Failed to load dashboard.",
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, [user]);

  if (loading) {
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

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Welcome back! Here's your support overview.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard title="Total Tickets" value={dashboard.total} />
        <MetricCard title="Open Tickets" value={dashboard.open} />
        <MetricCard title="In Progress" value={dashboard.inProgress} />
        <MetricCard title="Resolved" value={dashboard.resolved} />
      </div>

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

              <Bar
                dataKey="count"
                fill="var(--color-count)"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ChartContainer>
        </section>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <TicketList title="Recent Tickets" tickets={dashboard.recentTickets} />

        <TicketList
          title="My Assigned Tickets"
          tickets={dashboard.assignedTickets}
        />
      </div>
    </div>
  );
}

function MetricCard({ title, value }: { title: string; value: number }) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <p className="text-sm text-muted-foreground">{title}</p>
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
