import { useEffect, useState, type FormEvent } from "react";
import { Building2, Loader2, Save, ShieldCheck } from "lucide-react";

import { supabase } from "@/lib/supabase";
import { useOrganization } from "@/contexts/OrganizationContext";

export default function OrganizationSettings() {
  const {
    activeOrganization,
    activeOrganizationId,
    role,
    loading: organizationLoading,
    refreshOrganizations,
  } = useOrganization();

  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const isOwner = role === "owner";

  useEffect(() => {
    setName(activeOrganization?.name ?? "");
    setSuccess("");
    setError("");
  }, [activeOrganizationId, activeOrganization?.name]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!activeOrganizationId || !isOwner) return;

    const trimmedName = name.trim();

    if (!trimmedName) {
      setError("Organization name cannot be empty.");
      return;
    }

    if (trimmedName.length > 100) {
      setError("Organization name cannot exceed 100 characters.");
      return;
    }

    if (trimmedName === activeOrganization?.name) {
      setError("No changes to save.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const { error: updateError } = await supabase.rpc(
        "update_organization_name",
        {
          p_organization_id: activeOrganizationId,
          p_name: trimmedName,
        },
      );

      if (updateError) throw updateError;

      await refreshOrganizations(activeOrganizationId);

      setSuccess("Organization name updated successfully.");
    } catch (err) {
      console.error("Organization update failed:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Failed to update organization name.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (organizationLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!activeOrganization) {
    return (
      <div className="rounded-lg border p-6 text-center">
        No active organization selected.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <Building2 className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-semibold">Organization Settings</h1>
        </div>

        <p className="mt-1 text-sm text-muted-foreground">
          Manage your organization's basic information.
        </p>
      </div>

      <div className="rounded-xl border bg-card p-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold">General Information</h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Update the name associated with your workspace.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="organizationName" className="text-sm font-medium">
              Organization name
            </label>

            <input
              id="organizationName"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError("");
                setSuccess("");
              }}
              disabled={!isOwner || saving}
              maxLength={100}
              className="h-11 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-70"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </div>
          )}

          {success && (
            <div
              role="status"
              className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700"
            >
              {success}
            </div>
          )}

          {isOwner ? (
            <button
              type="submit"
              disabled={
                saving ||
                !name.trim() ||
                name.trim() === activeOrganization.name
              }
              className="flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Changes
                </>
              )}
            </button>
          ) : (
            <div className="flex items-start gap-2 rounded-lg bg-muted/50 p-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />

              <p className="text-sm text-muted-foreground">
                Only the organization owner can change organization details.
              </p>
            </div>
          )}
        </form>
      </div>

      <div className="rounded-xl border bg-card p-6">
        <h2 className="text-lg font-semibold">Workspace Information</h2>

        <div className="mt-4 space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Your role</span>
            <span className="font-medium capitalize">{role}</span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Organization ID</span>
            <span className="max-w-[65%] break-all text-right font-mono text-xs">
              {activeOrganization.id}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
