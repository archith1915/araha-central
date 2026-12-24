import { useQuery } from "@tanstack/react-query";
import { Badge, Card, Grid, Group, Skeleton, Stack, Text, Title } from "@mantine/core";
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

  const openTasks = tasks.data?.filter((item) => item.status !== "completed") ?? [];
  const activeReminders = reminders.data?.filter((item) => item.status === "active") ?? [];
  const today = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  const metrics = [
    { label: "Open tasks", value: tasks.isLoading ? null : openTasks.length, detail: "Items still in progress" },
    { label: "Calendar events", value: events.isLoading ? null : events.data?.length ?? 0, detail: "Events in your calendar" },
    { label: "Active reminders", value: reminders.isLoading ? null : activeReminders.length, detail: "Things to keep in view" }
  ];

  return (
    <Stack gap="sm">
      <Stack gap={2}>
        <Text c="dimmed" size="xs" fw={500}>{today}</Text>
        <Title order={3} fw={500}>Overview</Title>
      </Stack>

      {(tasks.isError || events.isError || reminders.isError) && (
        <Card withBorder>
          <Text c="red" size="sm">Some workspace data could not be loaded. Check your connection and try again.</Text>
        </Card>
      )}

      <Grid>
        {metrics.map((metric) => (
          <Grid.Col key={metric.label} span={{ base: 12, sm: 4 }}>
            <Card withBorder radius="md" padding="md">
              <Stack gap="sm">
                <Text c="dimmed" size="sm">{metric.label}</Text>
                {metric.value === null ? <Skeleton height={34} width={54} /> : <Title order={2}>{metric.value}</Title>}
                <Text c="dimmed" size="xs">{metric.detail}</Text>
              </Stack>
            </Card>
          </Grid.Col>
        ))}
      </Grid>

      <Grid>
        <Grid.Col span={{ base: 12, md: 6 }}>
          <Card withBorder radius="md" padding="md" h="100%">
            <Stack gap="sm">
              <Group justify="space-between">
                <Title order={4}>Tasks to focus on</Title>
                <Badge color="olive" variant="light">{tasks.isLoading ? "Loading" : openTasks.length}</Badge>
              </Group>
              {tasks.isLoading && <Skeleton height={22} />}
              {openTasks.slice(0, 6).map((item) => (
                <Group key={item.id} justify="space-between">
                  <Text size="sm">{item.title}</Text>
                  <Text c="dimmed" size="xs" tt="capitalize">{item.priority}</Text>
                </Group>
              ))}
              {!tasks.isLoading && openTasks.length === 0 && <Text c="dimmed" size="sm">Nothing outstanding. You're all caught up.</Text>}
            </Stack>
          </Card>
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 6 }}>
          <Card withBorder radius="md" padding="md" h="100%">
            <Stack gap="sm">
              <Group justify="space-between">
                <Title order={4}>Upcoming reminders</Title>
                <Badge color="olive" variant="light">{reminders.isLoading ? "Loading" : activeReminders.length}</Badge>
              </Group>
              {reminders.isLoading && <Skeleton height={22} />}
              {activeReminders.slice(0, 6).map((item) => (
                <Group key={item.id} justify="space-between">
                  <Text size="sm">{item.title}</Text>
                  <Text c="dimmed" size="xs">{item.dueAt}</Text>
                </Group>
              ))}
              {!reminders.isLoading && activeReminders.length === 0 && <Text c="dimmed" size="sm">No active reminders right now.</Text>}
            </Stack>
          </Card>
        </Grid.Col>
      </Grid>
    </Stack>
  );
}
