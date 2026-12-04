import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import type { MouseEvent } from "react";

import {
  LayoutDashboard,
  Ticket,
  Users,
  UserRound,
  Settings,
  Inbox,
  UserCheck,
  CheckCircle,
  Bell,
  ShieldCheck,
  LifeBuoy,
  ChevronRight,
  Building2,
  Check,
  ChevronsUpDown,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";

import { Collapsible, CollapsibleContent } from "@/components/ui/collapsible";
import { useOrganization } from "@/contexts/OrganizationContext";

export default function AppSidebar() {
  const location = useLocation();
  const navigate = useNavigate();

  const {
    organizations,
    activeOrganization,
    activeOrganizationId,
    loading: organizationsLoading,
    switchOrganization,
  } = useOrganization();

  const [organizationMenuOpen, setOrganizationMenuOpen] = useState(false);

  const isTicketsActive = location.pathname.startsWith("/tickets");
  const isTeamActive = location.pathname.startsWith("/team");
  const isSettingsActive = location.pathname.startsWith("/settings");

  const [ticketsOpen, setTicketsOpen] = useState(isTicketsActive);
  const [teamOpen, setTeamOpen] = useState(isTeamActive);
  const [settingsOpen, setSettingsOpen] = useState(isSettingsActive);

  function goTo(path: string) {
    navigate(path);
  }

  function navigateFromLink(
    event: MouseEvent<HTMLAnchorElement>,
    path: string,
  ) {
    event.preventDefault();
    navigate(path);
  }

  return (
    <Sidebar collapsible="icon">
      {/* Header */}
      <SidebarHeader className="border-b">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              tooltip="SupportDesk"
              onClick={() => goTo("/dashboard")}
            >
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-blue-600 text-white">
                <LifeBuoy size={19} />
              </div>

              <span className="text-base font-bold">SupportDesk</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        {/* Organization Switcher */}
        <div className="px-2 pb-2 group-data-[collapsible=icon]:hidden">
          <button
            type="button"
            onClick={() => setOrganizationMenuOpen((previous) => !previous)}
            disabled={organizationsLoading || organizations.length === 0}
            className="flex w-full items-center gap-2 rounded-lg border bg-background p-2 text-left hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
          >
            <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-blue-100 text-blue-700">
              <Building2 size={17} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">Workspace</p>

              <p className="truncate text-sm font-medium">
                {organizationsLoading
                  ? "Loading..."
                  : (activeOrganization?.name ?? "No organization")}
              </p>
            </div>

            <ChevronsUpDown
              size={16}
              className="shrink-0 text-muted-foreground"
            />
          </button>

          {organizationMenuOpen && (
            <div className="mt-2 rounded-lg border bg-background p-1 shadow-md">
              <p className="px-2 py-2 text-xs font-medium text-muted-foreground">
                YOUR ORGANIZATIONS
              </p>

              {organizations.map((organization) => (
                <button
                  key={organization.id}
                  type="button"
                  onClick={() => {
                    switchOrganization(organization.id);
                    setOrganizationMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-accent"
                >
                  <Building2
                    size={16}
                    className="shrink-0 text-muted-foreground"
                  />

                  <span className="min-w-0 flex-1 truncate">
                    {organization.name}
                  </span>

                  {activeOrganizationId === organization.id && (
                    <Check size={16} className="shrink-0 text-green-600" />
                  )}
                </button>
              ))}

              {organizations.length === 0 && !organizationsLoading && (
                <p className="px-2 py-3 text-sm text-muted-foreground">
                  You don't belong to any organization yet.
                </p>
              )}
            </div>
          )}
        </div>
      </SidebarHeader>

      {/* Navigation */}
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>

          <SidebarMenu>
            {/* Dashboard */}
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip="Dashboard"
                isActive={location.pathname === "/dashboard"}
                onClick={() => goTo("/dashboard")}
              >
                <LayoutDashboard />
                <span>Dashboard</span>
              </SidebarMenuButton>
            </SidebarMenuItem>

            {/* Tickets */}
            <Collapsible
              open={ticketsOpen}
              onOpenChange={setTicketsOpen}
              className="group/collapsible"
            >
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip="Tickets"
                  isActive={isTicketsActive}
                  onClick={() => setTicketsOpen((previous) => !previous)}
                >
                  <Ticket />
                  <span>Tickets</span>

                  <ChevronRight
                    className={`ml-auto transition-transform ${
                      ticketsOpen ? "rotate-90" : ""
                    }`}
                  />
                </SidebarMenuButton>

                <CollapsibleContent>
                  <SidebarMenuSub>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        href="/tickets"
                        isActive={location.pathname === "/tickets"}
                        onClick={(event) => navigateFromLink(event, "/tickets")}
                      >
                        <Inbox />
                        <span>All Tickets</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>

                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        href="/tickets/my"
                        isActive={location.pathname === "/tickets/my"}
                        onClick={(event) =>
                          navigateFromLink(event, "/tickets/my")
                        }
                      >
                        <UserCheck />
                        <span>My Tickets</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>

                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        href="/tickets/unassigned"
                        isActive={location.pathname === "/tickets/unassigned"}
                        onClick={(event) =>
                          navigateFromLink(event, "/tickets/unassigned")
                        }
                      >
                        <Ticket />
                        <span>Unassigned</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>

                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        href="/tickets/resolved"
                        isActive={location.pathname === "/tickets/resolved"}
                        onClick={(event) =>
                          navigateFromLink(event, "/tickets/resolved")
                        }
                      >
                        <CheckCircle />
                        <span>Resolved</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  </SidebarMenuSub>
                </CollapsibleContent>
              </SidebarMenuItem>
            </Collapsible>

            {/* Customers */}
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip="Customers"
                isActive={location.pathname === "/customers"}
                onClick={() => goTo("/customers")}
              >
                <Users />
                <span>Customers</span>
              </SidebarMenuButton>
            </SidebarMenuItem>

            {/* Team */}
            <Collapsible
              open={teamOpen}
              onOpenChange={setTeamOpen}
              className="group/collapsible"
            >
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip="Team"
                  isActive={isTeamActive}
                  onClick={() => setTeamOpen((previous) => !previous)}
                >
                  <UserRound />
                  <span>Team</span>

                  <ChevronRight
                    className={`ml-auto transition-transform ${
                      teamOpen ? "rotate-90" : ""
                    }`}
                  />
                </SidebarMenuButton>

                <CollapsibleContent>
                  <SidebarMenuSub>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        href="/team/members"
                        isActive={location.pathname === "/team/members"}
                        onClick={(event) =>
                          navigateFromLink(event, "/team/members")
                        }
                      >
                        <Users />
                        <span>Members</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>

                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        href="/team/roles"
                        isActive={location.pathname === "/team/roles"}
                        onClick={(event) =>
                          navigateFromLink(event, "/team/roles")
                        }
                      >
                        <ShieldCheck />
                        <span>Roles</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  </SidebarMenuSub>
                </CollapsibleContent>
              </SidebarMenuItem>
            </Collapsible>

            {/* Settings */}
            <Collapsible
              open={settingsOpen}
              onOpenChange={setSettingsOpen}
              className="group/collapsible"
            >
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip="Settings"
                  isActive={isSettingsActive}
                  onClick={() => setSettingsOpen((previous) => !previous)}
                >
                  <Settings />
                  <span>Settings</span>

                  <ChevronRight
                    className={`ml-auto transition-transform ${
                      settingsOpen ? "rotate-90" : ""
                    }`}
                  />
                </SidebarMenuButton>

                <CollapsibleContent>
                  <SidebarMenuSub>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        href="/settings/general"
                        isActive={location.pathname === "/settings/general"}
                        onClick={(event) =>
                          navigateFromLink(event, "/settings/general")
                        }
                      >
                        <Settings />
                        <span>General</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>

                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        href="/settings/notifications"
                        isActive={
                          location.pathname === "/settings/notifications"
                        }
                        onClick={(event) =>
                          navigateFromLink(event, "/settings/notifications")
                        }
                      >
                        <Bell />
                        <span>Notifications</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  </SidebarMenuSub>
                </CollapsibleContent>
              </SidebarMenuItem>
            </Collapsible>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      {/* Footer */}
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Support Team">
              <UserRound />
              <span>Support Team</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
