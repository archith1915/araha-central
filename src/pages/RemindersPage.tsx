import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge, Button, Card, Dialog, Flex, Heading, IconButton, Select, Text, TextArea, TextField } from "@radix-ui/themes";
import { Cross2Icon, PlusIcon, TrashIcon } from "@radix-ui/react-icons";
import { useAuth } from "../providers/AuthProvider";
import { advanceReminder, completeReminder, createReminder, listReminders, reopenReminder, removeReminder, snoozeReminder, type ReminderInput, type ReminderRecord } from "../lib/reminders";

type Draft = { title: string; notes: string; dueAt: string; frequency: ReminderInput["frequency"]; interval: string; repeatUntil: string };
const blank: Draft = { title: "", notes: "", dueAt: "", frequency: "none", interval: "1", repeatUntil: "" };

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
      const input: ReminderInput = { title: draft.title.trim(), notes: draft.notes.trim(), dueAt: due.toISOString(), frequency: draft.frequency, interval: Math.max(1, Number(draft.interval) || 1), repeatUntil: draft.repeatUntil };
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

  return <Flex direction="column" gap="4">
    <Flex justify="between" align="center" wrap="wrap" gap="3"><Flex direction="column" gap="1"><Text color="gray" size="2">FOLLOW-THROUGH</Text><Heading size="7" weight="medium">Reminders</Heading><Text color="gray" size="2">One-time and recurring reminders in one place.</Text></Flex><Button onClick={() => { setDraft(blank); setError(""); setOpen(true); }}><PlusIcon /> Add reminder</Button></Flex>
    {reminders.isLoading && <Text color="gray">Loading reminders…</Text>}
    {reminders.isError && <Text color="red">Unable to load reminders.</Text>}
    <Flex direction="column" gap="2">
      {(reminders.data ?? []).map(item => <Card key={item.id} size="3"><Flex justify="between" align="start" gap="3"><Flex direction="column" gap="2" flexGrow="1"><Flex align="center" gap="2" wrap="wrap"><Heading size="3">{item.title}</Heading><Badge color={item.status === "completed" ? "green" : "blue"}>{item.status}</Badge>{item.frequency !== "none" && <Badge variant="soft">{item.frequency}</Badge>}</Flex>{item.notes && <Text color="gray" size="2">{item.notes}</Text>}<Text size="1" color="gray">Due {new Date(item.snoozedUntil || item.dueAt).toLocaleString()}</Text></Flex><IconButton variant="ghost" color="gray" aria-label="Delete reminder" onClick={() => removeReminder(uid,item.id).then(() => client.invalidateQueries({ queryKey }))}><TrashIcon /></IconButton></Flex>
        <Flex justify="end" gap="2" mt="3">{item.status === "active" ? <><Button size="2" variant="soft" color="gray" onClick={() => snooze(item)}>Snooze 1 day</Button><Button size="2" onClick={() => finish(item)}>Complete</Button></> : <Button size="2" variant="soft" onClick={() => reopenReminder(uid,item.id).then(() => client.invalidateQueries({ queryKey }))}>Reopen</Button>}</Flex>
      </Card>)}
      {!reminders.isLoading && (reminders.data ?? []).length === 0 && <Card><Text color="gray">No reminders yet.</Text></Card>}
    </Flex>
    <Dialog.Root open={open} onOpenChange={setOpen}><Dialog.Content maxWidth="520px"><Flex justify="between" align="center"><Dialog.Title>New reminder</Dialog.Title><Dialog.Close><IconButton variant="ghost" color="gray"><Cross2Icon /></IconButton></Dialog.Close></Flex>
      <form onSubmit={submit}><Flex direction="column" gap="3">
        <label><Text size="2" weight="medium">Title</Text><TextField.Root mt="1" value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} required /></label>
        <label><Text size="2" weight="medium">Notes</Text><TextArea mt="1" value={draft.notes} onChange={e => setDraft({ ...draft, notes: e.target.value })} /></label>
        <label><Text size="2" weight="medium">Due date and time</Text><TextField.Root mt="1" type="datetime-local" value={draft.dueAt} onChange={e => setDraft({ ...draft, dueAt: e.target.value })} required /></label>
        <label><Text size="2" weight="medium">Repeat</Text><Select.Root value={draft.frequency} onValueChange={frequency => setDraft({ ...draft, frequency: frequency as Draft["frequency"] })}><Select.Trigger mt="1" /><Select.Content><Select.Item value="none">Never</Select.Item><Select.Item value="daily">Daily</Select.Item><Select.Item value="weekly">Weekly</Select.Item><Select.Item value="monthly">Monthly</Select.Item><Select.Item value="yearly">Yearly</Select.Item></Select.Content></Select.Root></label>
        {draft.frequency !== "none" && <Flex gap="3"><label><Text size="2" weight="medium">Interval</Text><TextField.Root mt="1" type="number" min="1" value={draft.interval} onChange={e => setDraft({ ...draft, interval: e.target.value })} /></label><label><Text size="2" weight="medium">Repeat until</Text><TextField.Root mt="1" type="date" value={draft.repeatUntil} onChange={e => setDraft({ ...draft, repeatUntil: e.target.value })} /></label></Flex>}
        {error && <Text color="red" size="2">{error}</Text>}
        <Flex justify="end" gap="2"><Dialog.Close><Button type="button" variant="soft" color="gray">Cancel</Button></Dialog.Close><Button type="submit" disabled={create.isPending}>{create.isPending ? "Saving…" : "Save reminder"}</Button></Flex>
      </Flex></form>
    </Dialog.Content></Dialog.Root>
  </Flex>;
}
