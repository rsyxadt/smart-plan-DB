export default function SystemStatus({
  online,
  stale,
  source,
  mode,
  soilWarning,
  pumpOn,
  rssi,
  uptimeMs,
  seq,
  ackLatency,
  reconnects,
  ackOk,
  ackError,
  ahtOk,
  sr04Ok,
}) {
  const fmtUptime = (ms) => {
    const s = Math.floor((ms || 0) / 1000);
    const m = Math.floor(s / 60);
    return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };

  const items = [
    {
      name: 'Sumber data',
      status: source === 'live' ? 'MQTT' : 'Simulasi',
      ok: true,
    },
    {
      name: 'Koneksi ESP32',
      status: stale ? 'Data basi' : online ? 'Online' : 'Offline',
      ok: online && !stale,
    },
    {
      name: 'Mode kendali',
      status: mode,
      ok: mode === 'AUTO',
    },
    {
      name: 'Sensor tanah (ADC GPIO 34)',
      status: soilWarning ? 'Warning' : 'Normal',
      ok: !soilWarning,
    },
    // Kesehatan sensor diambil dari isi telemetry: firmware mengirim temp/hum 0
    // bila AHT10 gagal, dan distance -1 bila HC-SR04 tidak menerima pantulan.
    {
      name: 'AHT10 (I2C 0x38)',
      status: !online ? '—' : ahtOk ? 'Normal' : 'Tidak terbaca',
      ok: !online || ahtOk,
    },
    {
      name: 'HC-SR04 (GPIO 5/18)',
      status: !online ? '—' : sr04Ok ? 'Normal' : 'Tanpa pantulan',
      ok: !online || sr04Ok,
    },
    {
      name: 'Pompa (relay GPIO 26)',
      status: pumpOn ? 'Active' : 'Idle',
      ok: true,
    },
    {
      name: 'Sinyal Wi-Fi',
      status: rssi != null ? `${rssi} dBm` : '—',
      ok: rssi == null || rssi > -75,
    },
    {
      name: 'Latency ack rata-rata',
      status: ackLatency != null ? `${ackLatency} ms` : '—',
      ok: ackLatency == null || ackLatency < 500,
    },
    {
      name: 'Perintah OK / ditolak',
      status: `${ackOk} / ${ackError}`,
      ok: ackError === 0,
    },
    {
      name: 'Reconnect broker',
      status: `${reconnects}×`,
      ok: reconnects < 3,
    },
    {
      name: 'Uptime · seq',
      status: `${fmtUptime(uptimeMs)} · #${seq}`,
      ok: true,
    },
  ];

  return (
    <section className="bg-white border border-[#e2e7e2] rounded-xl p-5">
      <h2 className="text-sm font-semibold text-[#162019] mb-3.5">System Status</h2>
      <div className="divide-y divide-[#eef2ee]">
        {items.map((item) => (
          <div key={item.name} className="py-2.5 flex items-center justify-between text-xs gap-3">
            <span className="text-[#162019] font-medium">{item.name}</span>
            <span
              className={`px-2 py-0.5 rounded-full font-medium border whitespace-nowrap ${
                item.ok
                  ? 'bg-[#eef6f0] text-[#163a28] border-[#cde3d3]'
                  : 'bg-[#fef9c3] text-[#a16207] border-[#fde047]'
              }`}
            >
              {item.status}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
