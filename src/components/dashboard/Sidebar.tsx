import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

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

export default function AppSidebar() {
  const location = useLocation();
  const navigate = useNavigate();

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
    event: React.MouseEvent<HTMLAnchorElement>,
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
                  onClick={() => setTicketsOpen((prev) => !prev)}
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
                        onClick={(e) => navigateFromLink(e, "/tickets")}
                      >
                        <Inbox />
                        <span>All Tickets</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>

                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        href="/tickets/my"
                        isActive={location.pathname === "/tickets/my"}
                        onClick={(e) => navigateFromLink(e, "/tickets/my")}
                      >
                        <UserCheck />
                        <span>My Tickets</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>

                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        href="/tickets/unassigned"
                        isActive={location.pathname === "/tickets/unassigned"}
                        onClick={(e) =>
                          navigateFromLink(e, "/tickets/unassigned")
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
                        onClick={(e) =>
                          navigateFromLink(e, "/tickets/resolved")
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
                  onClick={() => setTeamOpen((prev) => !prev)}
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
                        onClick={(e) => navigateFromLink(e, "/team/members")}
                      >
                        <Users />
                        <span>Members</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>

                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        href="/team/roles"
                        isActive={location.pathname === "/team/roles"}
                        onClick={(e) => navigateFromLink(e, "/team/roles")}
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
                  onClick={() => setSettingsOpen((prev) => !prev)}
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
                        onClick={(e) =>
                          navigateFromLink(e, "/settings/general")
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
                        onClick={(e) =>
                          navigateFromLink(e, "/settings/notifications")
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
