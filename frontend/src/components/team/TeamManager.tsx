
"use client";

import { useState } from "react";

export type TeamMember = {
  id: number;
  name: string;
  email: string;
  role: string;
};

type TeamManagerProps = {
  members: TeamMember[];
  onAddMember: (member: Omit<TeamMember, "id"> & { password: string }) => void;
  onUpdateMember: (
    id: number,
    member: Omit<TeamMember, "id">
  ) => void;
  onDeleteMember: (id: number) => void;
};

export default function TeamManager({
  members,
  onAddMember,
  onUpdateMember,
  onDeleteMember,
}: TeamManagerProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingMember, setEditingMember] =
    useState<TeamMember | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Developer");

  function resetForm() {
    setName("");
    setEmail("");
    setPassword("");
    setRole("Developer");
    setEditingMember(null);
    setShowForm(false);
  }

  function openEdit(member: TeamMember) {
    setEditingMember(member);
    setName(member.name);
    setEmail(member.email);
    setRole(member.role);
    setShowForm(true);
  }

  function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!name.trim() || !email.trim()) return;

    const memberData = {
      name: name.trim(),
      email: email.trim(),
      role,
    };

    if (editingMember) {
      onUpdateMember(editingMember.id, memberData);
    } else {
      if (password.length < 8) return;
      onAddMember({ ...memberData, password });
    }

    resetForm();
  }

  function handleDelete(member: TeamMember) {
    const confirmed = window.confirm(
      `Are you sure you want to remove ${member.name}?`
    );

    if (confirmed) {
      onDeleteMember(member.id);
    }
  }

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            Team Members
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Manage the people working in your workspace.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
        >
          + Add Member
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg bg-blue-50 p-4">
          <p className="text-sm text-blue-600">
            Total Members
          </p>
          <p className="mt-1 text-2xl font-bold text-blue-900">
            {members.length}
          </p>
        </div>

        <div className="rounded-lg bg-purple-50 p-4">
          <p className="text-sm text-purple-600">
            Developers
          </p>
          <p className="mt-1 text-2xl font-bold text-purple-900">
            {members.filter((m) => m.role === "Developer").length}
          </p>
        </div>

        <div className="rounded-lg bg-green-50 p-4">
          <p className="text-sm text-green-600">
            Managers
          </p>
          <p className="mt-1 text-2xl font-bold text-green-900">
            {members.filter((m) => m.role === "Manager").length}
          </p>
        </div>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="border-b bg-gray-50 text-gray-600">
            <tr>
              <th className="px-4 py-3">Member</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>

          <tbody>
            {members.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-10 text-center text-gray-500"
                >
                  No team members yet. Add your first member.
                </td>
              </tr>
            ) : (
              members.map((member) => (
                <tr
                  key={member.id}
                  className="border-b border-gray-100 hover:bg-gray-50"
                >
                  <td className="px-4 py-4 font-medium text-gray-900">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700">
                        {member.name.charAt(0).toUpperCase()}
                      </div>
                      {member.name}
                    </div>
                  </td>

                  <td className="px-4 py-4 text-gray-600">
                    {member.email}
                  </td>

                  <td className="px-4 py-4">
                    <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-medium text-purple-700">
                      {member.role}
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => openEdit(member)}
                        className="font-medium text-blue-600 hover:text-blue-800"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(member)}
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
              {editingMember ? "Edit Member" : "Add Team Member"}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter full name"
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email address"
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-2"
                />
              </div>

              {!editingMember && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Initial Password
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    minLength={8}
                    required
                    autoComplete="new-password"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2"
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2"
                >
                  <option value="Developer">Developer</option>
                  <option value="Designer">Designer</option>
                  <option value="Manager">Manager</option>
                  <option value="Tester">Tester</option>
                  <option value="Admin">Admin</option>
                </select>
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
                  {editingMember ? "Save Changes" : "Add Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
