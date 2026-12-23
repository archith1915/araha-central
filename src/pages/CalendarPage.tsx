import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge, Button, Card, Dialog, Flex, Grid, Heading, IconButton, Select, Text, TextArea, TextField } from "@radix-ui/themes";
import { Cross2Icon, PlusIcon, TrashIcon } from "@radix-ui/react-icons";
import { useAuth } from "../providers/AuthProvider";
import { createCalendarEvent, deleteCalendarEvent, listCalendarEvents, type CalendarEventInput, type CalendarEvent } from "../lib/calendar";

type Draft = { title: string; description: string; location: string; startAt: string; endAt: string; allDay: boolean; frequency: "none" | "daily" | "weekly" | "monthly" | "yearly"; interval: string; until: string };
const blank: Draft = { title: "", description: "", location: "", startAt: "", endAt: "", allDay: false, frequency: "none", interval: "1", until: "" };
function localInput(value: string) { if (!value) return ""; const date = new Date(value); return Number.isNaN(date.getTime()) ? value : new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0,16); }

export function CalendarPage() {
  const { user } = useAuth();
  const uid = user!.uid;
  const client = useQueryClient();
  const queryKey = ["calendar", uid];
  const events = useQuery({ queryKey, queryFn: () => listCalendarEvents(uid) });
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(blank);
  const [error, setError] = useState("");
  const [month, setMonth] = useState(() => new Date());
  const create = useMutation({
    mutationFn: async () => {
      if (!draft.title.trim() || !draft.startAt) throw new Error("Enter an event title and start date.");
      const recurrence = draft.frequency === "none" ? null : { frequency: draft.frequency, interval: Math.max(1, Number(draft.interval) || 1), until: draft.until || null };
      const input: CalendarEventInput = { title: draft.title.trim(), description: draft.description.trim(), location: draft.location.trim(), startAt: new Date(draft.startAt).toISOString(), endAt: draft.endAt ? new Date(draft.endAt).toISOString() : new Date(draft.startAt).toISOString(), allDay: draft.allDay, recurrence };
      await createCalendarEvent(uid, input);
    },
    onSuccess: async () => { await client.invalidateQueries({ queryKey }); setOpen(false); setDraft(blank); },
    onError: cause => setError(cause instanceof Error ? cause.message : "Unable to create event.")
  });
  const monthEvents = useMemo(() => (events.data ?? []).filter(event => {
    const date = new Date(event.startAt);
    return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth();
  }), [events.data, month]);
  function submit(event: FormEvent) { event.preventDefault(); create.mutate(); }
  const monthLabel = month.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  return <Flex direction="column" gap="4">
    <Flex justify="between" align="center" wrap="wrap" gap="3"><Flex direction="column" gap="1"><Text color="gray" size="2">TIME & PLANNING</Text><Heading size="7" weight="medium">Calendar</Heading><Text color="gray" size="2">Your internal calendar and recurring events.</Text></Flex><Button onClick={() => { setDraft(blank); setError(""); setOpen(true); }}><PlusIcon /> Add event</Button></Flex>
    <Card size="3"><Flex justify="between" align="center" gap="3"><Button variant="soft" color="gray" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth()-1, 1))}>Previous</Button><Heading size="4">{monthLabel}</Heading><Button variant="soft" color="gray" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth()+1, 1))}>Next</Button></Flex></Card>
    {events.isLoading && <Text color="gray">Loading calendar…</Text>}
    {events.isError && <Text color="red">Unable to load calendar events.</Text>}
    <Flex direction="column" gap="2">
      {monthEvents.map((event: CalendarEvent) => <Card key={event.id} size="3"><Flex justify="between" align="start" gap="3"><Flex direction="column" gap="1"><Flex align="center" gap="2" wrap="wrap"><Heading size="3">{event.title}</Heading>{event.recurrence && <Badge color="blue">Repeats {event.recurrence.frequency}</Badge>}</Flex><Text color="gray" size="2">{new Date(event.startAt).toLocaleString()}</Text>{event.location && <Text size="2">{event.location}</Text>}{event.description && <Text color="gray" size="2">{event.description}</Text>}</Flex><IconButton color="gray" variant="ghost" aria-label="Delete event" onClick={() => deleteCalendarEvent(uid, event.id).then(() => client.invalidateQueries({ queryKey }))}><TrashIcon /></IconButton></Flex></Card>)}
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
  </Flex>;
}
