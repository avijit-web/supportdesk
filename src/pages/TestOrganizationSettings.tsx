import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useOrganization } from "@/contexts/OrganizationContext";

export default function TestOrganizationSettings() {
  const { activeOrganization, role } = useOrganization();

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");

  async function testUpdate() {
    if (!activeOrganization) return;

    setLoading(true);
    setResult("");

    const { error } = await supabase.rpc("update_organization_name", {
      p_organization_id: activeOrganization.id,
      p_name: `${activeOrganization.name} Updated`,
    });

    if (error) {
      setResult(`FAILED: ${error.message}`);
    } else {
      setResult("SUCCESS: Organization name updated.");
    }

    setLoading(false);
  }

  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-2xl font-semibold">Test Organization Update</h1>

      <p>Organization: {activeOrganization?.name}</p>
      <p>Your role: {role}</p>

      <button
        onClick={testUpdate}
        disabled={loading || !activeOrganization}
        className="rounded-md bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50"
      >
        {loading ? "Testing..." : "Test Update RPC"}
      </button>

      {result && <p className="text-sm font-medium">{result}</p>}
    </div>
  );
}
