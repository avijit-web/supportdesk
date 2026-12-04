import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useOrganization } from "@/contexts/OrganizationContext";

export default function TestAddMember() {
  const { activeOrganizationId, activeOrganization } = useOrganization();

  const [email, setEmail] = useState("peneb85105@lazago.com");
  const [role, setRole] = useState("agent");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");

  async function handleTest() {
    if (!activeOrganizationId) {
      setResult("No organization selected.");
      return;
    }

    try {
      setLoading(true);
      setResult("");

      const { data, error } = await supabase.rpc(
        "add_organization_member_by_email",
        {
          p_organization_id: activeOrganizationId,
          p_email: email,
          p_role: role,
        },
      );

      if (error) throw error;

      setResult(`Success! Added user UUID: ${data}`);
    } catch (error) {
      setResult(
        error instanceof Error ? error.message : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-5 p-6">
      <h1 className="text-2xl font-semibold">Test Add Organization Member</h1>

      <div className="rounded-lg border p-4">
        <p className="text-sm text-muted-foreground">Selected organization</p>
        <p className="font-medium">
          {activeOrganization?.name ?? "None selected"}
        </p>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">User email</label>
        <input
          className="w-full rounded-md border bg-background p-2"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">Role</label>
        <select
          className="w-full rounded-md border bg-background p-2"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        >
          <option value="admin">Admin</option>
          <option value="agent">Agent</option>
          <option value="customer">Customer</option>
        </select>
      </div>

      <button
        onClick={handleTest}
        disabled={loading || !activeOrganizationId}
        className="rounded-md bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50"
      >
        {loading ? "Testing..." : "Add Member"}
      </button>

      {result && (
        <div className="break-all rounded-md border p-3 text-sm">{result}</div>
      )}
    </div>
  );
}
