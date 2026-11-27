
"use client";

import { useState } from "react";

export type WorkflowRule = {
  id: number;
  name: string;
  trigger: "Task Created" | "Status Changed" | "Due Date Approaching";
  condition: string;
  action: "Create Notification" | "Change Priority" | "Assign Member";
  actionValue: string;
  enabled: boolean;
};

type WorkflowManagerProps = {
  rules: WorkflowRule[];
  onAddRule: (rule: Omit<WorkflowRule, "id">) => void;
  onUpdateRule: (id: number, rule: Omit<WorkflowRule, "id">) => void;
  onDeleteRule: (id: number) => void;
  onToggleRule: (id: number) => void;
};

const emptyForm = {
  name: "",
  trigger: "Task Created" as WorkflowRule["trigger"],
  condition: "Any",
  action: "Create Notification" as WorkflowRule["action"],
  actionValue: "",
  enabled: true,
};

export default function WorkflowManager({
  rules,
  onAddRule,
  onUpdateRule,
  onDeleteRule,
  onToggleRule,
}: WorkflowManagerProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);

  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEditForm = (rule: WorkflowRule) => {
    setEditingId(rule.id);
    setForm({
      name: rule.name,
      trigger: rule.trigger,
      condition: rule.condition,
      action: rule.action,
      actionValue: rule.actionValue,
      enabled: rule.enabled,
    });
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!form.name.trim()) {
      alert("Please enter a workflow name.");
      return;
    }

    if (
      (form.action === "Create Notification" ||
        form.action === "Assign Member") &&
      !form.actionValue.trim()
    ) {
      alert("Please enter a value for this action.");
      return;
    }

    if (editingId !== null) {
      onUpdateRule(editingId, form);
    } else {
      onAddRule(form);
    }

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const getTriggerIcon = (trigger: WorkflowRule["trigger"]) => {
    switch (trigger) {
      case "Task Created":
        return "➕";
      case "Status Changed":
        return "🔄";
      case "Due Date Approaching":
        return "⏰";
      default:
        return "⚡";
    }
  };

  const getActionDescription = (rule: WorkflowRule) => {
    if (rule.action === "Create Notification") {
      return `Create notification: ${rule.actionValue || "No message specified"}`;
    }

    if (rule.action === "Change Priority") {
      return `Change priority to ${rule.actionValue || "Not specified"}`;
    }

    return `Assign task to ${rule.actionValue || "Not specified"}`;
  };

  const enabledCount = rules.filter((rule) => rule.enabled).length;

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Workflow Automation
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Create rules to automate repetitive project tasks.
          </p>
        </div>

        <button
          onClick={openAddForm}
          className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          + Create Workflow
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Total Workflows</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">
            {rules.length}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Active Workflows</p>
          <p className="mt-2 text-3xl font-bold text-green-600">
            {enabledCount}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Disabled Workflows</p>
          <p className="mt-2 text-3xl font-bold text-gray-500">
            {rules.length - enabledCount}
          </p>
        </div>
      </div>

      {showForm && (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h3 className="mb-5 text-lg font-semibold text-gray-900">
            {editingId !== null ? "Edit Workflow" : "Create Workflow"}
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Workflow Name
              </label>
              <input
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                placeholder="Example: Notify when a task is completed"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  When this happens
                </label>
                <select
                  value={form.trigger}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      trigger: e.target.value as WorkflowRule["trigger"],
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  <option>Task Created</option>
                  <option>Status Changed</option>
                  <option>Due Date Approaching</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Condition
                </label>
                <select
                  value={form.condition}
                  onChange={(e) =>
                    setForm({ ...form, condition: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  <option value="Any">Any</option>
                  <option value="To Do">Status is To Do</option>
                  <option value="In Progress">Status is In Progress</option>
                  <option value="Completed">Status is Completed</option>
                  <option value="High">Priority is High</option>
                  <option value="Medium">Priority is Medium</option>
                  <option value="Low">Priority is Low</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Then perform this action
                </label>
                <select
                  value={form.action}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      action: e.target.value as WorkflowRule["action"],
                      actionValue: "",
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  <option>Create Notification</option>
                  <option>Change Priority</option>
                  <option>Assign Member</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Action Value
                </label>

                {form.action === "Change Priority" ? (
                  <select
                    value={form.actionValue}
                    onChange={(e) =>
                      setForm({ ...form, actionValue: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  >
                    <option value="">Choose priority</option>
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                ) : (
                  <input
                    value={form.actionValue}
                    onChange={(e) =>
                      setForm({ ...form, actionValue: e.target.value })
                    }
                    placeholder={
                      form.action === "Assign Member"
                        ? "Enter member name or ID"
                        : "Enter notification message"
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    required
                  />
                )}
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={form.enabled}
                onChange={(e) =>
                  setForm({ ...form, enabled: e.target.checked })
                }
                className="h-4 w-4 rounded"
              />
              Enable this workflow
            </label>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                {editingId !== null ? "Save Changes" : "Create Workflow"}
              </button>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="space-y-4">
        {rules.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
            <div className="text-4xl">⚡</div>
            <h3 className="mt-3 font-semibold text-gray-900">
              No workflows yet
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Create your first workflow to get started.
            </p>
          </div>
        ) : (
          rules.map((rule) => (
            <div
              key={rule.id}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-xl">
                    {getTriggerIcon(rule.trigger)}
                  </div>

                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {rule.name}
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Trigger: {rule.trigger}
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      Condition: {rule.condition}
                    </p>
                    <p className="mt-2 text-sm font-medium text-indigo-700">
                      Action: {getActionDescription(rule)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      rule.enabled
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {rule.enabled ? "Active" : "Disabled"}
                  </span>

                  <button
                    onClick={() => onToggleRule(rule.id)}
                    className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                  >
                    {rule.enabled ? "Disable" : "Enable"}
                  </button>

                  <button
                    onClick={() => openEditForm(rule)}
                    className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => {
                      if (window.confirm("Delete this workflow?")) {
                        onDeleteRule(rule.id);
                      }
                    }}
                    className="rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
