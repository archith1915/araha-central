import { useQuery } from "@tanstack/react-query";
import { Badge, Card, Flex, Grid, Heading, Text } from "@radix-ui/themes";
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

  return (
    <Flex direction="column" gap="5">
      <Flex direction="column" gap="1">
        <Text color="gray" size="2" weight="medium">YOUR WORKSPACE · {today.toUpperCase()}</Text>
        <Heading size="8" weight="medium">A little more clarity.</Heading>
        <Text color="gray">Your priorities, schedule, and things worth remembering — together.</Text>
      </Flex>

      {(tasks.isError || events.isError || reminders.isError) ? (
        <Card size="2" variant="surface">
          <Text color="red" size="2">Some workspace data could not be loaded. Check your connection and try again.</Text>
        </Card>
      ) : null}

      <Grid columns={{ initial: "1", sm: "3" }} gap="3">
        <Card size="3" variant="surface">
          <Flex direction="column" gap="2">
            <Text color="gray" size="2">Open tasks</Text>
            <Heading size="8" weight="medium">{tasks.isLoading ? "—" : openTasks.length}</Heading>
            <Text color="gray" size="1">Items still in progress</Text>
          </Flex>
        </Card>
        <Card size="3" variant="surface">
          <Flex direction="column" gap="2">
            <Text color="gray" size="2">Calendar events</Text>
            <Heading size="8" weight="medium">{events.isLoading ? "—" : events.data?.length ?? 0}</Heading>
            <Text color="gray" size="1">Events in your calendar</Text>
          </Flex>
        </Card>
        <Card size="3" variant="surface">
          <Flex direction="column" gap="2">
            <Text color="gray" size="2">Active reminders</Text>
            <Heading size="8" weight="medium">{reminders.isLoading ? "—" : activeReminders.length}</Heading>
            <Text color="gray" size="1">Things to keep in view</Text>
          </Flex>
        </Card>
      </Grid>

      <Grid columns={{ initial: "1", md: "2" }} gap="3">
        <Card size="3" variant="surface">
          <Flex direction="column" gap="3">
            <Flex align="center" justify="between">
              <Heading size="4" weight="medium">Tasks to focus on</Heading>
              <Badge color="olive" variant="soft">{tasks.isLoading ? "Loading" : openTasks.length}</Badge>
            </Flex>
            {openTasks.slice(0, 6).map((item) => (
              <Flex key={item.id} align="center" justify="between" gap="3">
                <Text size="2">{item.title}</Text>
                <Text size="1" color="gray">{item.priority}</Text>
              </Flex>
            ))}
            {!tasks.isLoading && openTasks.length === 0 ? <Text color="gray" size="2">Nothing outstanding. You're all caught up.</Text> : null}
          </Flex>
        </Card>

        <Card size="3" variant="surface">
          <Flex direction="column" gap="3">
            <Flex align="center" justify="between">
              <Heading size="4" weight="medium">Upcoming reminders</Heading>
              <Badge color="olive" variant="soft">{reminders.isLoading ? "Loading" : activeReminders.length}</Badge>
            </Flex>
            {activeReminders.slice(0, 6).map((item) => (
              <Flex key={item.id} align="center" justify="between" gap="3">
                <Text size="2">{item.title}</Text>
                <Text size="1" color="gray">{item.dueAt}</Text>
              </Flex>
            ))}
            {!reminders.isLoading && activeReminders.length === 0 ? <Text color="gray" size="2">No active reminders right now.</Text> : null}
          </Flex>
        </Card>
      </Grid>
    </Flex>
  );
}
