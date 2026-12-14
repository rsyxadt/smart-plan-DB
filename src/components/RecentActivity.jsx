import { Eraser } from 'lucide-react';

export default function RecentActivity({ logs, onClear }) {
  return (
    <section className="bg-white border border-[#e2e7e2] rounded-xl p-5">
      <div className="flex items-center justify-between gap-3 mb-3.5">
        <h2 className="text-sm font-semibold text-[#162019]">
          Recent Activity
          {logs.length > 0 && (
            <span className="ml-2 text-[11px] font-normal text-[#93a399] tabular-nums">
              {logs.length}
            </span>
          )}
        </h2>
        <button
          type="button"
          onClick={onClear}
          disabled={logs.length === 0}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#e2e7e2] bg-white text-[11px] font-medium text-[#5c6b61] hover:bg-[#f1f4f1] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Eraser className="w-3.5 h-3.5" /> Bersihkan
        </button>
      </div>

      <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
        {logs.length === 0 && (
          <p className="text-[11px] text-[#93a399]">
            Belum ada aktivitas. Perintah, pergantian mode, dan perubahan pompa
            akan tercatat di sini.
          </p>
        )}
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
