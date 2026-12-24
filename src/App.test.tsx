import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";
import { ThemeProvider } from "./providers/ThemeProvider";

vi.mock("./providers/AuthProvider", () => ({
  useAuth: () => ({
    user: { uid: "test-owner", email: "owner@example.test" },
    loading: false,
    signIn: vi.fn(),
    signOutUser: vi.fn()
  })
}));
vi.mock("./lib/tasks", () => ({ listTasks: vi.fn().mockResolvedValue([]) }));
vi.mock("./lib/calendar", () => ({ listCalendarEvents: vi.fn().mockResolvedValue([]) }));
vi.mock("./lib/reminders", () => ({ listReminders: vi.fn().mockResolvedValue([]) }));

describe("Araha Central Mantine application", () => {
  it("renders the authenticated dashboard", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <MemoryRouter><App /></MemoryRouter>
        </QueryClientProvider>
      </ThemeProvider>
    );
    expect(await screen.findByRole("heading", { name: "A little more clarity." })).toBeInTheDocument();
    expect(screen.getByText("Your priorities, schedule, and things worth remembering — together.")).toBeInTheDocument();
    expect(screen.getByText("Open tasks")).toBeInTheDocument();
  });
});
