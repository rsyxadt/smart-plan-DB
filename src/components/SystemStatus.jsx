export default function SystemStatus({ online, soilWarning, pumpOn }) {
  const items = [
    { name: 'ESP32 Connection', status: online ? 'Online' : 'Offline', ok: online },
    { name: 'Soil Moisture Sensor (GPIO 34)', status: soilWarning ? 'Warning' : 'Normal', ok: !soilWarning },
    { name: 'AHT10 Sensor (I2C 0x38)', status: 'Normal', ok: true },
    { name: 'Ultrasonic Sensor (GPIO 5/18)', status: 'Normal', ok: true },
    { name: 'Water Pump (Relay GPIO 26)', status: pumpOn ? 'Active' : 'Normal', ok: true },
    { name: 'Wi-Fi Signal', status: online ? 'Normal (-58 dBm)' : 'Offline', ok: online },
  ];

  return (
    <section className="bg-white border border-[#e2e7e2] rounded-xl p-5">
      <h2 className="text-sm font-semibold text-[#162019] mb-3.5">System Status</h2>
      <div className="divide-y divide-[#eef2ee]">
        {items.map((item) => (
          <div key={item.name} className="py-2.5 flex items-center justify-between text-xs">
            <span className="text-[#162019] font-medium">{item.name}</span>
            <span
              className={`px-2 py-0.5 rounded-full font-medium border ${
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
