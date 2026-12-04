import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
  type ReactNode,
} from "react";

import { supabase } from "@/lib/supabase";
import { useAuth } from "./AuthContext";

export type OrganizationRole = "owner" | "admin" | "agent" | "customer";

export interface Organization {
  id: string;
  name: string;
  role: OrganizationRole;
}

interface OrganizationContextType {
  organizations: Organization[];
  activeOrganization: Organization | null;
  activeOrganizationId: string | null;
  role: OrganizationRole | null;
  loading: boolean;
  switchOrganization: (organizationId: string) => void;
  refreshOrganizations: (preferredId?: string) => Promise<void>;
  createOrganization: (name: string) => Promise<string>;
}

const OrganizationContext = createContext<OrganizationContextType | undefined>(
  undefined,
);

export function OrganizationProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();

  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [activeOrganizationId, setActiveOrganizationId] = useState<
    string | null
  >(null);
  const [loading, setLoading] = useState(true);

  const refreshOrganizations = useCallback(
    async (preferredId?: string) => {
      if (!user) {
        setOrganizations([]);
        setActiveOrganizationId(null);
        return;
      }

      setLoading(true);

      try {
        const { data: memberships, error: membershipError } = await supabase
          .from("organization_members")
          .select("organization_id, role")
          .eq("user_id", user.id);

        if (membershipError) throw membershipError;

        if (!memberships || memberships.length === 0) {
          setOrganizations([]);
          setActiveOrganizationId(null);
          return;
        }

        const organizationIds = memberships.map(
          (membership) => membership.organization_id,
        );

        const { data: organizationRows, error: organizationError } =
          await supabase
            .from("organizations")
            .select("id, name")
            .in("id", organizationIds);

        if (organizationError) throw organizationError;

        const membershipMap = new Map(
          memberships.map((membership) => [
            membership.organization_id,
            membership.role as OrganizationRole,
          ]),
        );

        const loadedOrganizations: Organization[] = (
          organizationRows ?? []
        ).map((organization) => ({
          id: organization.id,
          name: organization.name,
          role: membershipMap.get(organization.id) ?? "customer",
        }));

        setOrganizations(loadedOrganizations);

        const storageKey = `supportdesk_active_org_${user.id}`;
        const savedOrganizationId = localStorage.getItem(storageKey);

        const preferredOrganizationExists = loadedOrganizations.some(
          (organization) => organization.id === preferredId,
        );

        const savedOrganizationExists = loadedOrganizations.some(
          (organization) => organization.id === savedOrganizationId,
        );

        const selectedId = preferredOrganizationExists
          ? preferredId!
          : savedOrganizationExists
            ? savedOrganizationId!
            : (loadedOrganizations[0]?.id ?? null);

        setActiveOrganizationId(selectedId);

        if (selectedId) {
          localStorage.setItem(storageKey, selectedId);
        }
      } catch (error) {
        console.error("Failed to load organizations:", error);
        throw error;
      } finally {
        setLoading(false);
      }
    },
    [user],
  );

  const createOrganization = useCallback(
    async (name: string): Promise<string> => {
      const trimmedName = name.trim();

      if (!trimmedName) {
        throw new Error("Organization name cannot be empty.");
      }

      const { data: organizationId, error } = await supabase.rpc(
        "create_organization",
        {
          p_name: trimmedName,
        },
      );

      if (error) throw error;

      if (!organizationId) {
        throw new Error("Organization creation failed.");
      }

      await refreshOrganizations(organizationId);

      return organizationId;
    },
    [refreshOrganizations],
  );

  useEffect(() => {
    if (authLoading) return;

    let cancelled = false;

    async function load() {
      if (!user) {
        setOrganizations([]);
        setActiveOrganizationId(null);
        setLoading(false);
        return;
      }

      try {
        await refreshOrganizations();
      } catch (error) {
        if (!cancelled) {
          setOrganizations([]);
          setActiveOrganizationId(null);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [user, authLoading, refreshOrganizations]);

  function switchOrganization(organizationId: string) {
    const belongsToOrganization = organizations.some(
      (organization) => organization.id === organizationId,
    );

    if (!belongsToOrganization) return;

    setActiveOrganizationId(organizationId);

    if (user) {
      localStorage.setItem(`supportdesk_active_org_${user.id}`, organizationId);
    }
  }

  const activeOrganization = useMemo(
    () =>
      organizations.find(
        (organization) => organization.id === activeOrganizationId,
      ) ?? null,
    [organizations, activeOrganizationId],
  );

  const value = useMemo(
    () => ({
      organizations,
      activeOrganization,
      activeOrganizationId,
      role: activeOrganization?.role ?? null,
      loading,
      switchOrganization,
      refreshOrganizations,
      createOrganization,
    }),
    [
      organizations,
      activeOrganization,
      activeOrganizationId,
      loading,
      refreshOrganizations,
      createOrganization,
    ],
  );

  return (
    <OrganizationContext.Provider value={value}>
      {children}
    </OrganizationContext.Provider>
  );
}

export function useOrganization() {
  const context = useContext(OrganizationContext);

  if (!context) {
    throw new Error("useOrganization must be used within OrganizationProvider");
  }

  return context;
}
