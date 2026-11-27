
"use client";

import { useState, type FormEvent } from "react";

export type Milestone = {
  id: number;
  projectId: number;
  title: string;
  description: string;
  dueDate: string;
  status: "Not Started" | "In Progress" | "Completed";
};

type ProjectOption = {
  id: number;
  name: string;
};

type MilestoneManagerProps = {
  projects: ProjectOption[];
  milestones: Milestone[];
  onAddMilestone: (milestone: Omit<Milestone, "id">) => void;
  onUpdateMilestone: (
    id: number,
    milestone: Omit<Milestone, "id">
  ) => void;
  onDeleteMilestone: (id: number) => void;
};

const emptyForm = {
  projectId: "",
  title: "",
  description: "",
  dueDate: "",
  status: "Not Started" as Milestone["status"],
};

export default function MilestoneManager({
  projects,
  milestones,
  onAddMilestone,
  onUpdateMilestone,
  onDeleteMilestone,
}: MilestoneManagerProps) {
  const [showModal, setShowModal] = useState(false);
  const [editingMilestone, setEditingMilestone] =
    useState<Milestone | null>(null);
  const [selectedProject, setSelectedProject] = useState("all");
  const [form, setForm] = useState(emptyForm);

  const openAddModal = () => {
    setEditingMilestone(null);
    setForm({
      ...emptyForm,
      projectId: projects[0] ? String(projects[0].id) : "",
    });
    setShowModal(true);
  };

  const openEditModal = (milestone: Milestone) => {
    setEditingMilestone(milestone);
    setForm({
      projectId: String(milestone.projectId),
      title: milestone.title,
      description: milestone.description,
      dueDate: milestone.dueDate,
      status: milestone.status,
    });
    setShowModal(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.title.trim() || !form.projectId) return;

    const milestoneData: Omit<Milestone, "id"> = {
      ...form,
      title: form.title.trim(),
      projectId: Number(form.projectId),
    };

    if (editingMilestone) {
      onUpdateMilestone(editingMilestone.id, milestoneData);
    } else {
      onAddMilestone(milestoneData);
    }

    setShowModal(false);
    setEditingMilestone(null);
    setForm(emptyForm);
  };

  const filteredMilestones =
    selectedProject === "all"
      ? milestones
      : milestones.filter(
          (milestone) =>
            milestone.projectId === Number(selectedProject)
        );

  const completedCount = milestones.filter(
    (milestone) => milestone.status === "Completed"
  ).length;

  const inProgressCount = milestones.filter(
    (milestone) => milestone.status === "In Progress"
  ).length;

  const getProjectName = (projectId: number) =>
    projects.find((project) => project.id === projectId)?.name ??
    "Deleted project";

  const getStatusStyle = (status: Milestone["status"]) => {
    switch (status) {
      case "Completed":
        return "bg-green-100 text-green-700";
      case "In Progress":
        return "bg-blue-100 text-blue-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <section className="mt-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-800">
            Project Milestones
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Track important project goals and deadlines.
          </p>
        </div>

        <button
          onClick={openAddModal}
          disabled={projects.length === 0}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          + Add Milestone
        </button>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg bg-gray-50 p-4">
          <p className="text-sm text-gray-500">Total Milestones</p>
          <p className="mt-1 text-2xl font-bold text-gray-900">
            {milestones.length}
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
          Filter by project
        </label>

        <select
          value={selectedProject}
          onChange={(event) => setSelectedProject(event.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 sm:w-72"
        >
          <option value="all">All Projects</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
      </div>

      {filteredMilestones.length === 0 ? (
        <div className="rounded-lg bg-gray-50 p-8 text-center">
          <p className="text-3xl">🎯</p>
          <p className="mt-2 font-semibold text-gray-700">
            No milestones found
          </p>
          <p className="mt-1 text-sm text-gray-500">
            Add a milestone to start tracking project goals.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredMilestones.map((milestone) => (
            <div
              key={milestone.id}
              className="rounded-lg border border-gray-200 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-gray-800">
                    {milestone.title}
                  </h3>

                  <p className="mt-1 text-sm text-gray-600">
                    {milestone.description || "No description provided"}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-3 text-xs text-gray-500">
                    <span>
                      Project: {getProjectName(milestone.projectId)}
                    </span>
                    <span>
                      Due: {milestone.dueDate || "Not set"}
                    </span>
                  </div>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                    milestone.status
                  )}`}
                >
                  {milestone.status}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  onClick={() => openEditModal(milestone)}
                  className="text-sm font-medium text-blue-700 hover:underline"
                >
                  Edit
                </button>

                <button
                  onClick={() => onDeleteMilestone(milestone.id)}
                  className="text-sm font-medium text-red-600 hover:underline"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <h3 className="mb-5 text-xl font-bold text-gray-900">
              {editingMilestone ? "Edit Milestone" : "Add Milestone"}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Project
                </label>

                <select
                  required
                  value={form.projectId}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      projectId: event.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900"
                >
                  <option value="">Select project</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Milestone Title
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
                  placeholder="e.g. Complete UI Design"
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
                  placeholder="Describe this milestone"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900"
                />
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

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Status
                </label>

                <select
                  value={form.status}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      status: event.target.value as Milestone["status"],
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900"
                >
                  <option value="Not Started">Not Started</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  {editingMilestone ? "Save Changes" : "Add Milestone"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
