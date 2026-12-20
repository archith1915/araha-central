import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";

vi.mock("./lib/firebase", () => ({ isFirebaseConfigured: true }));
vi.mock("./providers/AuthProvider", () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => ({
    user: { uid: "test-owner", email: "owner@example.test" },
    loading: false,
    signIn: vi.fn(),
    signOutUser: vi.fn()
  })
}));

describe("Araha Central application shell", () => {
  it("renders the dashboard and product identity for an authenticated user", () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter><App /></MemoryRouter>
      </QueryClientProvider>
    );
    expect(screen.getByText("Good to have you here.")).toBeInTheDocument();
    expect(screen.getByText("Your overview")).toBeInTheDocument();
  });
});
