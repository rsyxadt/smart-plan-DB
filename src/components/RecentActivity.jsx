export default function RecentActivity({ logs }) {
  return (
    <section className="bg-white border border-[#e2e7e2] rounded-xl p-5">
      <h2 className="text-sm font-semibold text-[#162019] mb-3.5">Recent Activity</h2>
      <div className="space-y-3">
        {logs.map((log) => (
          <div key={log.id} className="flex items-start gap-3 text-xs">
            <span
              className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                log.type === 'warn'
                  ? 'bg-[#d97706]'
                  : log.type === 'action'
                  ? 'bg-[#163a28]'
                  : 'bg-[#93a399]'
              }`}
            />
            <div className="flex-1 min-w-0">
              <p className="text-[#162019] font-medium">{log.message}</p>
              <span className="text-[11px] text-[#5c6b61] tabular-nums">{log.time}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
