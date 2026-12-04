import { useEffect, useState, type FormEvent } from "react";
import { Search, UserPlus, Loader2, Users, Trash2 } from "lucide-react";

import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "@/contexts/OrganizationContext";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type OrganizationRole = "owner" | "admin" | "agent" | "customer";

interface Member {
  member_id: string;
  full_name: string | null;
  email: string;
  role: OrganizationRole;
  joined_at: string | null;
}

const roleStyles: Record<OrganizationRole, string> = {
  owner:
    "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
  admin: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  agent: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
  customer: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
};

export default function Members() {
  const { user } = useAuth();

  const {
    activeOrganizationId,
    activeOrganization,
    loading: organizationsLoading,
  } = useOrganization();

  const [members, setMembers] = useState<Member[]>([]);
  const [currentRole, setCurrentRole] = useState<OrganizationRole | null>(null);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [email, setEmail] = useState("");
  const [newRole, setNewRole] = useState<"admin" | "agent" | "customer">(
    "agent",
  );

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Load members whenever the selected organization changes.
  useEffect(() => {
    let cancelled = false;

    async function loadMembers() {
      if (organizationsLoading) return;

      if (!user || !activeOrganizationId) {
        setMembers([]);
        setCurrentRole(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");
      setSuccess("");

      try {
        // Get the current user's role in the selected organization.
        const { data: membership, error: membershipError } = await supabase
          .from("organization_members")
          .select("role")
          .eq("organization_id", activeOrganizationId)
          .eq("user_id", user.id)
          .maybeSingle();

        if (membershipError) throw membershipError;

        if (!membership) {
          if (!cancelled) {
            setCurrentRole(null);
            setMembers([]);
          }
          return;
        }

        const role = membership.role as OrganizationRole;

        if (!cancelled) {
          setCurrentRole(role);
        }

        // Only owners and admins can view the complete member list.
        if (role !== "owner" && role !== "admin") {
          if (!cancelled) setMembers([]);
          return;
        }

        // Retrieve members through the secure PostgreSQL RPC.
        const { data, error: membersError } = await supabase.rpc(
          "get_organization_members",
          {
            p_organization_id: activeOrganizationId,
          },
        );

        if (membersError) throw membersError;

        if (!cancelled) {
          setMembers((data ?? []) as Member[]);
        }
      } catch (err) {
        console.error("Members loading error:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load organization members.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadMembers();

    return () => {
      cancelled = true;
    };
  }, [user, activeOrganizationId, organizationsLoading]);

  // Add an existing registered user to the selected organization.
  async function handleAddMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!activeOrganizationId) {
      setError("Please select an organization.");
      return;
    }

    if (!email.trim()) {
      setError("Please enter an email address.");
      return;
    }

    if (currentRole !== "owner" && currentRole !== "admin") {
      setError("You don't have permission to add members.");
      return;
    }

    try {
      setAdding(true);
      setError("");
      setSuccess("");

      const { error: addError } = await supabase.rpc(
        "add_organization_member_by_email",
        {
          p_organization_id: activeOrganizationId,
          p_email: email.trim(),
          p_role: newRole,
        },
      );

      if (addError) throw addError;

      setSuccess(`${email.trim()} was added successfully.`);
      setEmail("");
      setNewRole("agent");
      setShowAddForm(false);

      // Refresh the member list.
      const { data, error: refreshError } = await supabase.rpc(
        "get_organization_members",
        {
          p_organization_id: activeOrganizationId,
        },
      );

      if (refreshError) throw refreshError;

      setMembers((data ?? []) as Member[]);
    } catch (err) {
      console.error("Add member error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Failed to add organization member.",
      );
    } finally {
      setAdding(false);
    }
  }

  // Determine whether the current user can remove a particular member.
  function canRemoveMember(member: Member) {
    if (member.member_id === user?.id) return false;

    if (currentRole === "owner") {
      return member.role !== "owner";
    }

    if (currentRole === "admin") {
      return member.role === "agent" || member.role === "customer";
    }

    return false;
  }

  // Remove a member from the currently selected organization.
  async function handleRemoveMember(member: Member) {
    if (!activeOrganizationId || !canRemoveMember(member)) {
      setError("You don't have permission to remove this member.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to remove ${
        member.full_name || member.email
      } from ${activeOrganization?.name ?? "this organization"}?`,
    );

    if (!confirmed) return;

    try {
      setRemovingMemberId(member.member_id);
      setError("");
      setSuccess("");

      const { data, error: removeError } = await supabase
        .from("organization_members")
        .delete()
        .eq("organization_id", activeOrganizationId)
        .eq("user_id", member.member_id)
        .select("user_id");

      if (removeError) throw removeError;

      // A successful request returning no rows means no membership
      // was deleted (for example, because RLS denied the operation).
      if (!data || data.length === 0) {
        throw new Error(
          "Member could not be removed. Your database permissions may not allow this operation.",
        );
      }

      setMembers((previous) =>
        previous.filter((item) => item.member_id !== member.member_id),
      );

      setSuccess(
        `${member.full_name || member.email} was removed successfully.`,
      );
    } catch (err) {
      console.error("Remove member error:", err);

      setError(err instanceof Error ? err.message : "Failed to remove member.");
    } finally {
      setRemovingMemberId(null);
    }
  }

  const filteredMembers = members.filter((member) => {
    const searchTerm = search.toLowerCase();

    return (
      (member.full_name ?? "").toLowerCase().includes(searchTerm) ||
      member.email.toLowerCase().includes(searchTerm) ||
      member.role.toLowerCase().includes(searchTerm)
    );
  });

  if (loading || organizationsLoading) {
    return <div className="p-6">Loading organization members...</div>;
  }

  if (!user) return null;

  if (!activeOrganizationId) {
    return (
      <div className="p-6">
        Please select an organization to view its members.
      </div>
    );
  }

  if (currentRole !== "owner" && currentRole !== "admin") {
    return (
      <div className="p-6">
        <h1 className="text-xl font-semibold">Access restricted</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Only organization owners and admins can view the complete member list.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold">Team Members</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage members of {activeOrganization?.name ?? "your organization"}.
          </p>
        </div>

        <Button
          onClick={() => {
            setShowAddForm((previous) => !previous);
            setError("");
            setSuccess("");
          }}
        >
          <UserPlus className="mr-2 h-4 w-4" />
          Add Member
        </Button>
      </div>

      {/* Add member form */}
      {showAddForm && (
        <section className="rounded-xl border bg-card p-5">
          <h2 className="font-semibold">Add an existing user</h2>

          <p className="mt-1 text-sm text-muted-foreground">
            The user must already have a SupportDesk account.
          </p>

          <form onSubmit={handleAddMember} className="mt-5 space-y-4">
            <div className="space-y-2">
              <label htmlFor="member-email" className="text-sm font-medium">
                Email address
              </label>

              <Input
                id="member-email"
                type="email"
                placeholder="user@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="member-role" className="text-sm font-medium">
                Organization role
              </label>

              <select
                id="member-role"
                value={newRole}
                onChange={(event) =>
                  setNewRole(
                    event.target.value as "admin" | "agent" | "customer",
                  )
                }
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {currentRole === "owner" && (
                  <option value="admin">Admin</option>
                )}
                <option value="agent">Agent</option>
                <option value="customer">Customer</option>
              </select>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAddForm(false)}
                disabled={adding}
              >
                Cancel
              </Button>

              <Button type="submit" disabled={adding}>
                {adding ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Adding...
                  </>
                ) : (
                  "Add Member"
                )}
              </Button>
            </div>
          </form>
        </section>
      )}

      {/* Feedback */}
      {error && (
        <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/30 dark:text-green-300">
          {success}
        </div>
      )}

      {/* Member count */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border bg-card p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-2 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              <Users size={20} />
            </div>

            <div>
              <p className="text-sm text-muted-foreground">Total Members</p>
              <p className="text-2xl font-semibold">{members.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

        <Input
          placeholder="Search by name, email or role..."
          className="pl-9"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      {/* Members table */}
      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/50">
              <tr>
                <th className="px-5 py-4 text-left font-medium">Member</th>
                <th className="px-5 py-4 text-left font-medium">Role</th>
                <th className="px-5 py-4 text-left font-medium">Date Joined</th>
                <th className="px-5 py-4 text-right font-medium">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y">
              {filteredMembers.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="h-28 text-center text-muted-foreground"
                  >
                    {search
                      ? "No members match your search."
                      : "No organization members found."}
                  </td>
                </tr>
              ) : (
                filteredMembers.map((member) => (
                  <tr key={member.member_id} className="hover:bg-muted/30">
                    <td className="px-5 py-4">
                      <div className="font-medium">
                        {member.full_name || "Unnamed user"}

                        {member.member_id === user.id && (
                          <span className="ml-2 text-xs text-muted-foreground">
                            (You)
                          </span>
                        )}
                      </div>

                      <div className="mt-1 text-xs text-muted-foreground">
                        {member.email}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ${roleStyles[member.role]}`}
                      >
                        {member.role}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-muted-foreground">
                      {member.joined_at
                        ? new Date(member.joined_at).toLocaleDateString()
                        : "—"}
                    </td>

                    <td className="px-5 py-4 text-right">
                      {canRemoveMember(member) ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          disabled={removingMemberId !== null}
                          onClick={() => handleRemoveMember(member)}
                        >
                          {removingMemberId === member.member_id ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Removing...
                            </>
                          ) : (
                            <>
                              <Trash2 className="mr-2 h-4 w-4" />
                              Remove
                            </>
                          )}
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Showing {filteredMembers.length} of {members.length} members.
      </p>
    </div>
  );
}
