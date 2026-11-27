
"use client";

import { useState, type FormEvent } from "react";
import type { TeamMember } from "@/components/team/TeamManager";

export type ProjectOption = {
  id: number;
  name: string;
};

export type Task = {
  id: number;
  projectId: number;
  title: string;
  description: string;
  priority: string;
  status: string;
  dueDate: string;
  assigneeId: number | null;
};

type TaskManagerProps = {
  projects: ProjectOption[];
  members: TeamMember[];
  tasks: Task[];
  onAddTask: (task: Omit<Task, "id">) => void;
  onUpdateTask: (id: number, task: Omit<Task, "id">) => void;
  onUpdateStatus: (id: number, status: string) => void;
  onDeleteTask: (id: number) => void;
};

const emptyForm = {
  title: "",
  description: "",
  projectId: "",
  priority: "Medium",
  dueDate: "",
  assigneeId: "",
};

export default function TaskManager({
  projects,
  members,
  tasks,
  onAddTask,
  onUpdateTask,
  onUpdateStatus,
  onDeleteTask,
}: TaskManagerProps) {
  const [showForm, setShowForm] = useState(false);
  const [viewingTask, setViewingTask] = useState<Task | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [filterProject, setFilterProject] = useState("all");

  const [form, setForm] = useState(emptyForm);

  function resetForm() {
    setForm(emptyForm);
    setEditingTask(null);
    setShowForm(false);
  }

  function openNewTask() {
    setForm({
      ...emptyForm,
      projectId: projects.length > 0 ? String(projects[0].id) : "",
    });
    setEditingTask(null);
    setShowForm(true);
  }

  function openEditTask(task: Task) {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description,
      projectId: String(task.projectId),
      priority: task.priority,
      dueDate: task.dueDate,
      assigneeId: task.assigneeId ? String(task.assigneeId) : "",
    });
    setShowForm(true);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.title.trim() || !form.projectId) return;

    const taskData: Omit<Task, "id"> = {
      title: form.title.trim(),
      description: form.description.trim(),
      projectId: Number(form.projectId),
      priority: form.priority,
      status: editingTask?.status ?? "To Do",
      dueDate: form.dueDate,
      assigneeId: form.assigneeId ? Number(form.assigneeId) : null,
    };

    if (editingTask) {
      onUpdateTask(editingTask.id, taskData);
    } else {
      onAddTask(taskData);
    }

    resetForm();
  }

  function handleDelete(task: Task) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${task.title}"?`
    );

    if (confirmed) {
      onDeleteTask(task.id);
    }
  }

  function getProjectName(projectId: number) {
    return projects.find((project) => project.id === projectId)?.name
      ?? "Unknown project";
  }

  function getAssigneeName(assigneeId: number | null) {
    if (assigneeId === null) return "Unassigned";

    return members.find((member) => member.id === assigneeId)?.name
      ?? "Unassigned";
  }

  const filteredTasks =
    filterProject === "all"
      ? tasks
      : tasks.filter((task) => task.projectId === Number(filterProject));

  const completedCount = tasks.filter(
    (task) => task.status === "Completed"
  ).length;

  const activeCount = tasks.filter(
    (task) => task.status !== "Completed"
  ).length;

  const unassignedCount = tasks.filter(
    (task) => task.assigneeId === null
  ).length;

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            Task Management
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Create tasks, track progress, and assign work to your team.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewTask}
          disabled={projects.length === 0}
          className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          + Add Task
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg bg-blue-50 p-4">
          <p className="text-sm text-blue-600">Active Tasks</p>
          <p className="mt-1 text-2xl font-bold text-blue-900">
            {activeCount}
          </p>
        </div>

        <div className="rounded-lg bg-green-50 p-4">
          <p className="text-sm text-green-600">Completed Tasks</p>
          <p className="mt-1 text-2xl font-bold text-green-900">
            {completedCount}
          </p>
        </div>

        <div className="rounded-lg bg-orange-50 p-4">
          <p className="text-sm text-orange-600">Unassigned Tasks</p>
          <p className="mt-1 text-2xl font-bold text-orange-900">
            {unassignedCount}
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="font-semibold text-gray-800">All Tasks</h3>

        <select
          value={filterProject}
          onChange={(event) => setFilterProject(event.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="all">All Projects</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="border-b bg-gray-50 text-gray-600">
            <tr>
              <th className="px-4 py-3">Task</th>
              <th className="px-4 py-3">Project</th>
              <th className="px-4 py-3">Assignee</th>
              <th className="px-4 py-3">Priority</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Due Date</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredTasks.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-10 text-center text-gray-500"
                >
                  No tasks found. Add a task to get started.
                </td>
              </tr>
            ) : (
              filteredTasks.map((task) => (
                <tr
                  key={task.id}
                  className="border-b border-gray-100 hover:bg-gray-50"
                >
                  <td className="px-4 py-4">
                    <p className="font-medium text-gray-900">
                      {task.title}
                    </p>
                    <p className="mt-1 max-w-xs truncate text-xs text-gray-500">
                      {task.description}
                    </p>
                  </td>

                  <td className="px-4 py-4 text-gray-600">
                    {getProjectName(task.projectId)}
                  </td>

                  <td className="px-4 py-4 text-gray-600">
                    {getAssigneeName(task.assigneeId)}
                  </td>

                  <td className="px-4 py-4">
                    <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-medium text-purple-700">
                      {task.priority}
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    <select
                      value={task.status}
                      onChange={(event) =>
                        onUpdateStatus(task.id, event.target.value)
                      }
                      className="rounded-lg border border-gray-300 px-2 py-1 text-xs"
                    >
                      <option value="To Do">To Do</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </td>

                  <td className="px-4 py-4 text-gray-600">
                    {task.dueDate || "Not set"}
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => setViewingTask(task)}
                        className="font-medium text-green-600 hover:text-green-800"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditTask(task)}
                        className="font-medium text-blue-600 hover:text-blue-800"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(task)}
                        className="font-medium text-red-600 hover:text-red-800"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <h2 className="mb-5 text-xl font-semibold text-gray-900">
              {editingTask ? "Edit Task" : "Create New Task"}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Task Title
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(event) =>
                    setForm({ ...form, title: event.target.value })
                  }
                  required
                  placeholder="Enter task title"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Description
                </label>
                <textarea
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  rows={3}
                  placeholder="Describe the task"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Project
                </label>
                <select
                  value={form.projectId}
                  onChange={(event) =>
                    setForm({ ...form, projectId: event.target.value })
                  }
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-2"
                >
                  <option value="">Select a project</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Assign To
                </label>
                <select
                  value={form.assigneeId}
                  onChange={(event) =>
                    setForm({ ...form, assigneeId: event.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-4 py-2"
                >
                  <option value="">Unassigned</option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name} ({member.role})
                    </option>
                  ))}
                </select>
                {members.length === 0 && (
                  <p className="mt-1 text-xs text-gray-500">
                    Add a team member before assigning tasks.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Priority
                  </label>
                  <select
                    value={form.priority}
                    onChange={(event) =>
                      setForm({ ...form, priority: event.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-4 py-2"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={(event) =>
                      setForm({ ...form, dueDate: event.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-4 py-2"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700"
                >
                  {editingTask ? "Save Changes" : "Create Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-xl font-semibold text-gray-900">
              Task Details
            </h2>

            <div className="mt-5 space-y-4">
              <div>
                <p className="text-sm text-gray-500">Task</p>
                <p className="font-medium text-gray-900">
                  {viewingTask.title}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">Description</p>
                <p className="text-gray-900">
                  {viewingTask.description || "No description"}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">Project</p>
                <p className="text-gray-900">
                  {getProjectName(viewingTask.projectId)}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">Assigned To</p>
                <p className="text-gray-900">
                  {getAssigneeName(viewingTask.assigneeId)}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">Priority and Status</p>
                <p className="text-gray-900">
                  {viewingTask.priority} · {viewingTask.status}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">Due Date</p>
                <p className="text-gray-900">
                  {viewingTask.dueDate || "Not set"}
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setViewingTask(null);
                  openEditTask(viewingTask);
                }}
                className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
              >
                Edit Task
              </button>

              <button
                type="button"
                onClick={() => setViewingTask(null)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
