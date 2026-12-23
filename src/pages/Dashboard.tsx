import { ArrowUpRight, CalendarDays, CheckCircle2, Clock3, Plus, Wallet } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";

const overviewItems = [
  { label: "Tasks due today", value: "—", icon: CheckCircle2, note: "Review what needs your attention", path: "/tasks" },
  { label: "Upcoming events", value: "—", icon: CalendarDays, note: "See what is on your calendar", path: "/calendar" },
  { label: "Pending reminders", value: "—", icon: Clock3, note: "Review your reminders", path: "/reminders" },
  { label: "Monthly subscriptions", value: "—", icon: Wallet, note: "Subscription tracking is coming soon", path: "/subscriptions" }
];

export function Dashboard() {
  const navigate = useNavigate();
  const date = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());
  return <div className="space-y-8">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div><p className="text-sm text-muted-foreground">{date}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Good to have you here.</h1><p className="mt-2 text-muted-foreground">A clearer view of everything that matters.</p></div>
      <Button onClick={() => navigate("/tasks")}><Plus className="mr-2 size-4"/>Open tasks</Button>
    </div>
    <Card className="overflow-hidden"><CardContent className="relative flex min-h-52 items-center p-8 md:p-10">
      <div className="max-w-xl"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Your space, in order</p><h2 className="mt-4 text-2xl font-semibold tracking-tight md:text-3xl">Make room for what matters.</h2><p className="mt-3 max-w-lg text-sm leading-6 text-muted-foreground">Bring your plans, notes, reminders, and important records into one calm, organised space.</p></div>
      <div className="pointer-events-none absolute -right-10 -top-16 hidden size-64 rounded-full border md:block"><div className="absolute inset-8 rounded-full border"/><div className="absolute inset-16 grid place-items-center rounded-full border text-5xl font-semibold text-muted-foreground/40">A.</div></div>
    </CardContent></Card>
    <section className="space-y-4"><div className="flex items-end justify-between"><div><p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">At a glance</p><h2 className="mt-1 text-xl font-semibold tracking-tight">Your overview</h2></div><span className="text-sm text-muted-foreground">Your modules, one place</span></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{overviewItems.map(({label,value,icon:Icon,note,path})=><button key={label} onClick={()=>navigate(path)} className="text-left"><Card className="h-full transition-colors hover:bg-accent/50"><CardContent className="p-5"><div className="flex items-center justify-between"><Icon className="size-5 text-muted-foreground"/><ArrowUpRight className="size-4 text-muted-foreground"/></div><p className="mt-5 text-3xl font-semibold">{value}</p><p className="mt-1 text-sm font-medium">{label}</p><p className="mt-2 text-xs text-muted-foreground">{note}</p></CardContent></Card></button>)}</div>
    </section>
    <div className="grid gap-4 lg:grid-cols-2">
      <Card><CardHeader><CardTitle className="text-lg">Coming up</CardTitle></CardHeader><CardContent className="flex min-h-40 flex-col items-center justify-center text-center"><CalendarDays className="mb-3 size-8 text-muted-foreground"/><p className="font-medium">Your schedule will live here</p><p className="mt-1 max-w-sm text-sm text-muted-foreground">Tasks, calendar events, and reminders will come together in this space.</p><Button variant="link" onClick={()=>navigate("/calendar")}>Open calendar <ArrowUpRight className="ml-1 size-4"/></Button></CardContent></Card>
      <Card><CardHeader><CardTitle className="text-lg">Pick up where you left off</CardTitle></CardHeader><CardContent className="space-y-1">{[{title:"Notes",desc:"Your personal knowledge space",path:"/notes"},{title:"Journal",desc:"A private place to reflect",path:"/journal"},{title:"Important records",desc:"Subscriptions and warranties",path:"/subscriptions"}].map(item=><button key={item.title} onClick={()=>navigate(item.path)} className="flex w-full items-center justify-between rounded-md p-3 text-left hover:bg-accent"><span><span className="block text-sm font-medium">{item.title}</span><span className="text-xs text-muted-foreground">{item.desc}</span></span><span className="text-xs text-muted-foreground">Coming soon</span></button>)}</CardContent></Card>
    </div>
  </div>;
}