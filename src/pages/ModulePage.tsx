import type { LucideIcon } from "lucide-react";
import { ArrowUpRight, LockKeyhole } from "lucide-react";

export type ModuleCapability = {
  title: string;
  description: string;
  status?: "planned" | "foundation";
};

type ModulePageProps = {
  title: string;
  description: string;
  icon: LucideIcon;
  eyebrow?: string;
  capabilities: ModuleCapability[];
  privacyNote?: string;
};

export function ModulePage({
  title,
  description,
  icon: Icon,
  eyebrow = "ARAHA CENTRAL / WORKSPACE",
  capabilities,
  privacyNote,
}: ModulePageProps) {
  return (
    <div className="page-stack module-page">
      <div className="eyebrow">{eyebrow}</div>
      <div className="module-intro">
        <div className="module-icon"><Icon size={22} strokeWidth={1.7} /></div>
        <h1>{title}</h1>
        <p className="page-subtitle">{description}</p>
      </div>

      <section className="module-capability-section" aria-labelledby="module-capabilities-title">
        <div className="section-heading">
          <div>
            <div className="eyebrow">DESIGNED FOR YOUR WORKFLOW</div>
            <h2 id="module-capabilities-title">What belongs here</h2>
          </div>
          <span className="muted-label">Roadmap</span>
        </div>
        <div className="module-capability-grid">
          {capabilities.map((capability) => (
            <article className="module-capability-card" key={capability.title}>
              <div className="module-capability-top">
                <span className="module-capability-mark" />
                <span className="module-capability-status">{capability.status === "foundation" ? "FOUNDATION" : "PLANNED"}</span>
              </div>
              <h3>{capability.title}</h3>
              <p>{capability.description}</p>
            </article>
          ))}
        </div>
      </section>

      {privacyNote && (
        <aside className="module-privacy-note">
          <LockKeyhole size={17} />
          <p>{privacyNote}</p>
        </aside>
      )}

      <div className="module-status-card">
        <span className="status-pill">IN DEVELOPMENT ROADMAP</span>
        <h2>This space is being prepared.</h2>
        <p>The structure above describes the intended scope. These capabilities are not active yet; no sample records, non-functional controls or placeholder actions are presented as working features.</p>
      </div>
      <div className="module-page-footnote"><ArrowUpRight size={14} /> This module will be implemented without duplicating responsibilities already handled elsewhere in Araha Central.</div>
    </div>
  );
}
