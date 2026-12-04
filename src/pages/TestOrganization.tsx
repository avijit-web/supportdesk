import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";

export default function TestOrganization() {
  const { user } = useAuth();

  const [loading, setLoading] = useState(false);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const handleCreateOrganization = async () => {
    if (!user) {
      setMessage("You must be logged in.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const { data, error } = await supabase.rpc("create_organization", {
        p_name: "SupportDesk Test Organization",
      });

      if (error) throw error;

      setOrganizationId(data);
      setMessage("Organization created successfully!");

      console.log("Organization ID:", data);
      console.log("Creator user ID:", user.id);
    } catch (error) {
      console.error("Organization creation failed:", error);

      setMessage(
        error instanceof Error ? error.message : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 p-6">
      <h1 className="text-2xl font-bold">Test Organization Creation</h1>

      <p className="text-sm text-muted-foreground">
        Logged in as: {user?.email}
      </p>

      <Button onClick={handleCreateOrganization} disabled={loading || !user}>
        {loading ? "Creating..." : "Create Test Organization"}
      </Button>

      {message && <p>{message}</p>}

      {organizationId && (
        <div className="rounded-md border p-4 space-y-2">
          <p className="font-medium">Organization ID</p>
          <p className="break-all text-sm">{organizationId}</p>
          <p className="text-sm text-green-600">
            Your owner membership should now exist.
          </p>
        </div>
      )}
    </div>
  );
}
