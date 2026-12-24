import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ActionIcon, Badge, Button, Card, Grid, Group, Modal, Select, Stack,
  Text, TextInput, Textarea, Title
} from "@mantine/core";
import { PlusIcon, TrashIcon } from "@radix-ui/react-icons";
import { useAuth } from "../providers/AuthProvider";
import { advanceReminder, completeReminder, createReminder, listReminders, reopenReminder, removeReminder, snoozeReminder, type ReminderInput, type ReminderRecord } from "../lib/reminders";

type Draft = { title: string; notes: string; dueAt: string; frequency: ReminderInput["frequency"]; interval: string; repeatUntil: string };
const blank: Draft = { title: "", notes: "", dueAt: "", frequency: "none", interval: "1", repeatUntil: "" };
const frequencyOptions = [{ value: "none", label: "Never" }, { value: "daily", label: "Daily" }, { value: "weekly", label: "Weekly" }, { value: "monthly", label: "Monthly" }, { value: "yearly", label: "Yearly" }];

function nextDue(item: ReminderRecord) {
  const date = new Date(item.dueAt);
  const interval = Math.max(1, item.interval || 1);
  if (item.frequency === "daily") date.setDate(date.getDate() + interval);
  if (item.frequency === "weekly") date.setDate(date.getDate() + interval * 7);
  if (item.frequency === "monthly") date.setMonth(date.getMonth() + interval);
  if (item.frequency === "yearly") date.setFullYear(date.getFullYear() + interval);
  return date;
}

export function RemindersPage() {
  const { user } = useAuth();
  const uid = user!.uid;
  const client = useQueryClient();
  const queryKey = ["reminders", uid];
  const reminders = useQuery({ queryKey, queryFn: () => listReminders(uid) });
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(blank);
  const [error, setError] = useState("");

  const create = useMutation({
    mutationFn: async () => {
      if (!draft.title.trim() || !draft.dueAt) throw new Error("Enter a reminder title and due date.");
      const due = new Date(draft.dueAt);
      if (Number.isNaN(due.getTime())) throw new Error("Enter a valid due date.");
      const input: ReminderInput = {
        title: draft.title.trim(), notes: draft.notes.trim(), dueAt: due.toISOString(),
        frequency: draft.frequency, interval: Math.max(1, Number(draft.interval) || 1),
        repeatUntil: draft.repeatUntil
      };
      await createReminder(uid, input);
    },
    onSuccess: async () => { await client.invalidateQueries({ queryKey }); setOpen(false); setDraft(blank); },
    onError: cause => setError(cause instanceof Error ? cause.message : "Unable to create reminder.")
  });

  async function finish(item: ReminderRecord) {
    if (item.frequency === "none") await completeReminder(uid, item.id);
    else {
      const next = nextDue(item);
      const until = item.repeatUntil ? new Date(`${item.repeatUntil}T23:59:59`) : null;
      if (until && next > until) await completeReminder(uid, item.id);
      else await advanceReminder(uid, item.id, next.toISOString());
    }
    await client.invalidateQueries({ queryKey });
  }

  async function snooze(item: ReminderRecord) {
    const date = new Date(item.dueAt);
    date.setDate(date.getDate() + 1);
    await snoozeReminder(uid, item.id, date.toISOString());
    await client.invalidateQueries({ queryKey });
  }

  function submit(event: FormEvent) { event.preventDefault(); create.mutate(); }

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="end">
        <Stack gap={4}>
          <Text c="dimmed" size="xs" fw={600} tt="uppercase">Follow-through</Text>
          <Title order={1}>Reminders</Title>
          <Text c="dimmed" size="sm">One-time and recurring reminders in one place.</Text>
        </Stack>
        <Button color="olive" leftSection={<PlusIcon />} onClick={() => { setDraft(blank); setError(""); setOpen(true); }}>Add reminder</Button>
      </Group>

      {reminders.isLoading && <Text c="dimmed" size="sm">Loading reminders…</Text>}
      {reminders.isError && <Text c="red" size="sm">Unable to load reminders.</Text>}

      <Stack gap="sm">
        {(reminders.data ?? []).map(item => (
          <Card key={item.id} withBorder radius="md" padding="lg">
            <Stack gap="md">
              <Group justify="space-between" align="flex-start" wrap="nowrap">
                <Stack gap="xs">
                  <Group gap="xs">
                    <Title order={4}>{item.title}</Title>
                    <Badge color={item.status === "completed" ? "green" : "blue"} variant="light">{item.status}</Badge>
                    {item.frequency !== "none" && <Badge variant="outline" color="gray">{item.frequency}</Badge>}
                  </Group>
                  {item.notes && <Text c="dimmed" size="sm">{item.notes}</Text>}
                  <Text c="dimmed" size="xs">Due {new Date(item.snoozedUntil || item.dueAt).toLocaleString()}</Text>
                </Stack>
                <ActionIcon variant="subtle" color="gray" aria-label="Delete reminder" onClick={() => removeReminder(uid, item.id).then(() => client.invalidateQueries({ queryKey }))}><TrashIcon /></ActionIcon>
              </Group>
              <Group justify="flex-end">
                {item.status === "active" ? (
                  <>
                    <Button size="sm" variant="default" onClick={() => snooze(item)}>Snooze 1 day</Button>
                    <Button size="sm" color="olive" onClick={() => finish(item)}>Complete</Button>
                  </>
                ) : (
                  <Button size="sm" variant="default" onClick={() => reopenReminder(uid, item.id).then(() => client.invalidateQueries({ queryKey }))}>Reopen</Button>
                )}
              </Group>
            </Stack>
          </Card>
        ))}
        {!reminders.isLoading && (reminders.data ?? []).length === 0 && <Card withBorder><Text c="dimmed" size="sm">No reminders yet.</Text></Card>}
      </Stack>

      <Modal opened={open} onClose={() => setOpen(false)} title="New reminder" centered size="lg">
        <form onSubmit={submit}>
          <Stack gap="md">
            <TextInput label="Title" value={draft.title} onChange={event => setDraft({ ...draft, title: event.currentTarget.value })} required />
            <Textarea label="Notes" value={draft.notes} onChange={event => setDraft({ ...draft, notes: event.currentTarget.value })} autosize minRows={2} />
            <TextInput label="Due date and time" type="datetime-local" value={draft.dueAt} onChange={event => setDraft({ ...draft, dueAt: event.currentTarget.value })} required />
            <Select label="Repeat" data={frequencyOptions} value={draft.frequency} onChange={value => value && setDraft({ ...draft, frequency: value as Draft["frequency"] })} />
            {draft.frequency !== "none" && (
              <Grid>
                <Grid.Col span={{ base: 12, sm: 6 }}><TextInput label="Interval" type="number" min={1} value={draft.interval} onChange={event => setDraft({ ...draft, interval: event.currentTarget.value })} /></Grid.Col>
                <Grid.Col span={{ base: 12, sm: 6 }}><TextInput label="Repeat until" type="date" value={draft.repeatUntil} onChange={event => setDraft({ ...draft, repeatUntil: event.currentTarget.value })} /></Grid.Col>
              </Grid>
            )}
            {error && <Text c="red" size="sm">{error}</Text>}
            <Group justify="flex-end">
              <Button variant="default" type="button" onClick={() => setOpen(false)}>Cancel</Button>
              <Button color="olive" type="submit" loading={create.isPending}>Save reminder</Button>
            </Group>
          </Stack>
        </form>
      </Modal>
    </Stack>
  );
}
