
"use client";

import { useMemo, useState } from "react";

export type TimelineActivity = {
  id: number;
  taskId: number;
  memberId: number;
  action: string;
  details: string;
  createdAt: string;
};

type ActivityTimelineProps = {
  activities: TimelineActivity[];
  getMemberName: (memberId: number) => string;
};

export default function ActivityTimeline({
  activities,
  getMemberName,
}: ActivityTimelineProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const filteredActivities = useMemo(() => {
    return [...activities]
      .filter((activity) => {
        const matchesSearch =
          activity.action.toLowerCase().includes(search.toLowerCase()) ||
          activity.details.toLowerCase().includes(search.toLowerCase()) ||
          getMemberName(activity.memberId)
            .toLowerCase()
            .includes(search.toLowerCase());

        const action = activity.action.toLowerCase();

        const matchesFilter =
          filter === "All" ||
          (filter === "Tasks" &&
            (action.includes("task") ||
              action.includes("status") ||
              action.includes("priority"))) ||
          (filter === "Comments" && action.includes("comment")) ||
          (filter === "Workflows" && action.includes("workflow")) ||
          (filter === "Other" &&
            !action.includes("task") &&
            !action.includes("status") &&
            !action.includes("priority") &&
            !action.includes("comment") &&
            !action.includes("workflow"));

        return matchesSearch && matchesFilter;
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      );
  }, [activities, search, filter, getMemberName]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
      return "Unknown date";
    }

    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    });
  };

  const getActivityIcon = (action: string) => {
    const value = action.toLowerCase();

    if (value.includes("delete")) return "🗑️";
    if (value.includes("complete")) return "✅";
    if (value.includes("comment")) return "💬";
    if (value.includes("workflow")) return "⚙️";
    if (value.includes("create") || value.includes("add")) return "➕";
    if (value.includes("update") || value.includes("edit")) return "✏️";
    if (value.includes("status")) return "🔄";

    return "📌";
  };

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-gray-800">
            Activity Timeline
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Track important activities across your workspace.
          </p>
        </div>

        <span className="w-fit rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
          {filteredActivities.length} activities
        </span>
      </div>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search activities..."
          className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm outline-none focus:border-blue-500"
        >
          <option value="All">All Activities</option>
          <option value="Tasks">Tasks</option>
          <option value="Comments">Comments</option>
          <option value="Workflows">Workflows</option>
          <option value="Other">Other</option>
        </select>
      </div>

      {filteredActivities.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 py-10 text-center">
          <p className="text-3xl">📭</p>
          <p className="mt-2 font-medium text-gray-700">
            No activities found
          </p>
          <p className="mt-1 text-sm text-gray-500">
            Try another search or filter.
          </p>
        </div>
      ) : (
        <div className="relative">
          <div className="absolute bottom-4 left-5 top-4 w-px bg-gray-200" />

          <div className="space-y-6">
            {filteredActivities.map((activity) => (
              <div key={activity.id} className="relative flex gap-4">
                <div className="z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-lg">
                  {getActivityIcon(activity.action)}
                </div>

                <div className="min-w-0 flex-1 pb-1">
                  <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-start">
                    <p className="font-semibold text-gray-800">
                      {activity.action}
                    </p>

                    <span className="text-xs text-gray-400">
                      {formatDate(activity.createdAt)}
                    </span>
                  </div>

                  <p className="mt-1 text-sm leading-6 text-gray-600">
                    {activity.details}
                  </p>

                  <p className="mt-2 text-xs font-medium text-blue-600">
                    By {getMemberName(activity.memberId)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
