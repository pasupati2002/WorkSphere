
"use client";

import { useMemo } from "react";

type Project = {
  id: number;
  name: string;
  status: string;
  progress: number | null;
};

type Task = {
  id: number;
  projectId: number;
  title: string;
  status: string;
  priority: string;
  assigneeId: number | null;
};

type TeamMember = {
  id: number;
  name: string;
  role: string;
};

type AnalyticsDashboardProps = {
  projects: Project[];
  tasks: Task[];
  members: TeamMember[];
};

export default function AnalyticsDashboard({
  projects,
  tasks,
  members,
}: AnalyticsDashboardProps) {
  const completedTasks = tasks.filter(
    (task) => task.status === "Completed"
  ).length;

  const inProgressTasks = tasks.filter(
    (task) => task.status === "In Progress"
  ).length;

  const pendingTasks = tasks.filter(
    (task) => task.status === "To Do"
  ).length;

  const highPriorityTasks = tasks.filter(
    (task) => task.priority === "High"
  ).length;

  const completionRate = tasks.length
    ? Math.round((completedTasks / tasks.length) * 100)
    : 0;

  const projectsWithProgress = projects.filter(
    (project) => project.progress !== null
  );

  const averageProgress = projectsWithProgress.length
    ? Math.round(
        projectsWithProgress.reduce(
          (total, project) => total + (project.progress ?? 0),
          0
        ) / projectsWithProgress.length
      )
    : 0;

  const projectStatuses = [
    {
      label: "Planning",
      count: projects.filter((p) => p.status === "Planning").length,
      color: "bg-yellow-500",
    },
    {
      label: "In Progress",
      count: projects.filter((p) => p.status === "In Progress").length,
      color: "bg-blue-500",
    },
    {
      label: "Completed",
      count: projects.filter((p) => p.status === "Completed").length,
      color: "bg-green-500",
    },
  ];

  const memberPerformance = useMemo(() => {
    return members.map((member) => {
      const assignedTasks = tasks.filter(
        (task) => task.assigneeId === member.id
      );

      const completed = assignedTasks.filter(
        (task) => task.status === "Completed"
      ).length;

      return {
        ...member,
        total: assignedTasks.length,
        completed,
        rate: assignedTasks.length
          ? Math.round((completed / assignedTasks.length) * 100)
          : 0,
      };
    });
  }, [members, tasks]);

  const cards = [
    {
      title: "Total Projects",
      value: projects.length,
      description: "Projects in workspace",
      icon: "📁",
    },
    {
      title: "Total Tasks",
      value: tasks.length,
      description: "All workspace tasks",
      icon: "📋",
    },
    {
      title: "Completion Rate",
      value: `${completionRate}%`,
      description: "Tasks completed",
      icon: "✅",
    },
    {
      title: "High Priority",
      value: highPriorityTasks,
      description: "Tasks needing attention",
      icon: "🔥",
    },
  ];

  return (
    <section className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div>
        <h2 className="text-xl font-bold text-gray-900">
          Analytics Dashboard
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Monitor project progress, task completion, and team performance.
        </p>
      </div>

      {/* SUMMARY CARDS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.title}
            className="rounded-xl border border-gray-200 bg-gray-50 p-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500">
                {card.title}
              </span>
              <span className="text-2xl">{card.icon}</span>
            </div>

            <p className="mt-3 text-3xl font-bold text-gray-900">
              {card.value}
            </p>

            <p className="mt-1 text-xs text-gray-500">
              {card.description}
            </p>
          </div>
        ))}
      </div>

      {/* TASK COMPLETION */}

      <div className="rounded-xl border border-gray-200 p-5">
        <h3 className="font-bold text-gray-800">
          Task Completion Overview
        </h3>

        <div className="mt-5 flex items-center justify-between">
          <span className="text-sm text-gray-600">
            Overall completion
          </span>
          <span className="font-bold text-blue-600">
            {completionRate}%
          </span>
        </div>

        <div className="mt-2 h-4 overflow-hidden rounded-full bg-gray-100">
          <div
            className="h-full rounded-full bg-blue-600 transition-all"
            style={{ width: `${completionRate}%` }}
          />
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <p className="text-2xl font-bold text-green-600">
              {completedTasks}
            </p>
            <p className="text-sm text-gray-500">Completed</p>
          </div>

          <div>
            <p className="text-2xl font-bold text-blue-600">
              {inProgressTasks}
            </p>
            <p className="text-sm text-gray-500">In Progress</p>
          </div>

          <div>
            <p className="text-2xl font-bold text-orange-500">
              {pendingTasks}
            </p>
            <p className="text-sm text-gray-500">To Do</p>
          </div>
        </div>
      </div>

      {/* PROJECT STATUS */}

      <div className="rounded-xl border border-gray-200 p-5">
        <h3 className="font-bold text-gray-800">
          Project Status Distribution
        </h3>

        <div className="mt-5 space-y-4">
          {projectStatuses.map((status) => {
            const percentage = projects.length
              ? (status.count / projects.length) * 100
              : 0;

            return (
              <div key={status.label}>
                <div className="mb-2 flex justify-between text-sm">
                  <span className="font-medium text-gray-700">
                    {status.label}
                  </span>
                  <span className="text-gray-500">
                    {status.count} projects
                  </span>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className={`h-full rounded-full ${status.color}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-5 border-t border-gray-100 pt-4">
          <p className="text-sm text-gray-500">
            Average project progress
          </p>
          <p className="mt-1 text-2xl font-bold text-gray-900">
            {averageProgress}%
          </p>
        </div>
      </div>

      {/* TEAM PERFORMANCE */}

      <div className="rounded-xl border border-gray-200 p-5">
        <h3 className="font-bold text-gray-800">
          Team Performance
        </h3>

        {memberPerformance.length === 0 ? (
          <p className="mt-4 text-sm text-gray-500">
            No team members available.
          </p>
        ) : (
          <div className="mt-4 space-y-5">
            {memberPerformance.map((member) => (
              <div key={member.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-gray-800">
                      {member.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {member.role}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-800">
                      {member.completed}/{member.total} completed
                    </p>
                    <p className="text-xs text-gray-500">
                      {member.rate}% completion
                    </p>
                  </div>
                </div>

                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-green-500 transition-all"
                    style={{ width: `${member.rate}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
