
type Project = {
  id: number;
  name: string;
  description: string;
  progress: number;
  status: string;
  dueDate: string;
  team: string;
};

type RecentProjectsProps = {
  projects: Project[];
  onView: (project: Project) => void;
  onEdit: (project: Project) => void;
  onDelete: (project: Project) => void;
};

export default function RecentProjects({
  projects,
  onView,
  onEdit,
  onDelete,
}: RecentProjectsProps) {
  return (
    <section className="mb-8">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">
            Recent Projects
          </h3>
          <p className="text-sm text-slate-500">
            Track progress across your workspace.
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                  Project
                </th>
                <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                  Team
                </th>
                <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                  Progress
                </th>
                <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                  Status
                </th>
                <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                  Due Date
                </th>
                <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {projects.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-8 text-center text-sm text-slate-500"
                  >
                    No projects found. Create your first project!
                  </td>
                </tr>
              ) : (
                projects.map((project) => (
                  <tr key={project.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-900">
                        {project.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {project.description}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {project.team}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-blue-600"
                            style={{ width: `${project.progress}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-slate-600">
                          {project.progress}%
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                        {project.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {project.dueDate}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onView(project)}
                          className="text-xs font-medium text-blue-600 hover:text-blue-800"
                        >
                          View
                        </button>

                        <button
                          type="button"
                          onClick={() => onEdit(project)}
                          className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => onDelete(project)}
                          className="text-xs font-medium text-red-600 hover:text-red-800"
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
      </div>
    </section>
  );
}
