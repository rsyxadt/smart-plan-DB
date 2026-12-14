// Konfigurasi tunggal dashboard — samakan dengan firmware.
// Bisa dioverride lewat query string untuk demo tanpa rebuild:
//   ?broker=wss://host:port/mqtt&topic=pens/wmlta/2124600097/smartplant/v2
const params = new URLSearchParams(window.location.search);

const TOPIC_BASE =
  params.get('topic') || 'pens/wmlta/2124600097/smartplant/v2';

export const CONFIG = {
  // Browser WAJIB memakai wss:// saat halaman disajikan lewat https (GitHub Pages).
  brokerUrl: params.get('broker') || 'wss://broker.hivemq.com:8884/mqtt',

  topics: {
    telemetry: `${TOPIC_BASE}/telemetry`,
    control: `${TOPIC_BASE}/control`,
    ack: `${TOPIC_BASE}/ack`,
    status: `${TOPIC_BASE}/status`,
  },

  // Data dianggap basi bila tidak ada telemetry selama ini (firmware kirim tiap 2 s).
  staleMs: 6000,

  // Jumlah titik grafik yang disimpan di memori.
  historyPoints: 60,

  // Batas aman yang juga ditegakkan di firmware.
  setpoint: { low: 35, high: 45 },
  pumpMaxRuntimeSec: 60,
  minOffSec: 10,

  // HC-SR04 dipakai mengukur pertumbuhan tanaman, bukan level air.
  // Sensor dipasang di atas pot menghadap ke bawah, jadi tinggi tanaman =
  // plantMountCm - distance_cm. Isi dengan jarak sensor ke DASAR pot dalam cm.
  // Bila sensor justru dipasang di dasar pot menghadap ke atas, set 0 supaya
  // jarak terukur langsung dipakai sebagai tinggi.
  // Nilai ini hanya default: bisa diubah dari tab Settings tanpa build ulang,
  // karena tinggi tiang baru ditentukan saat alat dirakit.
  plantMountCm: 25,

  // Jeda sebelum setpoint dikirim ke ESP32 setelah slider berhenti digeser.
  // Tanpa jeda, satu kali geser mengirim puluhan perintah dan nilai di layar
  // tertinggal menunggu telemetry balik (2 s).
  setpointDebounceMs: 200,

  // Batas baris log yang disimpan untuk ekspor CSV.
  maxLogRows: 2000,
};

export const isSimulationDefault = params.get('sim') === '1';
