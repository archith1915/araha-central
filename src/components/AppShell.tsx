import { useState } from "react";
import { Avatar, Box, Button, Container, Flex, Heading, Separator, Text } from "@radix-ui/themes";
import {
  BellIcon,
  CalendarIcon,
  CheckCircledIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DashboardIcon,
  ExitIcon,
  FileTextIcon,
  GearIcon,
  LayersIcon,
  ReaderIcon
} from "@radix-ui/react-icons";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../providers/AuthProvider";

const navigationGroups = [
  {
    label: "WORKSPACE",
    items: [
      { label: "Overview", path: "/", icon: DashboardIcon },
      { label: "Tasks", path: "/tasks", icon: CheckCircledIcon },
      { label: "Calendar", path: "/calendar", icon: CalendarIcon },
      { label: "Reminders", path: "/reminders", icon: BellIcon }
    ]
  },
  {
    label: "PERSONAL",
    items: [
      { label: "Notes", path: "/notes", icon: FileTextIcon },
      { label: "Journal", path: "/journal", icon: ReaderIcon }
    ]
  },
  {
    label: "ASSETS",
    items: [
      { label: "Subscriptions", path: "/subscriptions", icon: LayersIcon },
      { label: "Warranties", path: "/warranties", icon: ReaderIcon },
      { label: "Custom pages", path: "/pages", icon: LayersIcon }
    ]
  }
];

const pageTitles: Record<string, string> = {
  "/": "Overview",
  "/tasks": "Tasks",
  "/calendar": "Calendar",
  "/reminders": "Reminders",
  "/notifications": "Notifications",
  "/notes": "Notes",
  "/journal": "Journal",
  "/subscriptions": "Subscriptions",
  "/warranties": "Warranties",
  "/pages": "Custom pages",
  "/email": "Email",
  "/settings": "Settings"
};

export function AppShell() {
  const { user, signOutUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const expanded = hovered || pinned;
  const pageTitle = pageTitles[location.pathname] ?? "Araha Central";

  const isActive = (path: string) =>
    path === "/" ? location.pathname === "/" : location.pathname.startsWith(path);

  return (
    <Flex minHeight="100vh" gap="0">
      <Box
        display={{ initial: "none", md: "block" }}
        minHeight="100vh"
        width={expanded ? "256px" : "76px"}
        minWidth={expanded ? "256px" : "76px"}
        p="3"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <Flex direction="column" minHeight="calc(100vh - 24px)" gap="4">
          <Flex align="center" justify={expanded ? "between" : "center"} gap="2" py="2">
            <Flex align="center" gap="3" minWidth="0">
              <Avatar fallback="A" radius="large" color="green" size="3" />
              {expanded ? (
                <Box>
                  <Heading size="3" weight="medium">Araha Central</Heading>
                  <Text size="1" color="gray">Personal workspace</Text>
                </Box>
              ) : null}
            </Flex>
            <Button
              size="1"
              variant="ghost"
              color="gray"
              aria-label={expanded ? (pinned ? "Unpin sidebar" : "Keep sidebar expanded") : "Expand sidebar"}
              onClick={() => setPinned(!pinned)}
            >
              {expanded ? (pinned ? <ChevronLeftIcon /> : <ChevronRightIcon />) : <ChevronRightIcon />}
            </Button>
          </Flex>

          <Separator size="4" />

          <Flex direction="column" gap="5">
            {navigationGroups.map((group) => (
              <Flex key={group.label} direction="column" gap="2">
                {expanded ? (
                  <Text size="1" weight="medium" color="gray">{group.label}</Text>
                ) : null}
                <Flex direction="column" gap="1">
                  {group.items.map(({ label, path, icon: Icon }) => {
                    const active = isActive(path);
                    return (
                      <Button
                        key={path}
                        size="3"
                        variant={active ? "soft" : "ghost"}
                        color={active ? "green" : "gray"}
                        aria-label={label}
                        onClick={() => navigate(path)}
                      >
                        <Flex align="center" justify={expanded ? "start" : "center"} gap="3" width="100%">
                          <Icon width="17" height="17" />
                          {expanded ? <Text size="2" weight={active ? "medium" : "regular"}>{label}</Text> : null}
                        </Flex>
                      </Button>
                    );
                  })}
                </Flex>
              </Flex>
            ))}
          </Flex>

          <Box flexGrow="1" />

          <Separator size="4" />
          <Flex direction="column" gap="1">
            <Button
              size="3"
              variant={location.pathname === "/notifications" ? "soft" : "ghost"}
              color={location.pathname === "/notifications" ? "green" : "gray"}
              aria-label="Notifications"
              onClick={() => navigate("/notifications")}
            >
              <Flex align="center" justify={expanded ? "start" : "center"} gap="3" width="100%">
                <BellIcon width="17" height="17" />
                {expanded ? <Text size="2">Notifications</Text> : null}
              </Flex>
            </Button>
            <Button
              size="3"
              variant={location.pathname === "/settings" ? "soft" : "ghost"}
              color={location.pathname === "/settings" ? "green" : "gray"}
              aria-label="Settings"
              onClick={() => navigate("/settings")}
            >
              <Flex align="center" justify={expanded ? "start" : "center"} gap="3" width="100%">
                <GearIcon width="17" height="17" />
                {expanded ? <Text size="2">Settings</Text> : null}
              </Flex>
            </Button>
          </Flex>

          <Separator size="4" />
          <Flex align="center" gap="2" justify={expanded ? "between" : "center"}>
            <Flex align="center" gap="2" minWidth="0">
              <Avatar fallback={user?.email?.slice(0, 1).toUpperCase() ?? "A"} radius="full" color="gray" />
              {expanded ? (
                <Box minWidth="0">
                  <Text size="2" weight="medium" truncate>{user?.email ?? "Account"}</Text>
                  <Text size="1" color="gray">Personal account</Text>
                </Box>
              ) : null}
            </Flex>
            {expanded ? (
              <Button size="2" variant="ghost" color="gray" aria-label="Sign out" onClick={() => void signOutUser()}>
                <ExitIcon />
              </Button>
            ) : null}
          </Flex>
          {!expanded ? (
            <Button size="2" variant="ghost" color="gray" aria-label="Sign out" onClick={() => void signOutUser()}>
              <ExitIcon />
            </Button>
          ) : null}
        </Flex>
      </Box>

      <Box display={{ initial: "none", md: "block" }}><Separator orientation="vertical" size="4" /></Box>

      <Flex direction="column" flexGrow="1" minWidth="0">
        <Box py="4" px="6">
          <Container size="4">
            <Flex align="center" justify="between">
              <Box>
                <Text size="1" color="gray">ARAHA CENTRAL</Text>
                <Heading size="5" weight="medium">{pageTitle}</Heading>
              </Box>
              <Text size="2" color="gray">Private by design</Text>
            </Flex>
          </Container>
        </Box>
        <Separator size="4" />
        <Box flexGrow="1" px="6" pt="6" pb={{ initial: "8", md: "6" }}>
          <Container size="4">
            <Outlet />
          </Container>
        </Box>
      </Flex>
      <Box position="fixed" bottom="0" left="0" right="0" p="2" display={{ initial: "block", md: "none" }}>
        <Flex justify="between" gap="1">
          {[
            { label: "Home", path: "/", icon: DashboardIcon },
            { label: "Tasks", path: "/tasks", icon: CheckCircledIcon },
            { label: "Calendar", path: "/calendar", icon: CalendarIcon },
            { label: "Reminders", path: "/reminders", icon: BellIcon },
            { label: "Settings", path: "/settings", icon: GearIcon }
          ].map(({ label, path, icon: Icon }) => (
            <Box key={path} flexGrow="1">
              <Flex direction="column">
                <Button
                  size="2"
                  variant={isActive(path) ? "soft" : "ghost"}
                  color={isActive(path) ? "green" : "gray"}
                  onClick={() => navigate(path)}
                  aria-label={label}
                >
                  <Flex direction="column" align="center" gap="1">
                    <Icon width="17" height="17" />
                    <Text size="1">{label}</Text>
                  </Flex>
                </Button>
              </Flex>
            </Box>
          ))}
        </Flex>
      </Box>
    </Flex>
  );
}
