import type { LucideIcon } from "lucide-react";
import { ArrowUpRight, LockKeyhole } from "lucide-react";
import { Badge } from "../components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Separator } from "../components/ui/separator";

export type ModuleCapability = { title: string; description: string; status?: "planned" | "foundation" };
type ModulePageProps = { title: string; description: string; icon: LucideIcon; eyebrow?: string; capabilities: ModuleCapability[]; privacyNote?: string };

export function ModulePage({ title, description, icon: Icon, eyebrow = "Araha Central / Workspace", capabilities, privacyNote }: ModulePageProps) {
  return <div className="space-y-8">
    <div><p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">{eyebrow}</p><div className="mt-5 flex items-center gap-4"><div className="grid size-12 place-items-center rounded-lg bg-muted"><Icon className="size-6"/></div><div><h1 className="text-3xl font-semibold tracking-tight">{title}</h1><p className="mt-1 text-sm text-muted-foreground">{description}</p></div></div></div>
    <section className="space-y-4"><div className="flex items-end justify-between"><div><p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">Designed for your workflow</p><h2 className="mt-1 text-xl font-semibold">What belongs here</h2></div><Badge variant="secondary">Roadmap</Badge></div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{capabilities.map((item)=><Card key={item.title}><CardHeader><div className="flex items-center justify-between"><CardTitle className="text-base">{item.title}</CardTitle><Badge variant="outline">{item.status==="foundation"?"Foundation":"Planned"}</Badge></div></CardHeader><CardContent><p className="text-sm leading-6 text-muted-foreground">{item.description}</p></CardContent></Card>)}</div>
    </section>
    {privacyNote&&<div className="flex gap-3 rounded-lg border p-4 text-sm text-muted-foreground"><LockKeyhole className="mt-0.5 size-4 shrink-0"/><p>{privacyNote}</p></div>}
    <Card><CardHeader><Badge className="w-fit" variant="secondary">In development roadmap</Badge><CardTitle className="mt-2">This space is being prepared.</CardTitle></CardHeader><CardContent><p className="text-sm leading-6 text-muted-foreground">The structure above describes the intended scope. These capabilities are not active yet; no sample records, non-functional controls or placeholder actions are presented as working features.</p></CardContent></Card>
    <Separator/><p className="flex items-center gap-2 text-xs text-muted-foreground"><ArrowUpRight className="size-3.5"/>This module will be implemented without duplicating responsibilities already handled elsewhere in Araha Central.</p>
  </div>;
}