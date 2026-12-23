import { useQuery } from "@tanstack/react-query";
import { Card, Flex, Grid, Heading, Text } from "@radix-ui/themes";
import { useAuth } from "../providers/AuthProvider";
import { listTasks } from "../lib/tasks";
import { listCalendarEvents } from "../lib/calendar";
import { listReminders } from "../lib/reminders";

export function Dashboard() {
  const { user } = useAuth();
  const uid = user!.uid;
  const tasks = useQuery({ queryKey: ["tasks", uid], queryFn: () => listTasks(uid) });
  const events = useQuery({ queryKey: ["calendar", uid], queryFn: () => listCalendarEvents(uid) });
  const reminders = useQuery({ queryKey: ["reminders", uid], queryFn: () => listReminders(uid) });
  const pendingTasks = tasks.data?.filter(item => item.status !== "completed").length ?? 0;
  const activeReminders = reminders.data?.filter(item => item.status === "active").length ?? 0;
  return <Flex direction="column" gap="5">
    <Flex direction="column" gap="1"><Text color="gray" size="2">YOUR OVERVIEW</Text><Heading size="8" weight="medium">Good to have you here.</Heading><Text color="gray">A clear view of what needs your attention.</Text></Flex>
    <Grid columns={{ initial: "1", sm: "3" }} gap="3">
      <Card size="3"><Flex direction="column" gap="2"><Text color="gray" size="2">Open tasks</Text><Heading size="8">{tasks.isLoading ? "—" : pendingTasks}</Heading></Flex></Card>
      <Card size="3"><Flex direction="column" gap="2"><Text color="gray" size="2">Calendar events</Text><Heading size="8">{events.isLoading ? "—" : events.data?.length ?? 0}</Heading></Flex></Card>
      <Card size="3"><Flex direction="column" gap="2"><Text color="gray" size="2">Active reminders</Text><Heading size="8">{reminders.isLoading ? "—" : activeReminders}</Heading></Flex></Card>
    </Grid>
    {(tasks.isError || events.isError || reminders.isError) && <Text color="red" size="2">Some workspace data could not be loaded. Check your connection and try again.</Text>}
    <Grid columns={{ initial: "1", md: "2" }} gap="3">
      <Card size="3"><Flex direction="column" gap="2"><Heading size="4">Tasks to focus on</Heading>{(tasks.data ?? []).filter(item => item.status !== "completed").slice(0,5).map(item => <Flex key={item.id} justify="between" align="center"><Text>{item.title}</Text><Text size="1" color="gray">{item.priority}</Text></Flex>)}{!tasks.isLoading && pendingTasks === 0 && <Text color="gray" size="2">No open tasks.</Text>}</Flex></Card>
      <Card size="3"><Flex direction="column" gap="2"><Heading size="4">Upcoming reminders</Heading>{(reminders.data ?? []).filter(item => item.status === "active").slice(0,5).map(item => <Flex key={item.id} justify="between" align="center"><Text>{item.title}</Text><Text size="1" color="gray">{item.dueAt}</Text></Flex>)}{!reminders.isLoading && activeReminders === 0 && <Text color="gray" size="2">No active reminders.</Text>}</Flex></Card>
    </Grid>
  </Flex>;
}
