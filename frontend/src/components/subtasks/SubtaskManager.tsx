
"use client";

import { useState, type FormEvent } from "react";

export type Subtask = {
  id: number;
  taskId: number;
  title: string;
  description: string;
  assigneeId: number | null;
  priority: "Low" | "Medium" | "High";
  status: "To Do" | "In Progress" | "Completed";
  dueDate: string;
};

type TaskOption = {
  id: number;
  title: string;
};

type MemberOption = {
  id: number;
  name: string;
};

type SubtaskManagerProps = {
  tasks: TaskOption[];
  members: MemberOption[];
  subtasks: Subtask[];
  onAddSubtask: (subtask: Omit<Subtask, "id">) => void;
  onUpdateSubtask: (
    id: number,
    subtask: Omit<Subtask, "id">
  ) => void;
  onDeleteSubtask: (id: number) => void;
};

const emptyForm = {
  taskId: "",
  title: "",
  description: "",
  assigneeId: "",
  priority: "Medium" as Subtask["priority"],
  status: "To Do" as Subtask["status"],
  dueDate: "",
};

export default function SubtaskManager({
  tasks,
  members,
  subtasks,
  onAddSubtask,
  onUpdateSubtask,
  onDeleteSubtask,
}: SubtaskManagerProps) {
  const [showModal, setShowModal] = useState(false);
  const [editingSubtask, setEditingSubtask] =
    useState<Subtask | null>(null);
  const [selectedTask, setSelectedTask] = useState("all");
  const [form, setForm] = useState(emptyForm);

  const openAddModal = () => {
    setEditingSubtask(null);

    setForm({
      ...emptyForm,
      taskId: tasks[0] ? String(tasks[0].id) : "",
    });

    setShowModal(true);
  };

  const openEditModal = (subtask: Subtask) => {
    setEditingSubtask(subtask);

    setForm({
      taskId: String(subtask.taskId),
      title: subtask.title,
      description: subtask.description,
      assigneeId: subtask.assigneeId
        ? String(subtask.assigneeId)
        : "",
      priority: subtask.priority,
      status: subtask.status,
      dueDate: subtask.dueDate,
    });

    setShowModal(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.title.trim() || !form.taskId) return;

    const subtaskData: Omit<Subtask, "id"> = {
      taskId: Number(form.taskId),
      title: form.title.trim(),
      description: form.description.trim(),
      assigneeId: form.assigneeId
        ? Number(form.assigneeId)
        : null,
      priority: form.priority,
      status: form.status,
      dueDate: form.dueDate,
    };

    if (editingSubtask) {
      onUpdateSubtask(editingSubtask.id, subtaskData);
    } else {
      onAddSubtask(subtaskData);
    }

    setShowModal(false);
    setEditingSubtask(null);
    setForm(emptyForm);
  };

  const filteredSubtasks =
    selectedTask === "all"
      ? subtasks
      : subtasks.filter(
          (subtask) => subtask.taskId === Number(selectedTask)
        );

  const completedCount = subtasks.filter(
    (subtask) => subtask.status === "Completed"
  ).length;

  const inProgressCount = subtasks.filter(
    (subtask) => subtask.status === "In Progress"
  ).length;

  const getTaskName = (taskId: number) =>
    tasks.find((task) => task.id === taskId)?.title ??
    "Deleted task";

  const getMemberName = (memberId: number | null) =>
    memberId === null
      ? "Unassigned"
      : members.find((member) => member.id === memberId)?.name ??
        "Former team member";

  const getStatusStyle = (status: Subtask["status"]) => {
    switch (status) {
      case "Completed":
        return "bg-green-100 text-green-700";
      case "In Progress":
        return "bg-blue-100 text-blue-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const getPriorityStyle = (priority: Subtask["priority"]) => {
    switch (priority) {
      case "High":
        return "bg-red-100 text-red-700";
      case "Medium":
        return "bg-yellow-100 text-yellow-700";
      default:
        return "bg-green-100 text-green-700";
    }
  };

  const getTaskProgress = (taskId: number) => {
    const taskSubtasks = subtasks.filter(
      (subtask) => subtask.taskId === taskId
    );

    if (taskSubtasks.length === 0) return 0;

    const completed = taskSubtasks.filter(
      (subtask) => subtask.status === "Completed"
    ).length;

    return Math.round((completed / taskSubtasks.length) * 100);
  };

  return (
    <section className="mt-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-800">
            Subtask Management
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Break tasks into smaller, manageable activities.
          </p>
        </div>

        <button
          onClick={openAddModal}
          disabled={tasks.length === 0}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          + Add Subtask
        </button>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg bg-gray-50 p-4">
          <p className="text-sm text-gray-500">Total Subtasks</p>
          <p className="mt-1 text-2xl font-bold text-gray-900">
            {subtasks.length}
          </p>
        </div>

        <div className="rounded-lg bg-blue-50 p-4">
          <p className="text-sm text-blue-600">In Progress</p>
          <p className="mt-1 text-2xl font-bold text-blue-700">
            {inProgressCount}
          </p>
        </div>

        <div className="rounded-lg bg-green-50 p-4">
          <p className="text-sm text-green-600">Completed</p>
          <p className="mt-1 text-2xl font-bold text-green-700">
            {completedCount}
          </p>
        </div>
      </div>

      <div className="mb-5">
        <label className="mb-2 block text-sm font-medium text-gray-700">
          Filter by parent task
        </label>

        <select
          value={selectedTask}
          onChange={(event) => setSelectedTask(event.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 sm:w-80"
        >
          <option value="all">All Tasks</option>

          {tasks.map((task) => (
            <option key={task.id} value={task.id}>
              {task.title}
            </option>
          ))}
        </select>
      </div>

      {filteredSubtasks.length === 0 ? (
        <div className="rounded-lg bg-gray-50 p-8 text-center">
          <p className="text-3xl">📝</p>

          <p className="mt-2 font-semibold text-gray-700">
            No subtasks found
          </p>

          <p className="mt-1 text-sm text-gray-500">
            Add a subtask to break down your project work.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSubtasks.map((subtask) => (
            <div
              key={subtask.id}
              className="rounded-lg border border-gray-200 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-gray-800">
                    {subtask.title}
                  </h3>

                  <p className="mt-1 text-sm text-gray-600">
                    {subtask.description || "No description provided"}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-3 text-xs text-gray-500">
                    <span>
                      Parent task: {getTaskName(subtask.taskId)}
                    </span>

                    <span>
                      Assigned to: {getMemberName(subtask.assigneeId)}
                    </span>

                    <span>
                      Due: {subtask.dueDate || "Not set"}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${getPriorityStyle(
                      subtask.priority
                    )}`}
                  >
                    {subtask.priority}
                  </span>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                      subtask.status
                    )}`}
                  >
                    {subtask.status}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  onClick={() => openEditModal(subtask)}
                  className="text-sm font-medium text-blue-700 hover:underline"
                >
                  Edit
                </button>

                <button
                  onClick={() => {
                    if (
                      window.confirm(
                        `Delete subtask "${subtask.title}"?`
                      )
                    ) {
                      onDeleteSubtask(subtask.id);
                    }
                  }}
                  className="text-sm font-medium text-red-600 hover:underline"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-8 border-t border-gray-200 pt-6">
        <h3 className="mb-4 font-bold text-gray-800">
          Parent Task Progress
        </h3>

        <div className="space-y-4">
          {tasks.map((task) => {
            const progress = getTaskProgress(task.id);

            const taskSubtaskCount = subtasks.filter(
              (subtask) => subtask.taskId === task.id
            ).length;

            return (
              <div key={task.id}>
                <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm">
                  <span className="font-medium text-gray-700">
                    {task.title}
                  </span>

                  <span className="text-gray-500">
                    {progress}% ({taskSubtaskCount} subtasks)
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <h3 className="mb-5 text-xl font-bold text-gray-900">
              {editingSubtask ? "Edit Subtask" : "Add Subtask"}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Parent Task
                </label>

                <select
                  required
                  value={form.taskId}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      taskId: event.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900"
                >
                  <option value="">Select parent task</option>

                  {tasks.map((task) => (
                    <option key={task.id} value={task.id}>
                      {task.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Subtask Title
                </label>

                <input
                  required
                  value={form.title}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      title: event.target.value,
                    })
                  }
                  placeholder="e.g. Create homepage wireframes"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Description
                </label>

                <textarea
                  value={form.description}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      description: event.target.value,
                    })
                  }
                  rows={3}
                  placeholder="Describe this subtask"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Assign to
                </label>

                <select
                  value={form.assigneeId}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      assigneeId: event.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900"
                >
                  <option value="">Unassigned</option>

                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Priority
                  </label>

                  <select
                    value={form.priority}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        priority: event.target.value as Subtask["priority"],
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Status
                  </label>

                  <select
                    value={form.status}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        status: event.target.value as Subtask["status"],
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900"
                  >
                    <option value="To Do">To Do</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Due Date
                </label>

                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      dueDate: event.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingSubtask(null);
                  }}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  {editingSubtask ? "Save Changes" : "Add Subtask"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
