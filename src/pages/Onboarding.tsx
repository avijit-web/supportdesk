import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, Loader2, ArrowRight, ShieldCheck } from "lucide-react";
import { useOrganization } from "@/contexts/OrganizationContext";

export default function Onboarding() {
  const navigate = useNavigate();
  const { createOrganization } = useOrganization();

  const [organizationName, setOrganizationName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const trimmedName = organizationName.trim();

    if (!trimmedName) {
      setError("Please enter an organization name.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await createOrganization(trimmedName);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      console.error("Organization creation failed:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center justify-center gap-2 mb-10">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Building2 className="h-6 w-6" />
          </div>

          <span className="text-2xl font-bold tracking-tight">SupportDesk</span>
        </div>

        {/* Onboarding card */}
        <div className="rounded-xl border bg-card p-6 shadow-sm sm:p-8">
          <div className="mb-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Building2 className="h-6 w-6" />
            </div>

            <h1 className="text-2xl font-semibold tracking-tight">
              Create your workspace
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              Set up your organization to start managing customer support
              tickets with your team.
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
                placeholder="e.g. Acme Support"
                value={organizationName}
                onChange={(e) => {
                  setOrganizationName(e.target.value);
                  setError("");
                }}
                maxLength={100}
                disabled={loading}
                className="h-11 w-full rounded-md border bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
                autoFocus
              />

              <p className="text-xs text-muted-foreground">
                You can change your organization details later.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !organizationName.trim()}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating workspace...
                </>
              ) : (
                <>
                  Create organization
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 flex items-start gap-3 rounded-lg bg-muted/50 p-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />

            <p className="text-xs leading-relaxed text-muted-foreground">
              You'll automatically become the owner of this organization and
              receive full administrative control.
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          SupportDesk · Customer Support Management
        </p>
      </div>
    </div>
  );
}
