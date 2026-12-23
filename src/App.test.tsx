import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";

vi.mock("./lib/firebase", () => ({ isFirebaseConfigured: true }));
vi.mock("./lib/tasks", () => ({ listTasks: vi.fn().mockResolvedValue([]) }));
vi.mock("./lib/calendar", () => ({ listCalendarEvents: vi.fn().mockResolvedValue([]) }));
vi.mock("./lib/reminders", () => ({ listReminders: vi.fn().mockResolvedValue([]) }));
vi.mock("./providers/AuthProvider", () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => ({
    user: { uid: "test-owner", email: "owner@example.test" },
    loading: false,
    signIn: vi.fn(),
    signOutUser: vi.fn()
  })
}));

describe("Araha Central Ant Design application", () => {
  it("renders the authenticated dashboard", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter><App /></MemoryRouter>
      </QueryClientProvider>
    );
    expect(screen.getByRole("heading", { name: "Overview" })).toBeInTheDocument();
    expect(await screen.findByText("Open tasks")).toBeInTheDocument();
    expect(screen.getAllByText("Araha Central").length).toBeGreaterThan(0);
  });
});