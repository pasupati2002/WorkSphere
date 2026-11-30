import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DashboardHeader from "./DashboardHeader";

const { mockPush } = vi.hoisted(() => ({
  mockPush: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

describe("DashboardHeader", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the dashboard heading and action buttons", () => {
    render(<DashboardHeader onNewProject={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Search" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "+ New Project" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Logout" })).toBeInTheDocument();
  });

  it("calls onNewProject when the New Project button is clicked", async () => {
    const user = userEvent.setup();
    const onNewProject = vi.fn();

    render(<DashboardHeader onNewProject={onNewProject} />);

    await user.click(screen.getByRole("button", { name: "+ New Project" }));

    expect(onNewProject).toHaveBeenCalledTimes(1);
  });

  it("redirects to login after a successful logout", async () => {
    const user = userEvent.setup();

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true })
    );

    render(<DashboardHeader onNewProject={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Logout" }));

    expect(fetch).toHaveBeenCalledWith("/api/auth/logout", {
      method: "POST",
      cache: "no-store",
    });
    expect(mockPush).toHaveBeenCalledWith("/login");

    vi.unstubAllGlobals();
  });

  it("displays an error when logout fails", async () => {
    const user = userEvent.setup();

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false })
    );

    render(<DashboardHeader onNewProject={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Logout" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to sign out. Please try again."
    );
    expect(mockPush).not.toHaveBeenCalled();

    vi.unstubAllGlobals();
  });
});