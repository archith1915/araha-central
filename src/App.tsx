import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { AuthGate } from "./components/AuthGate";
import { Dashboard } from "./pages/Dashboard";
import { TasksPage } from "./pages/TasksPage";
import { ModulePage } from "./pages/ModulePage";

export default function App() {
  return (
    <AuthGate>
      <AppShell>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/calendar" element={<ModulePage title="Calendar" description="Your internal calendar, with read-only Google Calendar imports planned." />} />
          <Route path="/reminders" element={<ModulePage title="Reminders" description="A single reminder system shared across your personal workspace." />} />
          <Route path="/journal" element={<ModulePage title="Journal" description="Private daily entries, designed around client-side encryption." />} />
          <Route path="/notes" element={<ModulePage title="Notes" description="A searchable, structured personal knowledge space." />} />
          <Route path="/subscriptions" element={<ModulePage title="Subscriptions" description="Track recurring payments, trials, and renewals." />} />
          <Route path="/warranties" element={<ModulePage title="Warranties" description="Keep product details, invoices, and warranty dates together." />} />
          <Route path="/pages" element={<ModulePage title="Custom pages" description="Bring useful web tools into configurable personal pages." />} />
          <Route path="/email" element={<ModulePage title="Email" description="Manual and automated outbound email, using your existing mail hosting." />} />
          <Route path="/settings" element={<ModulePage title="Settings" description="Manage your account, preferences, privacy, and integrations." />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </AuthGate>
  );
}