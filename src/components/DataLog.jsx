import { Download, Database } from 'lucide-react';

export default function DataLog({ rows, onExport }) {
  const latest = [...rows].slice(-25).reverse();

  return (
    <section className="bg-white border border-[#e2e7e2] rounded-xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <h2 className="text-sm font-semibold text-[#162019] flex items-center gap-1.5">
            <Database className="w-4 h-4 text-[#4d7c63]" /> Data Logging
          </h2>
          <p className="text-xs text-[#5c6b61]">
            {rows.length} baris tersimpan di sesi ini (maksimum 2000). Ekspor untuk lampiran laporan.
          </p>
        </div>
        <button
          type="button"
          onClick={onExport}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#163a28] text-white text-xs font-semibold hover:bg-[#1e4d35]"
        >
          <Download className="w-3.5 h-3.5" /> Ekspor CSV
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-[#5c6b61] border-b border-[#e2e7e2]">
              <th className="py-2 pr-3 font-medium">Waktu</th>
              <th className="py-2 pr-3 font-medium">Seq</th>
              <th className="py-2 pr-3 font-medium">Soil %</th>
              <th className="py-2 pr-3 font-medium">Suhu °C</th>
              <th className="py-2 pr-3 font-medium">RH %</th>
              <th className="py-2 pr-3 font-medium">Tinggi cm</th>
              <th className="py-2 pr-3 font-medium">Pompa</th>
              <th className="py-2 font-medium">Mode</th>
            </tr>
          </thead>
          <tbody className="tabular-nums text-[#162019]">
            {latest.length === 0 && (
              <tr>
                <td colSpan={8} className="py-4 text-center text-[#93a399]">
                  Belum ada data. Nyalakan sumber MQTT atau simulasi.
                </td>
              </tr>
            )}
            {latest.map((r, i) => (
              <tr key={`${r.time}-${r.seq}-${i}`} className="border-b border-[#f1f4f1]">
                <td className="py-1.5 pr-3">{new Date(r.time).toLocaleTimeString('id-ID')}</td>
                <td className="py-1.5 pr-3">{r.seq}</td>
                <td className="py-1.5 pr-3">{r.soil_pct}</td>
                <td className="py-1.5 pr-3">{r.temp_c}</td>
                <td className="py-1.5 pr-3">{r.hum_pct}</td>
                <td className="py-1.5 pr-3">{r.height_cm ?? r.distance_cm}</td>
                <td className="py-1.5 pr-3">{r.pump ? 'ON' : 'OFF'}</td>
                <td className="py-1.5">{r.mode}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
