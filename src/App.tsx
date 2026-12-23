import { Navigate, Route, Routes } from "react-router-dom";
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
          <Route path="/reminders" element={<RemindersPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/notes" element={<ModulePage title="Notes" description="A structured, searchable home for information you want to keep and reuse." />} />
          <Route path="/journal" element={<ModulePage title="Journal" description="A private, date-led space for reflection and personal history." />} />
          <Route path="/subscriptions" element={<ModulePage title="Subscriptions" description="Track recurring services, payment cycles and renewals." />} />
          <Route path="/warranties" element={<ModulePage title="Warranties & Records" description="Keep ownership details, purchase evidence and coverage dates together." />} />
          <Route path="/pages" element={<ModulePage title="Custom Pages" description="Create focused workspaces from configurable content and approved embeds." />} />
          <Route path="/email" element={<ModulePage title="Email" description="Bring useful email workflows into Araha Central." />} />
          <Route path="/settings" element={<ModulePage title="Settings" description="Manage workspace preferences, privacy and connected services." />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </AuthGate>
  );
}