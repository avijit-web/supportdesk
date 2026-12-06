import { useCallback, useEffect, useState } from "react";
import { Loader2, Lock, MessageSquare, Send } from "lucide-react";

import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type OrganizationRole = "owner" | "admin" | "agent" | "customer";

type CommentType = "public" | "internal";

interface TicketComment {
  id: string;
  ticket_id: string;
  author_id: string;
  content: string;
  is_internal: boolean;
  created_at: string;
  author_name: string;
}

interface TicketConversationProps {
  ticketId: string;
  userRole: OrganizationRole;
}

function formatDate(date: string) {
  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function TicketConversation({
  ticketId,
  userRole,
}: TicketConversationProps) {
  const { user } = useAuth();

  const [comments, setComments] = useState<TicketComment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [commentType, setCommentType] = useState<CommentType>("public");

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const isStaff =
    userRole === "owner" || userRole === "admin" || userRole === "agent";

  // Fetch comments and their authors.
  const fetchComments = useCallback(async () => {
    if (!ticketId || !user) return;

    try {
      setLoading(true);
      setError("");

      const { data, error: commentsError } = await supabase
        .from("ticket_comments")
        .select("id, ticket_id, author_id, content, is_internal, created_at")
        .eq("ticket_id", ticketId)
        .order("created_at", { ascending: true });

      if (commentsError) throw commentsError;

      const authorIds = [
        ...new Set((data ?? []).map((comment) => comment.author_id)),
      ];

      let profileMap = new Map<string, string>();

      if (authorIds.length > 0) {
        const { data: profiles, error: profilesError } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", authorIds);

        if (profilesError) throw profilesError;

        profileMap = new Map(
          (profiles ?? []).map((profile) => [
            profile.id,
            profile.full_name || "Unknown user",
          ]),
        );
      }

      setComments(
        (data ?? []).map((comment) => ({
          ...comment,
          author_name: profileMap.get(comment.author_id) ?? "Unknown user",
        })),
      );
    } catch (err) {
      console.error("Failed to fetch ticket comments:", err);

      setError(
        err instanceof Error ? err.message : "Unable to load conversation.",
      );
    } finally {
      setLoading(false);
    }
  }, [ticketId, user]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  // Send public reply or internal note.
  async function handleSendComment() {
    if (!user || !commentText.trim() || sending) return;

    if (commentType === "internal" && !isStaff) return;

    try {
      setSending(true);
      setError("");

      const { error: insertError } = await supabase
        .from("ticket_comments")
        .insert({
          ticket_id: ticketId,
          author_id: user.id,
          content: commentText.trim(),
          is_internal: commentType === "internal",
        });

      if (insertError) throw insertError;

      setCommentText("");

      await fetchComments();
    } catch (err) {
      console.error("Failed to send comment:", err);

      setError(err instanceof Error ? err.message : "Unable to send message.");
    } finally {
      setSending(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Conversation
            </CardTitle>

            <CardDescription>
              Replies and internal team discussions.
            </CardDescription>
          </div>

          <span className="text-xs text-muted-foreground">
            {comments.length} messages
          </span>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Conversation history */}
        <div className="space-y-4">
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : comments.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center">
              <MessageSquare className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />

              <p className="text-sm font-medium">No replies yet</p>

              <p className="mt-1 text-xs text-muted-foreground">
                Start the conversation by sending a message.
              </p>
            </div>
          ) : (
            comments.map((comment) => (
              <div
                key={comment.id}
                className={`rounded-lg border p-4 ${
                  comment.is_internal
                    ? "border-amber-300 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30"
                    : "bg-card"
                }`}
              >
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                      {comment.author_name.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {comment.author_name}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {formatDate(comment.created_at)}
                      </p>
                    </div>
                  </div>

                  {comment.is_internal ? (
                    <span className="flex shrink-0 items-center gap-1 rounded-full bg-amber-200 px-2 py-1 text-xs font-medium text-amber-900 dark:bg-amber-900 dark:text-amber-200">
                      <Lock className="h-3 w-3" />
                      Internal Note
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                      Public Reply
                    </span>
                  )}
                </div>

                <p className="whitespace-pre-wrap break-words text-sm leading-7">
                  {comment.content}
                </p>
              </div>
            ))
          )}
        </div>

        {/* Message composer */}
        <div className="space-y-3 border-t pt-5">
          {isStaff && (
            <div className="space-y-2">
              <Label htmlFor={`comment-type-${ticketId}`}>Message Type</Label>

              <select
                id={`comment-type-${ticketId}`}
                value={commentType}
                onChange={(event) =>
                  setCommentType(event.target.value as CommentType)
                }
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="public">Public Reply</option>
                <option value="internal">Internal Note (Staff Only)</option>
              </select>
            </div>
          )}

          {commentType === "internal" && isStaff && (
            <div className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              <Lock className="mt-0.5 h-4 w-4 shrink-0" />

              <p>
                Internal notes are visible only to authorized staff members.
                Customers cannot see these messages.
              </p>
            </div>
          )}

          <textarea
            value={commentText}
            onChange={(event) => setCommentText(event.target.value)}
            placeholder={
              commentType === "internal"
                ? "Write an internal note for your team..."
                : "Write your reply..."
            }
            rows={4}
            className="w-full resize-y rounded-md border border-input bg-background px-3 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex justify-end">
            <Button
              onClick={handleSendComment}
              disabled={!commentText.trim() || sending || loading}
            >
              {sending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Send {commentType === "internal" ? "Note" : "Reply"}
                </>
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
