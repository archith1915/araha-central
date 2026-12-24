import { useState } from "react";
import {
  ActionIcon,
  AppShell as MantineAppShell,
  Avatar,
  Burger,
  Container,
  Divider,
  Group,
  NavLink,
  Stack,
  Text,
  Title,
  Tooltip
} from "@mantine/core";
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
    label: "Workspace",
    items: [
      { label: "Overview", path: "/", icon: DashboardIcon },
      { label: "Tasks", path: "/tasks", icon: CheckCircledIcon },
      { label: "Calendar", path: "/calendar", icon: CalendarIcon },
      { label: "Reminders", path: "/reminders", icon: BellIcon }
    ]
  },
  {
    label: "Personal",
    items: [
      { label: "Notes", path: "/notes", icon: FileTextIcon },
      { label: "Journal", path: "/journal", icon: ReaderIcon }
    ]
  },
  {
    label: "Assets",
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
  const [mobileOpened, setMobileOpened] = useState(false);
  const expanded = hovered || pinned;
  const pageTitle = pageTitles[location.pathname] ?? "Araha Central";

  const isActive = (path: string) =>
    path === "/" ? location.pathname === "/" : location.pathname.startsWith(path);

  const renderLink = (item: { label: string; path: string; icon: typeof DashboardIcon }, compact = false) => {
    const Icon = item.icon;
    const active = isActive(item.path);
    const link = (
      <NavLink
        key={item.path}
        label={compact ? undefined : item.label}
        leftSection={<Icon width="18" height="18" />}
        active={active}
        variant="light"
        color="olive"
        aria-label={item.label}
        onClick={() => {
          navigate(item.path);
          setMobileOpened(false);
        }}
      />
    );
    return compact ? <Tooltip key={item.path} label={item.label} position="right">{link}</Tooltip> : link;
  };

  return (
    <MantineAppShell
      padding="lg"
      header={{ height: 72 }}
      navbar={{
        width: expanded ? 264 : 76,
        breakpoint: "sm",
        collapsed: { mobile: !mobileOpened }
      }}
      footer={{ height: 68, collapsed: { desktop: true } }}
    >
      <MantineAppShell.Header>
        <Container size="xl" h="100%">
          <Group h="100%" justify="space-between">
            <Group gap="sm">
              <Burger
                opened={mobileOpened}
                onClick={() => setMobileOpened((value) => !value)}
                hiddenFrom="sm"
                size="sm"
                aria-label="Toggle navigation"
              />
              <Avatar radius="md" color="olive" size="md">A</Avatar>
              <Stack gap={0}>
                <Text fw={600} size="sm">Araha Central</Text>
                <Text c="dimmed" size="xs" visibleFrom="sm">{pageTitle}</Text>
              </Stack>
            </Group>
            <Group gap="sm">
              <Text c="dimmed" size="xs" visibleFrom="sm">Private by design</Text>
              <Avatar radius="xl" size="sm" color="gray">
                {user?.email?.slice(0, 1).toUpperCase() ?? "A"}
              </Avatar>
            </Group>
          </Group>
        </Container>
      </MantineAppShell.Header>

      <MantineAppShell.Navbar
        p="sm"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <MantineAppShell.Section>
          <Group justify={expanded ? "space-between" : "center"} mb="md">
            {expanded && <Stack gap={0}><Text fw={600} size="sm">Navigation</Text><Text c="dimmed" size="xs">Your workspace</Text></Stack>}
            <Tooltip label={pinned ? "Unpin sidebar" : "Pin sidebar"}>
              <ActionIcon
                variant="subtle"
                color="gray"
                aria-label={pinned ? "Unpin sidebar" : "Pin sidebar"}
                onClick={() => setPinned((value) => !value)}
              >
                {pinned ? <ChevronLeftIcon /> : <ChevronRightIcon />}
              </ActionIcon>
            </Tooltip>
          </Group>
          <Divider mb="md" />
        </MantineAppShell.Section>

        <MantineAppShell.Section grow>
          <Stack gap="md">
            {navigationGroups.map((group) => (
              <Stack key={group.label} gap={4}>
                {expanded && <Text c="dimmed" size="xs" fw={600} tt="uppercase">{group.label}</Text>}
                <Stack gap={2}>
                  {group.items.map((item) => renderLink(item, !expanded))}
                </Stack>
              </Stack>
            ))}
          </Stack>
        </MantineAppShell.Section>

        <MantineAppShell.Section>
          <Divider my="sm" />
          <Stack gap={2}>
            {renderLink({ label: "Notifications", path: "/notifications", icon: BellIcon }, !expanded)}
            {renderLink({ label: "Settings", path: "/settings", icon: GearIcon }, !expanded)}
          </Stack>
          <Divider my="sm" />
          <Group justify={expanded ? "space-between" : "center"} wrap="nowrap">
            {expanded && <Stack gap={0} style={{ minWidth: 0 }}><Text size="xs" fw={500} truncate>{user?.email ?? "Account"}</Text><Text c="dimmed" size="xs">Personal account</Text></Stack>}
            <Tooltip label="Sign out">
              <ActionIcon variant="subtle" color="gray" aria-label="Sign out" onClick={() => void signOutUser()}>
                <ExitIcon />
              </ActionIcon>
            </Tooltip>
          </Group>
        </MantineAppShell.Section>
      </MantineAppShell.Navbar>

      <MantineAppShell.Main>
        <Container size="xl">
          <Stack gap="xl">
            <Group justify="space-between" align="end">
              <Stack gap={2}>
                <Text c="dimmed" size="xs" fw={600} tt="uppercase">Araha Central</Text>
                <Title order={2} fw={600}>{pageTitle}</Title>
              </Stack>
              <Text c="dimmed" size="xs" visibleFrom="sm">Your personal workspace</Text>
            </Group>
            <Outlet />
          </Stack>
        </Container>
      </MantineAppShell.Main>

      <MantineAppShell.Footer p="xs">
        <Group grow gap={4} h="100%">
          {[
            { label: "Home", path: "/", icon: DashboardIcon },
            { label: "Tasks", path: "/tasks", icon: CheckCircledIcon },
            { label: "Calendar", path: "/calendar", icon: CalendarIcon },
            { label: "Reminders", path: "/reminders", icon: BellIcon },
            { label: "Settings", path: "/settings", icon: GearIcon }
          ].map((item) => renderLink(item))}
        </Group>
      </MantineAppShell.Footer>
    </MantineAppShell>
  );
}
