import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";

import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "@/contexts/OrganizationContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type TicketPriority = "low" | "normal" | "high" | "urgent";

export default function CreateTicket() {
  const { user } = useAuth();
  const { activeOrganizationId, loading: organizationsLoading } =
    useOrganization();
  const navigate = useNavigate();

  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TicketPriority>("normal");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!user) {
      setError("You must be logged in to create a ticket.");
      return;
    }

    if (organizationsLoading || !activeOrganizationId) {
      setError("Please select an organization before creating a ticket.");
      return;
    }

    if (!subject.trim() || !description.trim()) {
      setError("Please fill in all required fields.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const { data, error: ticketError } = await supabase.functions.invoke(
        "create-ticket",
        {
          body: {
            organization_id: activeOrganizationId,
            subject: subject.trim(),
            description: description.trim(),
            priority,
          },
        },
      );

      if (ticketError) throw ticketError;

      if (!data?.ticket?.id) {
        throw new Error("Ticket was created, but no ticket ID was returned.");
      }

      navigate(`/tickets/${data.ticket.id}`);
    } catch (err) {
      console.error("Failed to create ticket:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Failed to create ticket. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Page heading */}
      <div>
        <Button
          variant="ghost"
          size="sm"
          className="mb-3 -ml-3"
          onClick={() => navigate("/tickets")}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Tickets
        </Button>

        <h1 className="text-2xl font-semibold tracking-tight">Create Ticket</h1>

        <p className="text-sm text-muted-foreground">
          Submit a new support request.
        </p>
      </div>

      {/* Form */}
      <Card>
        <CardHeader>
          <CardTitle>Ticket Information</CardTitle>
          <CardDescription>
            Provide the details of the issue you need help with.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Subject */}
            <div className="space-y-2">
              <Label htmlFor="subject">
                Subject <span className="text-destructive">*</span>
              </Label>

              <Input
                id="subject"
                placeholder="Briefly describe your issue"
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                maxLength={150}
                required
              />

              <p className="text-xs text-muted-foreground">
                Maximum 150 characters.
              </p>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">
                Description <span className="text-destructive">*</span>
              </Label>

              <textarea
                id="description"
                placeholder="Explain your issue in detail..."
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                required
                rows={7}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              />

              <p className="text-xs text-muted-foreground">
                Include relevant details so the support team can help you.
              </p>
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
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>

              <p className="text-xs text-muted-foreground">
                Choose how urgently this issue needs attention.
              </p>
            </div>

            {/* Error */}
            {error && (
              <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                {error}
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3 border-t pt-5">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/tickets")}
                disabled={loading}
              >
                Cancel
              </Button>

              <Button type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Ticket"
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
