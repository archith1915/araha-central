import { Navigate, Route, Routes } from "react-router-dom";
import {
  BookOpen, CreditCard, Mail, NotebookPen, PanelsTopLeft, Settings, ShieldCheck,
} from "lucide-react";
import { AppShell } from "./components/AppShell";
import { AuthGate } from "./components/AuthGate";
import { Dashboard } from "./pages/Dashboard";
import { TasksPage } from "./pages/TasksPage";
import { CalendarPage } from "./pages/CalendarPage";
import { RemindersPage } from "./pages/RemindersPage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { ModulePage } from "./pages/ModulePage";

export default function App() {
  return (
    <AuthGate>
      <AppShell>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/reminders" element={<RemindersPage />} />
          <Route path="/journal" element={<ModulePage
            title="Journal"
            description="A private, date-led space for reflection, daily entries and personal history."
            icon={NotebookPen}
            capabilities={[
              { title: "Daily entries", description: "Capture thoughts and experiences as dated entries, separate from reusable reference notes." },
              { title: "Reflection over time", description: "Return to earlier entries and build a personal record without turning it into a task list." },
              { title: "Private by design", description: "Plan for a privacy-first writing experience, with encryption requirements defined before implementation." },
            ]}
            privacyNote="Journal content is intended to be private. Encryption and recovery design must be established before real journal data is introduced."
          />} />
          <Route path="/notes" element={<ModulePage
            title="Notes"
            description="A structured, searchable home for information you want to keep and reuse."
            icon={BookOpen}
            capabilities={[
              { title: "Pages and organisation", description: "Create durable notes around topics, projects and reference material." },
              { title: "Search and connections", description: "Find information and connect related notes without duplicating tasks or calendar events." },
              { title: "Rich writing", description: "Use a consistent editor for formatted text, links and structured content." },
            ]}
          />} />
          <Route path="/subscriptions" element={<ModulePage
            title="Subscriptions"
            description="Keep recurring services, payment cycles and renewal decisions visible."
            icon={CreditCard}
            capabilities={[
              { title: "Service details", description: "Record provider, plan, cost, billing frequency and payment context." },
              { title: "Renewal timeline", description: "See upcoming renewals and trial endings in one place." },
              { title: "Cancellation context", description: "Keep cancellation instructions and decisions alongside the subscription they belong to." },
            ]}
          />} />
          <Route path="/warranties" element={<ModulePage
            title="Warranties & Records"
            description="Keep ownership details, purchase evidence and important coverage dates together."
            icon={ShieldCheck}
            capabilities={[
              { title: "Owned items", description: "Maintain product details, identifiers and purchase information." },
              { title: "Proof and documents", description: "Associate invoices, receipts and supporting files with the relevant item." },
              { title: "Coverage timeline", description: "Track warranty periods, expiry dates and service information." },
            ]}
          />} />
          <Route path="/pages" element={<ModulePage
            title="Custom Pages"
            description="Build focused personal workspaces from configurable content blocks and approved embeds."
            icon={PanelsTopLeft}
            capabilities={[
              { title: "Flexible layouts", description: "Arrange useful content into pages for a project, workflow or personal context." },
              { title: "Embedded websites", description: "Add external tools where the provider permits iframe embedding; some websites will remain unavailable." },
              { title: "Controlled blocks", description: "Start with a defined set of safe blocks rather than arbitrary script execution." },
            ]}
          />} />
          <Route path="/email" element={<ModulePage
            title="Email"
            description="Bring useful email workflows into Araha Central while keeping your existing mail hosting."
            icon={Mail}
            capabilities={[
              { title: "Provider connection", description: "Connect an existing mailbox through a supported provider and explicit account authorisation." },
              { title: "Mail workflows", description: "Define sending and reading capabilities based on the provider integration actually available." },
              { title: "Secure credentials", description: "Use provider authorisation flows; never store mailbox passwords in ordinary application records." },
            ]}
          />} />
          <Route path="/settings" element={<ModulePage
            title="Settings"
            description="Manage the account, appearance, privacy and connections behind your workspace."
            icon={Settings}
            capabilities={[
              { title: "Workspace preferences", description: "Manage appearance and application-level preferences." },
              { title: "Privacy and security", description: "Review authentication, data protection and session-related controls." },
              { title: "Connected services", description: "Manage integrations and understand what information each connection can access." },
              { title: "Data portability", description: "Plan export and recovery controls so your information remains accessible." },
            ]}
          />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </AuthGate>
  );
}
