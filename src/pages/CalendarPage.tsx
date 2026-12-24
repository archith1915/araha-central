import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ActionIcon, Badge, Button, Card, Grid, Group, Modal, Select, Stack, Text,
  TextInput, Textarea, Title
} from "@mantine/core";
import { PlusIcon, TrashIcon } from "@radix-ui/react-icons";
import { useAuth } from "../providers/AuthProvider";
import { createCalendarEvent, deleteCalendarEvent, listCalendarEvents, type CalendarEventInput, type CalendarEvent } from "../lib/calendar";

type Draft = { title: string; description: string; location: string; startAt: string; endAt: string; frequency: "none" | "daily" | "weekly" | "monthly" | "yearly"; interval: string; until: string };
type EventOccurrence = CalendarEvent & { sourceId: string };
const blank: Draft = { title: "", description: "", location: "", startAt: "", endAt: "", frequency: "none", interval: "1", until: "" };
const frequencyOptions = [{ value: "none", label: "Does not repeat" }, { value: "daily", label: "Daily" }, { value: "weekly", label: "Weekly" }, { value: "monthly", label: "Monthly" }, { value: "yearly", label: "Yearly" }];

function nextDate(date: Date, frequency: "daily" | "weekly" | "monthly" | "yearly", interval: number) {
  const next = new Date(date);
  if (frequency === "daily") next.setDate(next.getDate() + interval);
  if (frequency === "weekly") next.setDate(next.getDate() + interval * 7);
  if (frequency === "monthly") next.setMonth(next.getMonth() + interval);
  if (frequency === "yearly") next.setFullYear(next.getFullYear() + interval);
  return next;
}

function expandMonth(events: CalendarEvent[], month: Date): EventOccurrence[] {
  const from = new Date(month.getFullYear(), month.getMonth(), 1);
  const to = new Date(month.getFullYear(), month.getMonth() + 1, 1);
  const occurrences: EventOccurrence[] = [];
  for (const event of events) {
    const original = new Date(event.startAt);
    const duration = Math.max(0, new Date(event.endAt).getTime() - original.getTime());
    if (!event.recurrence) {
      if (original >= from && original < to) occurrences.push({ ...event, sourceId: event.id });
      continue;
    }
    const rule = event.recurrence;
    const until = rule.until ? new Date(`${rule.until}T23:59:59`) : null;
    let cursor = original;
    let guard = 0;
    while (cursor < from && guard++ < 10000) cursor = nextDate(cursor, rule.frequency, Math.max(1, rule.interval));
    while (cursor < to && (!until || cursor <= until) && guard++ < 10000) {
      if (cursor >= from) occurrences.push({ ...event, id: `${event.id}-${cursor.getTime()}`, sourceId: event.id, startAt: cursor.toISOString(), endAt: new Date(cursor.getTime() + duration).toISOString() });
      cursor = nextDate(cursor, rule.frequency, Math.max(1, rule.interval));
    }
  }
  return occurrences.sort((a, b) => a.startAt.localeCompare(b.startAt));
}

export function CalendarPage() {
  const { user } = useAuth();
  const uid = user!.uid;
  const client = useQueryClient();
  const queryKey = ["calendar", uid];
  const events = useQuery({ queryKey, queryFn: () => listCalendarEvents(uid) });
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<EventOccurrence | null>(null);
  const [draft, setDraft] = useState(blank);
  const [error, setError] = useState("");
  const [month, setMonth] = useState(() => new Date());

  const create = useMutation({
    mutationFn: async () => {
      if (!draft.title.trim() || !draft.startAt) throw new Error("Enter an event title and start date.");
      const recurrence = draft.frequency === "none" ? null : { frequency: draft.frequency, interval: Math.max(1, Number(draft.interval) || 1), until: draft.until || null };
      const start = new Date(draft.startAt);
      const end = draft.endAt ? new Date(draft.endAt) : start;
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) throw new Error("Check the event date and time.");
      const input: CalendarEventInput = { title: draft.title.trim(), description: draft.description.trim(), location: draft.location.trim(), startAt: start.toISOString(), endAt: end.toISOString(), allDay: false, recurrence };
      await createCalendarEvent(uid, input);
    },
    onSuccess: async () => { await client.invalidateQueries({ queryKey }); setOpen(false); setDraft(blank); },
    onError: cause => setError(cause instanceof Error ? cause.message : "Unable to create event.")
  });

  const monthEvents = useMemo(() => expandMonth(events.data ?? [], month), [events.data, month]);
  const monthLabel = month.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  function submit(event: FormEvent) { event.preventDefault(); create.mutate(); }

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="end">
        <Stack gap={4}>
          <Text c="dimmed" size="xs" fw={600} tt="uppercase">Time & planning</Text>
          <Title order={1}>Calendar</Title>
          <Text c="dimmed" size="sm">Your internal calendar and recurring events.</Text>
        </Stack>
        <Button color="olive" leftSection={<PlusIcon />} onClick={() => { setDraft(blank); setError(""); setOpen(true); }}>Add event</Button>
      </Group>

      <Card withBorder radius="md" padding="md">
        <Group justify="space-between">
          <Button variant="default" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>Previous</Button>
          <Title order={3}>{monthLabel}</Title>
          <Button variant="default" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>Next</Button>
        </Group>
      </Card>

      {events.isLoading && <Text c="dimmed" size="sm">Loading calendar…</Text>}
      {events.isError && <Text c="red" size="sm">Unable to load calendar events.</Text>}
      <Stack gap="sm">
        {monthEvents.map(event => (
          <Card key={event.id} withBorder radius="md" padding="lg">
            <Group justify="space-between" align="flex-start" wrap="nowrap">
              <Stack gap="xs" style={{ flex: 1 }}>
                <Button variant="subtle" color="dark" justify="flex-start" px={0} onClick={() => setSelected(event)}>{event.title}</Button>
                <Text c="dimmed" size="sm">{new Date(event.startAt).toLocaleString()}</Text>
                {event.recurrence && <Badge color="blue" variant="light">Repeats {event.recurrence.frequency}</Badge>}
                {event.location && <Text size="sm">{event.location}</Text>}
                {event.description && <Text c="dimmed" size="sm">{event.description}</Text>}
              </Stack>
              <ActionIcon color="gray" variant="subtle" aria-label="Delete event" onClick={() => deleteCalendarEvent(uid, event.sourceId).then(() => client.invalidateQueries({ queryKey }))}><TrashIcon /></ActionIcon>
            </Group>
          </Card>
        ))}
        {!events.isLoading && monthEvents.length === 0 && <Card withBorder><Text c="dimmed" size="sm">No events for this month.</Text></Card>}
      </Stack>

      <Modal opened={open} onClose={() => setOpen(false)} title="New event" centered size="lg">
        <form onSubmit={submit}>
          <Stack gap="md">
            <TextInput label="Title" value={draft.title} onChange={event => setDraft({ ...draft, title: event.currentTarget.value })} required />
            <Textarea label="Description" value={draft.description} onChange={event => setDraft({ ...draft, description: event.currentTarget.value })} autosize minRows={2} />
            <TextInput label="Location" value={draft.location} onChange={event => setDraft({ ...draft, location: event.currentTarget.value })} />
            <Grid>
              <Grid.Col span={{ base: 12, sm: 6 }}><TextInput label="Starts" type="datetime-local" value={draft.startAt} onChange={event => setDraft({ ...draft, startAt: event.currentTarget.value })} required /></Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6 }}><TextInput label="Ends" type="datetime-local" value={draft.endAt} onChange={event => setDraft({ ...draft, endAt: event.currentTarget.value })} /></Grid.Col>
            </Grid>
            <Select label="Repeat" data={frequencyOptions} value={draft.frequency} onChange={value => value && setDraft({ ...draft, frequency: value as Draft["frequency"] })} />
            {draft.frequency !== "none" && (
              <Grid>
                <Grid.Col span={{ base: 12, sm: 6 }}><TextInput label="Every (interval)" type="number" min={1} value={draft.interval} onChange={event => setDraft({ ...draft, interval: event.currentTarget.value })} /></Grid.Col>
                <Grid.Col span={{ base: 12, sm: 6 }}><TextInput label="Repeat until" type="date" value={draft.until} onChange={event => setDraft({ ...draft, until: event.currentTarget.value })} /></Grid.Col>
              </Grid>
            )}
            {error && <Text c="red" size="sm">{error}</Text>}
            <Group justify="flex-end">
              <Button variant="default" type="button" onClick={() => setOpen(false)}>Cancel</Button>
              <Button color="olive" type="submit" loading={create.isPending}>Save event</Button>
            </Group>
          </Stack>
        </form>
      </Modal>

      <Modal opened={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.title ?? "Event details"} centered>
        {selected && (
          <Stack gap="sm">
            <Text c="dimmed">{new Date(selected.startAt).toLocaleString()}</Text>
            {selected.location && <Text>{selected.location}</Text>}
            {selected.description && <Text>{selected.description}</Text>}
            {selected.recurrence && <Badge color="blue" variant="light">Recurring · {selected.recurrence.frequency}</Badge>}
          </Stack>
        )}
      </Modal>
    </Stack>
  );
}
