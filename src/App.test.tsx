import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";

describe("Araha Central application shell", () => {
  it("renders the dashboard and product identity", () => {
    const queryClient = new QueryClient();
    render(<QueryClientProvider client={queryClient}><MemoryRouter><App /></MemoryRouter></QueryClientProvider>);
    expect(screen.getByText("Good to have you here.")).toBeInTheDocument();
    expect(screen.getByText("Your overview")).toBeInTheDocument();
  });
});