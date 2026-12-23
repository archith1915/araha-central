import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { AuthGate } from "./components/AuthGate";
import { CalendarPage } from "./pages/CalendarPage";
import { Dashboard } from "./pages/Dashboard";
import { ModulePage } from "./pages/ModulePage";
import { RemindersPage } from "./pages/RemindersPage";
import { SignInPage } from "./pages/SignInPage";
import { TasksPage } from "./pages/TasksPage";

export default function App() {
  return (
    <Routes>
      <Route path="/signin" element={<SignInPage />} />
      <Route element={<AuthGate />}>
        <Route element={<AppShell />}>
          <Route index element={<Dashboard />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/reminders" element={<RemindersPage />} />
          <Route path="/notifications" element={<ModulePage title="Notifications" description="Notification history and delivery status." />} />
          <Route path="/journal" element={<ModulePage title="Journal" description="Private daily entries with client-side encryption." />} />
          <Route path="/notes" element={<ModulePage title="Notes" description="A searchable personal knowledge space." />} />
          <Route path="/subscriptions" element={<ModulePage title="Subscriptions" description="Track recurring payments, trials, and renewals." />} />
          <Route path="/warranties" element={<ModulePage title="Warranties" description="Keep product details, invoices, and warranty dates together." />} />
          <Route path="/pages" element={<ModulePage title="Custom pages" description="Configurable pages for useful embedded web tools." />} />
          <Route path="/email" element={<ModulePage title="Email" description="Outbound email using your existing mail hosting." />} />
          <Route path="/settings" element={<ModulePage title="Settings" description="Account, preferences, privacy, and integrations." />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
