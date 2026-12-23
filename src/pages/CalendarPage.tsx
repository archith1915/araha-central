import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge, Button, Card, Dialog, Flex, Grid, Heading, IconButton, Select, Text, TextArea, TextField } from "@radix-ui/themes";
import { Cross2Icon, PlusIcon, TrashIcon } from "@radix-ui/react-icons";
import { useAuth } from "../providers/AuthProvider";
import { createCalendarEvent, deleteCalendarEvent, listCalendarEvents, type CalendarEventInput, type CalendarEvent } from "../lib/calendar";

type Draft = { title: string; description: string; location: string; startAt: string; endAt: string; frequency: "none" | "daily" | "weekly" | "monthly" | "yearly"; interval: string; until: string };
type EventOccurrence = CalendarEvent & { sourceId: string };
const blank: Draft = { title: "", description: "", location: "", startAt: "", endAt: "", frequency: "none", interval: "1", until: "" };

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
  function submit(event: FormEvent) { event.preventDefault(); create.mutate(); }
  const monthLabel = month.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  return <Flex direction="column" gap="4">
    <Flex justify="between" align="center" wrap="wrap" gap="3"><Flex direction="column" gap="1"><Text color="gray" size="2">TIME & PLANNING</Text><Heading size="7" weight="medium">Calendar</Heading><Text color="gray" size="2">Your internal calendar and recurring events.</Text></Flex><Button onClick={() => { setDraft(blank); setError(""); setOpen(true); }}><PlusIcon /> Add event</Button></Flex>
    <Card size="3"><Flex justify="between" align="center" gap="3"><Button variant="soft" color="gray" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth()-1, 1))}>Previous</Button><Heading size="4">{monthLabel}</Heading><Button variant="soft" color="gray" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth()+1, 1))}>Next</Button></Flex></Card>
    {events.isLoading && <Text color="gray">Loading calendar…</Text>}
    {events.isError && <Text color="red">Unable to load calendar events.</Text>}
    <Flex direction="column" gap="2">
      {monthEvents.map(event => <Card key={event.id} size="3"><Flex justify="between" align="start" gap="3"><Flex direction="column" gap="1" flexGrow="1">
        <Button variant="ghost" color="gray" onClick={() => setSelected(event)}>{event.title}</Button>
        <Text color="gray" size="2">{new Date(event.startAt).toLocaleString()}</Text>
        {event.recurrence && <Badge color="blue">Repeats {event.recurrence.frequency}</Badge>}
        {event.location && <Text size="2">{event.location}</Text>}
        {event.description && <Text color="gray" size="2">{event.description}</Text>}
      </Flex><IconButton color="gray" variant="ghost" aria-label="Delete event" onClick={() => deleteCalendarEvent(uid, event.sourceId).then(() => client.invalidateQueries({ queryKey }))}><TrashIcon /></IconButton></Flex></Card>)}
      {!events.isLoading && monthEvents.length === 0 && <Card><Text color="gray">No events for this month.</Text></Card>}
    </Flex>
    <Dialog.Root open={open} onOpenChange={setOpen}><Dialog.Content maxWidth="560px"><Flex justify="between" align="center"><Dialog.Title>New event</Dialog.Title><Dialog.Close><IconButton variant="ghost" color="gray"><Cross2Icon /></IconButton></Dialog.Close></Flex>
      <form onSubmit={submit}><Flex direction="column" gap="3">
        <label><Text size="2" weight="medium">Title</Text><TextField.Root mt="1" value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} required /></label>
        <label><Text size="2" weight="medium">Description</Text><TextArea mt="1" value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} /></label>
        <label><Text size="2" weight="medium">Location</Text><TextField.Root mt="1" value={draft.location} onChange={e => setDraft({ ...draft, location: e.target.value })} /></label>
        <Grid columns="2" gap="3">
          <label><Text size="2" weight="medium">Starts</Text><TextField.Root mt="1" type="datetime-local" value={draft.startAt} onChange={e => setDraft({ ...draft, startAt: e.target.value })} required /></label>
          <label><Text size="2" weight="medium">Ends</Text><TextField.Root mt="1" type="datetime-local" value={draft.endAt} onChange={e => setDraft({ ...draft, endAt: e.target.value })} /></label>
        </Grid>
        <label><Text size="2" weight="medium">Repeat</Text><Select.Root value={draft.frequency} onValueChange={frequency => setDraft({ ...draft, frequency: frequency as Draft["frequency"] })}><Select.Trigger mt="1" /><Select.Content><Select.Item value="none">Does not repeat</Select.Item><Select.Item value="daily">Daily</Select.Item><Select.Item value="weekly">Weekly</Select.Item><Select.Item value="monthly">Monthly</Select.Item><Select.Item value="yearly">Yearly</Select.Item></Select.Content></Select.Root></label>
        {draft.frequency !== "none" && <Grid columns="2" gap="3"><label><Text size="2" weight="medium">Every (interval)</Text><TextField.Root mt="1" type="number" min="1" value={draft.interval} onChange={e => setDraft({ ...draft, interval: e.target.value })} /></label><label><Text size="2" weight="medium">Repeat until</Text><TextField.Root mt="1" type="date" value={draft.until} onChange={e => setDraft({ ...draft, until: e.target.value })} /></label></Grid>}
        {error && <Text color="red" size="2">{error}</Text>}
        <Flex justify="end" gap="2"><Dialog.Close><Button type="button" variant="soft" color="gray">Cancel</Button></Dialog.Close><Button type="submit" disabled={create.isPending}>{create.isPending ? "Saving…" : "Save event"}</Button></Flex>
      </Flex></form>
    </Dialog.Content></Dialog.Root>
    <Dialog.Root open={Boolean(selected)} onOpenChange={isOpen => { if (!isOpen) setSelected(null); }}><Dialog.Content maxWidth="480px"><Flex justify="between" align="center"><Dialog.Title>{selected?.title ?? "Event details"}</Dialog.Title><Dialog.Close><IconButton variant="ghost" color="gray"><Cross2Icon /></IconButton></Dialog.Close></Flex>
      {selected && <Flex direction="column" gap="3"><Text color="gray">{new Date(selected.startAt).toLocaleString()}</Text>{selected.location && <Text>{selected.location}</Text>}{selected.description && <Text>{selected.description}</Text>}{selected.recurrence && <Badge color="blue">Recurring · {selected.recurrence.frequency}</Badge>}</Flex>}
    </Dialog.Content></Dialog.Root>
  </Flex>;
}
