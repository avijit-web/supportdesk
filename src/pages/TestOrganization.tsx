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

  const addAgent = async () => {
    const { data, error } = await supabase
      .from("organization_members")
      .insert({
        organization_id: "f5344d9a-ca44-4c26-9b07-bb5ed5e21df5",
        user_id: "7b1ebaba-504a-419a-9bca-1a1f82829330",
        role: "agent",
      })
      .select()
      .single();

    if (error) {
      console.error("Failed to add agent:", error);
      alert(error.message);
      return;
    }

    console.log("Agent added:", data);
    alert("Agent added successfully!");
  };

  const addCustomer = async () => {
    const { data, error } = await supabase
      .from("organization_members")
      .insert({
        organization_id: "f5344d9a-ca44-4c26-9b07-bb5ed5e21df5",
        user_id: "c34104d8-53ef-42a6-9fac-9990495048f3",
        role: "customer",
      })
      .select()
      .single();

    if (error) {
      console.error(error);
      alert(error.message);
      return;
    }

    console.log(data);
    alert("Customer added successfully!");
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

      <button onClick={addAgent}>Add Agent to Acme Support</button>

      <Button onClick={addCustomer}>Add Customer to Acme Support</Button>
    </div>
  );
}
