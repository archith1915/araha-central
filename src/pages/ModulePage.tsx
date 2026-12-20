import { Construction } from "lucide-react";

type ModulePageProps = { title: string; description: string };

export function ModulePage({ title, description }: ModulePageProps) {
  return (
    <div className="page-stack">
      <div className="eyebrow">ARAHA CENTRAL / WORKSPACE</div>
      <div className="module-intro"><div className="module-icon"><Construction size={22} strokeWidth={1.7} /></div><h1>{title}</h1><p className="page-subtitle">{description}</p></div>
      <div className="module-status-card"><span className="status-pill">PLANNED</span><h2>This space is being prepared.</h2><p>This section is part of the approved Araha Central roadmap. It will become functional in its development phase; no sample records or placeholder actions are being presented as real data.</p></div>
    </div>
  );
}