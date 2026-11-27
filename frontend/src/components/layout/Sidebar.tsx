const navigationItems = [
  "Dashboard",
  "My Tasks",
  "Projects",
  "Teams",
  "Calendar",
  "Analytics",
  "Notifications",
  "Settings",
];

export default function Sidebar() {
  return (
    <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white p-6 md:block">
      <h1 className="text-2xl font-bold text-indigo-600">
        WorkSphere<span className="text-slate-900">.</span>
      </h1>

      <p className="mt-2 text-xs text-slate-500">
        PROJECT MANAGEMENT PLATFORM
      </p>

      <nav className="mt-10 space-y-2">
        {navigationItems.map((item, index) => (
          <a
            key={item}
            href="#"
            className={`block rounded-lg px-4 py-3 text-sm font-medium ${
              index === 0
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {item}
          </a>
        ))}
      </nav>

      <div className="mt-16 rounded-xl bg-indigo-50 p-4">
        <p className="text-sm font-semibold text-indigo-900">
          Need help?
        </p>
        <p className="mt-2 text-xs text-indigo-700">
          Manage your projects more efficiently with WorkSphere.
        </p>
      </div>
    </aside>
  );
}