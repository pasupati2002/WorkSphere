import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import StatsCards from "./StatsCards";

describe("StatsCards", () => {
  const stats = [
    {
      title: "Total Projects",
      value: "12",
      change: "+20%",
      description: "Compared with last month",
      icon: "📁",
    },
    {
      title: "Active Tasks",
      value: "35",
      change: "+10%",
      description: "Tasks currently in progress",
      icon: "📋",
    },
  ];

  it("renders the Overview heading", () => {
    render(<StatsCards stats={stats} />);
    expect(screen.getByRole("heading", { name: "Overview" })).toBeInTheDocument();
  });

  it("renders each statistic with its value and description", () => {
    render(<StatsCards stats={stats} />);

    expect(screen.getByText("Total Projects")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("+20%")).toBeInTheDocument();
    expect(screen.getByText("Compared with last month")).toBeInTheDocument();

    expect(screen.getByText("Active Tasks")).toBeInTheDocument();
    expect(screen.getByText("35")).toBeInTheDocument();
    expect(screen.getByText("+10%")).toBeInTheDocument();
    expect(screen.getByText("Tasks currently in progress")).toBeInTheDocument();
  });

  it("renders an empty overview when no statistics are supplied", () => {
    render(<StatsCards stats={[]} />);
    expect(screen.getByRole("heading", { name: "Overview" })).toBeInTheDocument();
    expect(screen.queryByText("Total Projects")).not.toBeInTheDocument();
  });
});