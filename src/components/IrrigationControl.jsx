import { useEffect, useRef, useState } from 'react';
import { Power, ShieldAlert, CheckCircle2, XCircle, Gauge } from 'lucide-react';
import { CONFIG } from '../config';

export default function IrrigationControl({
  pumpOn,
  buzzerOn,
  mode,
  setpoint,
  ack,
  disabled,
  onTogglePump,
  onSetMode,
  onChangeSetpoint,
  onSendRaw,
  onSimulateDropout,
  canSimulateDropout,
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const isAuto = mode === 'AUTO';

  // --- Setpoint realtime -------------------------------------------------
  // Slider digerakkan state lokal supaya angka mengikuti jari tanpa jeda.
  // Perintah baru dikirim setelah geseran berhenti (debounce), lalu nilai
  // disamakan lagi dengan laporan alat. Tanpa ini, satu kali geser mengirim
  // puluhan perintah dan angka di layar tertinggal menunggu telemetry (2 s).
  const [localSp, setLocalSp] = useState({ low: setpoint.low, high: setpoint.high });
  const sendTimerRef = useRef(null);
  const resyncTimerRef = useRef(null);
  const dirtyRef = useRef(false);
  const spRef = useRef(setpoint);

  useEffect(() => {
    spRef.current = { low: setpoint.low, high: setpoint.high };
  }, [setpoint.low, setpoint.high]);

  useEffect(() => {
    if (dirtyRef.current) return;
    setLocalSp({ low: setpoint.low, high: setpoint.high });
  }, [setpoint.low, setpoint.high]);

  useEffect(
    () => () => {
      clearTimeout(sendTimerRef.current);
      clearTimeout(resyncTimerRef.current);
    },
    []
  );

  const queueSetpoint = (next) => {
    dirtyRef.current = true;
    setLocalSp(next);
    clearTimeout(sendTimerRef.current);
    clearTimeout(resyncTimerRef.current);
    sendTimerRef.current = setTimeout(() => {
      onChangeSetpoint(next.low, next.high);
      // Setelah jeda aman, ambil lagi nilai dari alat: kalau perintah ditolak
      // slider kembali ke angka sebenarnya.
      resyncTimerRef.current = setTimeout(() => {
        dirtyRef.current = false;
        setLocalSp({ low: spRef.current.low, high: spRef.current.high });
      }, 2500);
    }, CONFIG.setpointDebounceMs);
  };

  const handleManualClick = () => {
    if (!pumpOn) setConfirmOpen(true);
    else onTogglePump(false);
  };

  return (
    <section className="bg-white border border-[#e2e7e2] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[#162019]">Irrigation Control</h2>
          <p className="text-xs text-[#5c6b61]">Kendali relay &amp; pompa air (GPIO 26)</p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-[#5c6b61]">Pompa:</span>
          <span
            className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
              pumpOn
                ? 'bg-[#eef6f0] text-[#163a28] border-[#cde3d3]'
                : 'bg-[#f6f7f4] text-[#5c6b61] border-[#e2e7e2]'
            }`}
          >
            {pumpOn ? 'ON' : 'OFF'}
          </span>
        </div>
      </div>

      {disabled && (
        <p className="text-xs text-[#b45309] bg-[#fef9c3] border border-[#fde047] rounded-lg px-3 py-2">
          Kontrol dinonaktifkan: ESP32 tidak terhubung. Perintah tidak akan sampai.
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
        {/* Mode */}
        <div className="p-3.5 rounded-lg border border-[#e2e7e2] bg-[#fafbfa] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#162019]">Mode Operasi</span>
            <div className="inline-flex rounded-md border border-[#e2e7e2] overflow-hidden">
              {['AUTO', 'MANUAL'].map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSetMode(m)}
                  className={`px-2.5 py-1 text-xs font-semibold transition-colors ${
                    mode === m ? 'bg-[#163a28] text-white' : 'bg-white text-[#162019] hover:bg-[#f1f4f1]'
                  } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <p className="text-[11px] text-[#5c6b61]">
            {isAuto
              ? `AUTO: pompa menyala bila tanah < ${localSp.low}%, mati bila ≥ ${localSp.high}%. Jeda minimum ${CONFIG.minOffSec} s, batas nyala ${CONFIG.pumpMaxRuntimeSec} s.`
              : 'MANUAL: pompa hanya mengikuti perintah dari dashboard ini.'}
          </p>
        </div>

        {/* Setpoint */}
        <div className="p-3.5 rounded-lg border border-[#e2e7e2] bg-[#fafbfa] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#162019]">Batas bawah (ON)</span>
            <span className="font-semibold tabular-nums">{localSp.low}%</span>
          </div>
          <input
            type="range"
            min="20"
            max="50"
            value={localSp.low}
            disabled={disabled}
            onChange={(e) =>
              queueSetpoint({
                low: Math.min(Number(e.target.value), localSp.high - 1),
                high: localSp.high,
              })
            }
            className="w-full accent-[#163a28] disabled:opacity-50"
          />
          <div className="flex items-center justify-between text-xs pt-1">
            <span className="font-medium text-[#162019]">Batas atas (OFF)</span>
            <span className="font-semibold tabular-nums">{localSp.high}%</span>
          </div>
          <input
            type="range"
            min="30"
            max="80"
            value={localSp.high}
            disabled={disabled}
            onChange={(e) =>
              queueSetpoint({
                low: localSp.low,
                high: Math.max(Number(e.target.value), localSp.low + 1),
              })
            }
            className="w-full accent-[#163a28] disabled:opacity-50"
          />
          <p className="text-[11px] text-[#5c6b61] leading-snug pt-1">
            Selisih {localSp.high - localSp.low}% adalah histeresis: pompa tidak
            berkedip nyala-mati di satu angka.
          </p>
        </div>

        {/* Aktuator */}
        <div className="p-3.5 rounded-lg border border-[#e2e7e2] bg-[#fafbfa] flex flex-col justify-between gap-3">
          <div className="text-xs text-[#5c6b61] space-y-1">
            <div>
              Relay GPIO 26: <strong className="text-[#162019]">{pumpOn ? 'ACTIVE' : 'IDLE'}</strong>
            </div>
            <div>
              Buzzer GPIO 25:{' '}
              <strong className={buzzerOn ? 'text-[#b45309]' : 'text-[#162019]'}>
                {buzzerOn ? 'BUNYI' : 'DIAM'}
              </strong>
            </div>
            <p className="text-[11px] leading-snug pt-1">
              Buzzer berbunyi saat tanah kering tetapi pompa tidak menyiram
              (mode MANUAL atau masih dalam jeda {CONFIG.minOffSec} s), dan saat
              proteksi aktif: pompa melewati {CONFIG.pumpMaxRuntimeSec} s atau
              tanah tidak naik setelah disiram.
            </p>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={handleManualClick}
            className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-semibold transition-colors ${
              pumpOn
                ? 'bg-[#b91c1c] text-white hover:bg-[#991b1b]'
                : 'bg-[#163a28] text-white hover:bg-[#1e4d35]'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <Power className="w-4 h-4" />
            <span>{pumpOn ? 'Stop Watering' : 'Manual Watering'}</span>
          </button>
        </div>
      </div>

      {/* Bukti acknowledgment (rubrik Paket 4) */}
      <div className="rounded-lg border border-[#e2e7e2] bg-[#fafbfa] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#162019] flex items-center gap-1.5">
            <Gauge className="w-3.5 h-3.5 text-[#4d7c63]" /> Acknowledgment MCU
          </span>
          <span className="text-[11px] text-[#5c6b61] tabular-nums">
            OK: {ack.ok} · Ditolak: {ack.error}
          </span>
        </div>
        {ack.last ? (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            {ack.last.ok ? (
              <CheckCircle2 className="w-4 h-4 text-[#163a28]" />
            ) : (
              <XCircle className="w-4 h-4 text-[#b91c1c]" />
            )}
            <code className="px-1.5 py-0.5 rounded bg-white border border-[#e2e7e2] text-[11px]">
              {ack.last.cmd}
            </code>
            <span className={ack.last.ok ? 'text-[#163a28]' : 'text-[#b91c1c]'}>
              {ack.last.ok ? 'ack_cmd' : `error_cmd: ${ack.last.message || 'ditolak'}`}
            </span>
            {ack.last.latency != null && (
              <span className="text-[#5c6b61] tabular-nums">· {ack.last.latency} ms</span>
            )}
            <span className="text-[#93a399] tabular-nums">· {ack.last.at}</span>
          </div>
        ) : (
          <p className="mt-2 text-[11px] text-[#5c6b61]">
            Belum ada perintah terkirim. Setiap perintah dibalas MCU dengan ack_cmd atau error_cmd.
          </p>
        )}

        {/* Tombol bukti pengujian — dipakai saat demo & lampiran laporan */}
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onSendRaw('ACTUATORS?')}
            className="px-2.5 py-1 rounded-md border border-[#e2e7e2] bg-white text-[11px] font-medium text-[#162019] hover:bg-[#f1f4f1] disabled:opacity-50"
          >
            Tanya status aktuator
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onSendRaw('LAMPU=ON')}
            className="px-2.5 py-1 rounded-md border border-[#fecaca] bg-white text-[11px] font-medium text-[#b91c1c] hover:bg-[#fef2f2] disabled:opacity-50"
          >
            Uji command invalid
          </button>
          {canSimulateDropout && (
            <button
              type="button"
              onClick={onSimulateDropout}
              className="px-2.5 py-1 rounded-md border border-[#fde047] bg-[#fef9c3] text-[11px] font-medium text-[#a16207] hover:bg-[#fef3c7]"
            >
              Simulasi link putus 12 s
            </button>
          )}
        </div>
      </div>

      {confirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#e2e7e2] rounded-xl max-w-sm w-full p-5 space-y-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-[#b45309] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-[#162019]">Konfirmasi Manual Watering</h3>
                <p className="text-xs text-[#5c6b61] mt-1">
                  Relay GPIO 26 akan aktif dan pompa berjalan maksimum {CONFIG.pumpMaxRuntimeSec} detik.
                  Mode berpindah ke MANUAL.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="px-3 py-1.5 rounded-lg border border-[#e2e7e2] text-xs font-medium text-[#5c6b61]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmOpen(false);
                  onTogglePump(true);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#163a28] text-white text-xs font-semibold"
              >
                Aktifkan Pompa
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
