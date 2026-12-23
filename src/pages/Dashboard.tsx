import { CalendarDays, CheckCircle2, Clock3, CreditCard } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Separator } from "../components/ui/separator";

const metrics = [
  { title: "Tasks due today", value: "—", description: "Tasks requiring attention today", icon: CheckCircle2, path: "/tasks" },
  { title: "Upcoming events", value: "—", description: "Events on your calendar", icon: CalendarDays, path: "/calendar" },
  { title: "Pending reminders", value: "—", description: "Reminders awaiting action", icon: Clock3, path: "/reminders" },
  { title: "Subscriptions", value: "—", description: "Tracked recurring services", icon: CreditCard, path: "/subscriptions" }
];

export function Dashboard() {
  const navigate = useNavigate();
  const date = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());
  return <div className="space-y-6">
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div><h1 className="text-2xl font-semibold tracking-tight">Overview</h1><p className="text-sm text-muted-foreground">{date}</p></div>
      <Button onClick={() => navigate("/tasks")}>View tasks</Button>
    </div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map(({title,value,description,icon:Icon,path})=><Card key={title}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">{title}</CardTitle><Icon className="size-4 text-muted-foreground"/></CardHeader>
        <CardContent><div className="text-2xl font-bold">{value}</div><p className="text-xs text-muted-foreground">{description}</p><Button variant="link" className="h-auto px-0 pt-3" onClick={()=>navigate(path)}>Open module</Button></CardContent>
      </Card>)}
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      <Card><CardHeader><CardTitle>Calendar</CardTitle><CardDescription>Your upcoming schedule.</CardDescription></CardHeader><CardContent className="flex min-h-40 flex-col items-center justify-center gap-2 text-center"><CalendarDays className="size-8 text-muted-foreground"/><p className="text-sm text-muted-foreground">Your calendar events will appear here.</p><Button variant="outline" onClick={()=>navigate("/calendar")}>Open calendar</Button></CardContent></Card>
      <Card><CardHeader><CardTitle>Workspace</CardTitle><CardDescription>Open one of your personal modules.</CardDescription></CardHeader><CardContent className="space-y-2">{[{label:"Notes",path:"/notes"},{label:"Journal",path:"/journal"},{label:"Subscriptions",path:"/subscriptions"},{label:"Warranties",path:"/warranties"}].map((item,index)=><div key={item.path}><Button variant="ghost" className="w-full justify-start" onClick={()=>navigate(item.path)}>{item.label}</Button>{index!==3&&<Separator className="mt-2"/>}</div>)}</CardContent></Card>
    </div>
  </div>;
}