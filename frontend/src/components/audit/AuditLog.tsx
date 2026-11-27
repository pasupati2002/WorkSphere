
"use client";

import { useMemo, useState } from "react";

export type AuditLogEntry = {
  id: number;
  actorId: number;
  entityType: string;
  entityId: number;
  action: string;
  description: string;
  createdAt: string;
};

type AuditLogProps = {
  logs: AuditLogEntry[];
  getActorName: (actorId: number) => string;
};

export default function AuditLog({
  logs,
  getActorName,
}: AuditLogProps) {
  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] = useState("All");

  const entityTypes = [
    "All",
    "Project",
    "Task",
    "Team Member",
    "Milestone",
    "Subtask",
    "Workflow",
  ];

  const filteredLogs = useMemo(() => {
    return [...logs]
      .filter((log) => {
        const matchesType =
          selectedType === "All" ||
          log.entityType === selectedType;

        const searchText = search.toLowerCase();

        const matchesSearch =
          log.action.toLowerCase().includes(searchText) ||
          log.description.toLowerCase().includes(searchText) ||
          log.entityType.toLowerCase().includes(searchText) ||
          getActorName(log.actorId).toLowerCase().includes(searchText);

        return matchesType && matchesSearch;
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      );
  }, [logs, selectedType, search, getActorName]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
      return "Invalid date";
    }

    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    }).format(date);
  };

  const getActionColor = (action: string) => {
    const value = action.toLowerCase();

    if (value.includes("delete") || value.includes("remove")) {
      return "bg-red-100 text-red-700";
    }

    if (value.includes("create") || value.includes("add")) {
      return "bg-green-100 text-green-700";
    }

    if (value.includes("update") || value.includes("edit")) {
      return "bg-blue-100 text-blue-700";
    }

    return "bg-gray-100 text-gray-700";
  };

  const getEntityIcon = (entityType: string) => {
    switch (entityType) {
      case "Project":
        return "📁";
      case "Task":
        return "📋";
      case "Team Member":
        return "👥";
      case "Milestone":
        return "🎯";
      case "Subtask":
        return "📝";
      case "Workflow":
        return "⚙️";
      default:
        return "📌";
    }
  };

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            Audit Logs
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Track important actions performed in your workspace.
          </p>
        </div>

        <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
          {logs.length} records
        </span>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search actions, users, or descriptions..."
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
        />

        <select
          value={selectedType}
          onChange={(event) => setSelectedType(event.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500"
        >
          {entityTypes.map((type) => (
            <option key={type} value={type}>
              {type === "All" ? "All activity types" : type}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-5 space-y-3">
        {filteredLogs.length === 0 ? (
          <div className="rounded-lg bg-gray-50 px-4 py-10 text-center">
            <p className="text-sm font-medium text-gray-600">
              No audit records found.
            </p>
            <p className="mt-1 text-xs text-gray-400">
              Try changing your search or filter.
            </p>
          </div>
        ) : (
          filteredLogs.map((log) => (
            <div
              key={log.id}
              className="flex flex-col gap-3 rounded-lg border border-gray-100 p-4 sm:flex-row sm:items-start"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-xl">
                {getEntityIcon(log.entityType)}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-gray-900">
                    {log.action}
                  </span>

                  <span
                    className={`rounded-full px-2 py-1 text-xs font-medium ${getActionColor(
                      log.action
                    )}`}
                  >
                    {log.entityType}
                  </span>
                </div>

                <p className="mt-1 text-sm text-gray-600">
                  {log.description}
                </p>

                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-400">
                  <span>
                    By: {getActorName(log.actorId)}
                  </span>

                  <span>
                    Record ID: {log.entityId}
                  </span>

                  <span>
                    {formatDate(log.createdAt)}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="mt-4 border-t border-gray-100 pt-3">
        <p className="text-xs text-gray-400">
          Showing {filteredLogs.length} of {logs.length} audit records.
        </p>
      </div>
    </section>
  );
}
