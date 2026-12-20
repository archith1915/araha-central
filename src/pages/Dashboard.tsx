import { ArrowUpRight, CalendarDays, CheckCircle2, Clock3, Plus, Wallet } from "lucide-react";

const overviewItems = [
  { label: "Tasks due today", value: "—", icon: CheckCircle2, note: "Task tracking is not connected yet" },
  { label: "Upcoming events", value: "—", icon: CalendarDays, note: "Your calendar will appear here" },
  { label: "Pending reminders", value: "—", icon: Clock3, note: "No reminder data loaded" },
  { label: "Monthly subscriptions", value: "—", icon: Wallet, note: "Your recurring spend will appear here" }
];

export function Dashboard() {
  const date = new Intl.DateTimeFormat("en-IN", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  }).format(new Date());

  return (
    <div className="page-stack">
      <div className="page-heading-row">
        <div><div className="eyebrow">{date}</div><h1>Good to have you here.</h1><p className="page-subtitle">A clearer view of everything that matters.</p></div>
        <button className="primary-button" disabled title="Available when task management is implemented"><Plus size={17} /> New task</button>
      </div>
      <section className="welcome-panel">
        <div className="welcome-copy">
          <div className="welcome-kicker">YOUR SPACE, IN ORDER</div>
          <h2>Make room for what matters.</h2>
          <p>Bring your plans, notes, reminders, and important records into one calm, organised space.</p>
        </div>
        <div className="welcome-art" aria-hidden="true"><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className="art-core">A<span>.</span></div></div>
      </section>
      <section>
        <div className="section-heading"><div><div className="eyebrow">AT A GLANCE</div><h2>Your overview</h2></div><span className="muted-label">Live data will appear here</span></div>
        <div className="overview-grid">
          {overviewItems.map(({ label, value, icon: Icon, note }) => (
            <article className="overview-card" key={label}>
              <div className="overview-card-top"><span className="overview-icon"><Icon size={18} strokeWidth={1.8} /></span><ArrowUpRight size={16} className="subtle-arrow" /></div>
              <div className="overview-value">{value}</div><div className="overview-label">{label}</div><div className="overview-note">{note}</div>
            </article>
          ))}
        </div>
      </section>
      <section className="dashboard-bottom-grid">
        <article className="surface-card">
          <div className="section-heading compact-heading"><div><div className="eyebrow">YOUR DAY</div><h2>Coming up</h2></div><CalendarDays size={19} className="muted-icon" /></div>
          <div className="empty-state"><div className="empty-state-icon"><CalendarDays size={21} /></div><strong>Your schedule will live here</strong><p>Tasks, calendar events, and reminders will come together in this space.</p></div>
        </article>
        <article className="surface-card">
          <div className="section-heading compact-heading"><div><div className="eyebrow">QUICK ACCESS</div><h2>Pick up where you left off</h2></div><ArrowUpRight size={18} className="muted-icon" /></div>
          <div className="quick-access-list">
            <div className="quick-access-item"><span className="quick-access-mark mark-notes" /><span><strong>Notes</strong><small>Your personal knowledge space</small></span><span className="soon-label">COMING SOON</span></div>
            <div className="quick-access-item"><span className="quick-access-mark mark-journal" /><span><strong>Journal</strong><small>A private place to reflect</small></span><span className="soon-label">COMING SOON</span></div>
            <div className="quick-access-item"><span className="quick-access-mark mark-records" /><span><strong>Important records</strong><small>Subscriptions and warranties</small></span><span className="soon-label">COMING SOON</span></div>
          </div>
        </article>
      </section>
    </div>
  );
}