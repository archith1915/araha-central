import { Avatar, Box, Button, Container, Flex, Heading, Separator, Text } from "@radix-ui/themes";
import { BellIcon, CalendarIcon, CheckCircledIcon, DashboardIcon, ExitIcon, FileTextIcon, GearIcon, LayersIcon, NotebookIcon, ReaderIcon } from "@radix-ui/react-icons";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../providers/AuthProvider";

const navigation = [
  { label: "Overview", path: "/", icon: DashboardIcon },
  { label: "Tasks", path: "/tasks", icon: CheckCircledIcon },
  { label: "Calendar", path: "/calendar", icon: CalendarIcon },
  { label: "Reminders", path: "/reminders", icon: BellIcon },
  { label: "Notes", path: "/notes", icon: FileTextIcon },
  { label: "Journal", path: "/journal", icon: NotebookIcon },
  { label: "Subscriptions", path: "/subscriptions", icon: LayersIcon },
  { label: "Warranties", path: "/warranties", icon: ReaderIcon },
  { label: "Custom pages", path: "/pages", icon: LayersIcon }
];

export function AppShell() {
  const { user, signOutUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <Box minHeight="100vh">
      <Container size="4" py="4">
        <Flex align="center" justify="between" gap="3" wrap="wrap">
          <Flex align="center" gap="3">
            <Avatar fallback="A" radius="large" color="olive" />
            <Box><Heading size="4" weight="medium">Araha Central</Heading><Text size="1" color="gray">Your personal workspace</Text></Box>
          </Flex>
          <Flex align="center" gap="2">
            <Text size="2" color="gray">{user?.email}</Text>
            <Button variant="soft" color="gray" onClick={() => navigate("/settings")}><GearIcon /> Settings</Button>
            <Button variant="ghost" color="gray" onClick={() => void signOutUser()}><ExitIcon /> Sign out</Button>
          </Flex>
        </Flex>
        <Separator my="4" size="4" />
        <Flex gap="2" wrap="wrap" align="center">
          {navigation.map(({ label, path, icon: Icon }) => {
            const active = path === "/" ? location.pathname === "/" : location.pathname.startsWith(path);
            return <Button key={path} size="2" variant={active ? "solid" : "ghost"} color={active ? "olive" : "gray"} onClick={() => navigate(path)}><Icon /> {label}</Button>;
          })}
          <Button size="2" variant={location.pathname === "/notifications" ? "solid" : "ghost"} color={location.pathname === "/notifications" ? "olive" : "gray"} onClick={() => navigate("/notifications")}><BellIcon /> Notifications</Button>
        </Flex>
        <Separator my="4" size="4" />
        <Box py="2"><Outlet /></Box>
        <Separator my="5" size="4" />
        <Text size="1" color="gray">Araha Central · Private by design</Text>
      </Container>
    </Box>
  );
}
