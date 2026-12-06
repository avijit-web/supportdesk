import { useEffect, useState } from "react";
import { Clock, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Activity = {
  id: string;
  ticket_id: string;
  actor_id: string | null;
  event_type: string;
  old_value: Record<string, any> | null;
  new_value: Record<string, any> | null;
  created_at: string;
};

type Profile = {
  id: string;
  full_name: string | null;
};

type Props = {
  ticketId: string;
};

export default function TicketActivity({ ticketId }: Props) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchActivity = async () => {
      setLoading(true);
      setError("");

      const { data, error: activityError } = await supabase
        .from("ticket_activity")
        .select(
          "id, ticket_id, actor_id, event_type, old_value, new_value, created_at",
        )
        .eq("ticket_id", ticketId)
        .order("created_at", { ascending: false });

      if (activityError) {
        setError(activityError.message);
        setLoading(false);
        return;
      }

      const rows = (data ?? []) as Activity[];
      setActivities(rows);

      // Collect user IDs from the activity records.
      const userIds = new Set<string>();

      rows.forEach((activity) => {
        if (activity.actor_id) {
          userIds.add(activity.actor_id);
        }

        const oldAgent = activity.old_value?.assigned_agent_id;
        const newAgent = activity.new_value?.assigned_agent_id;

        if (oldAgent) userIds.add(oldAgent);
        if (newAgent) userIds.add(newAgent);
      });

      // Fetch profile names for actors and assigned agents.
      if (userIds.size > 0) {
        const { data: profileData } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", Array.from(userIds));

        const profileMap: Record<string, string> = {};

        (profileData ?? []).forEach((profile: Profile) => {
          profileMap[profile.id] = profile.full_name || "Unknown user";
        });

        setProfiles(profileMap);
      } else {
        setProfiles({});
      }

      setLoading(false);
    };

    fetchActivity();
  }, [ticketId]);

  const getEventDescription = (activity: Activity) => {
    const oldValue = activity.old_value;
    const newValue = activity.new_value;

    switch (activity.event_type) {
      case "created":
        return "created this ticket";

      case "status_changed":
        return `changed status from ${oldValue?.status ?? "unknown"} to ${
          newValue?.status ?? "unknown"
        }`;

      case "priority_changed":
        return `changed priority from ${
          oldValue?.priority ?? "unknown"
        } to ${newValue?.priority ?? "unknown"}`;

      case "assigned": {
        const oldAgent = oldValue?.assigned_agent_id;
        const newAgent = newValue?.assigned_agent_id;

        if (!oldAgent && newAgent) {
          return `assigned this ticket to ${profiles[newAgent] || "an agent"}`;
        }

        if (oldAgent && !newAgent) {
          return `unassigned ${profiles[oldAgent] || "the previous agent"}`;
        }

        return `reassigned this ticket from ${
          profiles[oldAgent] || "the previous agent"
        } to ${profiles[newAgent] || "another agent"}`;
      }

      default:
        return activity.event_type.replaceAll("_", " ");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading activity...
      </div>
    );
  }

  if (error) {
    return (
      <p className="py-4 text-sm text-destructive">
        Could not load ticket activity: {error}
      </p>
    );
  }

  return (
    <div className="rounded-lg border bg-card p-5">
      <div className="mb-5 flex items-center gap-2">
        <Clock className="h-5 w-5" />
        <h3 className="font-semibold">Ticket Activity</h3>
      </div>

      {activities.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No activity recorded yet.
        </p>
      ) : (
        <div className="space-y-5">
          {activities.map((activity) => (
            <div key={activity.id} className="flex gap-3">
              <div className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-primary" />

              <div className="min-w-0 flex-1">
                <p className="text-sm">
                  <span className="font-medium">
                    {activity.actor_id
                      ? profiles[activity.actor_id] || "User"
                      : "System"}
                  </span>{" "}
                  {getEventDescription(activity)}
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  {new Date(activity.created_at).toLocaleString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
