import { ShieldCheck } from "lucide-react";

const roles = [
  {
    name: "Owner",
    description: "Full organization control",
    permissions: [
      "View all organization tickets",
      "Create tickets",
      "Assign and update tickets",
      "Manage organization members",
      "Remove members",
      "Manage organization settings",
    ],
  },
  {
    name: "Admin",
    description: "Manage daily support operations",
    permissions: [
      "View all organization tickets",
      "Create tickets",
      "Assign and update tickets",
      "Add agents and customers",
      "Remove agents and customers",
      "Cannot remove owners or other admins",
    ],
  },
  {
    name: "Agent",
    description: "Handle assigned support tickets",
    permissions: [
      "View assigned tickets",
      "Create tickets",
      "Update assigned tickets",
      "Cannot manage organization members",
      "Cannot manage organization settings",
    ],
  },
  {
    name: "Customer",
    description: "Submit and track support requests",
    permissions: [
      "Create support tickets",
      "View own tickets",
      "Cannot update tickets directly",
      "Cannot manage organization members",
      "Cannot access organization settings",
    ],
  },
];

export default function Roles() {
  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-semibold">Roles & Permissions</h1>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Understand what each organization role can access and manage.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {roles.map((role) => (
          <div key={role.name} className="rounded-xl border bg-card p-5">
            <h2 className="text-lg font-semibold">{role.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {role.description}
            </p>

            <div className="mt-4 space-y-3">
              {role.permissions.map((permission) => (
                <div
                  key={permission}
                  className="flex items-start gap-2 text-sm"
                >
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                  <span>{permission}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
