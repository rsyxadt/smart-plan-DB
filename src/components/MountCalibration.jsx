import { Ruler } from 'lucide-react';

// Kalibrasi pemasangan HC-SR04. Sensor di atas pot menghadap ke bawah, jadi
// tinggi tanaman = tinggi pemasangan - jarak terukur. Karena tinggi tiang baru
// ditentukan saat alat dirakit, angka ini dibuat bisa diubah dari UI.
export default function MountCalibration({ mountCm, distanceCm, heightCm, onChange }) {
  const valid = Number.isFinite(distanceCm) && distanceCm >= 0;

  return (
    <section className="bg-white border border-[#e2e7e2] rounded-xl p-5">
      <h2 className="text-sm font-semibold text-[#162019] flex items-center gap-1.5">
        <Ruler className="w-4 h-4 text-[#4d7c63]" /> Tinggi Pemasangan Sensor
      </h2>
      <p className="text-xs text-[#5c6b61] mt-1">
        Jarak dari muka sensor ke dasar pot. Dipakai untuk mengubah jarak HC-SR04 menjadi tinggi
        tanaman.
      </p>

      <div className="flex items-end gap-3 mt-4">
        <label className="flex-1">
          <span className="text-[11px] font-medium text-[#5c6b61]">Tinggi tiang</span>
          <div className="flex items-center gap-2 mt-1">
            <input
              type="number"
              min="0"
              max="300"
              step="0.5"
              value={mountCm}
              onChange={(e) => onChange(e.target.value)}
              className="w-24 px-2.5 py-1.5 rounded-lg border border-[#d8e0d8] text-sm tabular-nums text-[#162019] focus:outline-none focus:border-[#4d7c63]"
            />
            <span className="text-xs text-[#5c6b61]">cm</span>
          </div>
        </label>

        <div className="text-right">
          <span className="text-[11px] font-medium text-[#5c6b61]">Tinggi tanaman</span>
          <div className="text-xl font-semibold text-[#162019] tabular-nums">
            {valid ? heightCm.toFixed(1) : '—'}
            <span className="text-xs font-normal text-[#5c6b61] ml-1">cm</span>
          </div>
        </div>
      </div>

      <p className="text-[11px] text-[#5c6b61] mt-3 leading-relaxed">
        {mountCm > 0 ? (
          <>
            {mountCm} cm − {valid ? distanceCm.toFixed(1) : '—'} cm jarak terukur ={' '}
            {valid ? heightCm.toFixed(1) : '—'} cm. Isi <span className="font-mono">0</span> bila
            sensor dipasang di dasar pot menghadap ke atas — jarak terukur langsung menjadi tinggi.
          </>
        ) : (
          <>Mode dasar pot: jarak terukur langsung dipakai sebagai tinggi tanaman.</>
        )}
      </p>
    </section>
  );
}
