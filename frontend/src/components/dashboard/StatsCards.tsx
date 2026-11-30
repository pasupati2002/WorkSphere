
type Stat = {
  title: string;
  value: string;
  change: string;
  description: string;
  icon: string;
};

type StatsCardsProps = {
  stats: Stat[];
};

export default function StatsCards({ stats }: StatsCardsProps) {
  return (
    <section className="mb-8">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-slate-900">
          Overview
        </h3>
        <p className="text-sm text-slate-500">
          Here&apos;s a summary of your workspace.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.title}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                {stat.title}
              </p>
              <span className="text-xl">{stat.icon}</span>
            </div>

            <div className="mt-4 flex items-end justify-between">
              <h4 className="text-3xl font-bold text-slate-900">
                {stat.value}
              </h4>

              <span className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
                {stat.change}
              </span>
            </div>

            <p className="mt-2 text-xs text-slate-400">
              {stat.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
