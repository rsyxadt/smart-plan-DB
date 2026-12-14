import { useCallback, useEffect, useRef, useState } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import OverviewCards from './components/OverviewCards';
import PlantMonitor from './components/PlantMonitor';
import SensorCharts from './components/SensorCharts';
import IrrigationControl from './components/IrrigationControl';
import SystemStatus from './components/SystemStatus';
import RecentActivity from './components/RecentActivity';
import DataLog from './components/DataLog';
import MountCalibration from './components/MountCalibration';
import { CONFIG, isSimulationDefault } from './config';
import { createMqttService } from './services/mqttService';
import { createSimEngine } from './services/simEngine';
import { generateInitialHistory } from './services/sensorService';

const nowTime = () =>
  new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

const emptyFrame = {
  seq: 0,
  soil_pct: 0,
  soil_adc: 0,
  soil_status: '--',
  temp_c: 0,
  hum_pct: 0,
  distance_cm: 0,
  pump: false,
  buzzer: false,
  mode: 'AUTO',
  sp_low: CONFIG.setpoint.low,
  sp_high: CONFIG.setpoint.high,
  cycle: 0,
  rssi: null,
  uptime_ms: 0,
};

// Tinggi tanaman dari bacaan HC-SR04. Sensor dipasang di atas pot menghadap ke
// bawah, jadi tinggi = jarak pemasangan - jarak terukur. Bila sensor dipasang
// di dasar pot menghadap ke atas, mount = 0 dan jarak terukur = tinggi.
// Nilai mount bisa diubah dari tab Settings tanpa rebuild, karena tinggi tiang
// baru diketahui setelah rangkaian alat selesai dirakit.
const MOUNT_KEY = 'smartplant.plantMountCm';

const readMountCm = () => {
  const raw = window.localStorage.getItem(MOUNT_KEY);
  // Number(null) = 0, jadi nilai kosong harus ditangani lebih dulu — kalau
  // tidak, dashboard baru selalu menganggap sensor dipasang di dasar pot.
  if (raw === null || raw === '') return CONFIG.plantMountCm;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : CONFIG.plantMountCm;
};

const toPlantHeight = (distanceCm, mountCm) => {
  const d = Number(distanceCm);
  if (!Number.isFinite(d) || d < 0) return 0;
  const raw = mountCm > 0 ? Math.max(0, mountCm - d) : d;
  // Dibulatkan ke 0,1 cm: tanpa ini, 25 − 13,1 tampil sebagai
  // 11.899999999999999 di kartu dan CSV.
  return Math.round(raw * 10) / 10;
};

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // 'live' = MQTT, 'sim' = mesin simulasi lokal
  const [source, setSource] = useState(isSimulationDefault ? 'sim' : 'live');
  const [conn, setConn] = useState({ state: 'connecting', reconnects: 0 });

  const [range, setRange] = useState('1H');
  const [history, setHistory] = useState(() => generateInitialHistory('1H'));

  const [frame, setFrame] = useState(emptyFrame);
  const [prevFrame, setPrevFrame] = useState(emptyFrame);
  const [lastMsgAt, setLastMsgAt] = useState(0);
  const [tick, setTick] = useState(() => Date.now());
  const [lastWatering, setLastWatering] = useState('—');
  const [mountCm, setMountCm] = useState(readMountCm);

  const [ack, setAck] = useState({ last: null, ok: 0, error: 0, latencies: [] });
  const [logs, setLogs] = useState([]);
  const [logRows, setLogRows] = useState([]);
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const [toast, setToast] = useState(null);

  const mqttRef = useRef(null);
  const simRef = useRef(null);
  const pendingRef = useRef(new Map());
  const pumpPrevRef = useRef(false);
  const deviceFlagRef = useRef(null);

  const addLog = useCallback((message, type = 'info') => {
    setLogs((old) => [{ id: `${Date.now()}-${Math.random()}`, message, time: nowTime(), type }, ...old].slice(0, 60));
  }, []);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }, []);

  // ---------- Jalur data tunggal untuk live & simulasi ----------
  const handleFrame = useCallback(
    (data) => {
      const next = {
        seq: Number(data.seq ?? 0),
        soil_pct: Number(data.soil_pct ?? 0),
        soil_adc: Number(data.soil_adc ?? 0),
        soil_status: data.soil_status ?? '--',
        temp_c: Number(data.temp_c ?? 0),
        hum_pct: Number(data.hum_pct ?? 0),
        distance_cm: Number(data.distance_cm ?? data.height_cm ?? 0),
        pump: Boolean(data.pump),
        buzzer: Boolean(data.buzzer),
        mode: (data.mode || 'AUTO').toUpperCase(),
        sp_low: Number(data.sp_low ?? CONFIG.setpoint.low),
        sp_high: Number(data.sp_high ?? CONFIG.setpoint.high),
        cycle: Number(data.cycle ?? 0),
        rssi: data.rssi ?? null,
        uptime_ms: Number(data.uptime_ms ?? 0),
      };

      setFrame((old) => {
        setPrevFrame(old);
        return next;
      });
      setLastMsgAt(Date.now());

      const label = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      setHistory((h) => [
        ...h.slice(-(CONFIG.historyPoints - 1)),
        {
          time: label,
          soil: next.soil_pct,
          temp: next.temp_c,
          hum: next.hum_pct,
          distance: next.distance_cm,
        },
      ]);

      // Log CSV (dipakai untuk ekspor bukti pengujian)
      setLogRows((rows) =>
        [
          ...rows,
          {
            time: new Date().toISOString(),
            seq: next.seq,
            soil_pct: next.soil_pct,
            soil_adc: next.soil_adc,
            temp_c: next.temp_c,
            hum_pct: next.hum_pct,
            distance_cm: next.distance_cm,
            pump: next.pump ? 1 : 0,
            buzzer: next.buzzer ? 1 : 0,
            mode: next.mode,
            sp_low: next.sp_low,
            sp_high: next.sp_high,
            rssi: next.rssi ?? '',
          },
        ].slice(-CONFIG.maxLogRows)
      );

      if (next.pump && !pumpPrevRef.current) {
        setLastWatering(`Today, ${nowTime().slice(0, 5)}`);
        addLog(`Pompa ON — soil ${next.soil_pct}% (mode ${next.mode})`, 'action');
      }
      if (!next.pump && pumpPrevRef.current) {
        addLog(`Pompa OFF — soil ${next.soil_pct}%`, 'action');
      }
      if (next.soil_status === 'KERING' && !next.pump) {
        setUnreadAlerts((a) => Math.min(a + 1, 9));
      }
      pumpPrevRef.current = next.pump;
    },
    [addLog]
  );

  const handleAck = useCallback(
    (data) => {
      const cmd = data.cmd || '?';
      const ok = (data.status || '').toLowerCase() === 'ok';
      const sentAt = Number(data.ts || pendingRef.current.get(cmd) || 0);
      const latency = sentAt ? Math.max(0, Date.now() - sentAt) : null;

      pendingRef.current.delete(cmd);
      setAck((old) => ({
        last: { cmd, ok, latency, message: data.message, at: nowTime() },
        ok: old.ok + (ok ? 1 : 0),
        error: old.error + (ok ? 0 : 1),
        latencies: latency != null ? [...old.latencies, latency].slice(-50) : old.latencies,
      }));

      if (ok) addLog(`ACK ${cmd} — ${latency != null ? `${latency} ms` : 'ok'}`, 'action');
      else addLog(`DITOLAK ${cmd} — ${data.message || 'error'}`, 'warn');
    },
    [addLog]
  );

  // ---------- Sumber data ----------
  useEffect(() => {
    if (source === 'live') {
      const service = createMqttService({
        onStatus: (s) => setConn(s),
        onTelemetry: handleFrame,
        onAck: handleAck,
        onDeviceStatus: (d) => {
          const val = Boolean(d?.online);
          if (deviceFlagRef.current !== val) {
            deviceFlagRef.current = val;
            addLog(
              val ? 'ESP32 melaporkan online (retained status)' : 'ESP32 melaporkan offline (last will)',
              val ? 'info' : 'warn'
            );
          }
        },
        onLog: addLog,
      });
      mqttRef.current = service;
      return () => {
        service.end();
        mqttRef.current = null;
      };
    }

    const engine = createSimEngine({ onFrame: handleFrame, onAck: handleAck, onLog: addLog });
    simRef.current = engine;
    engine.start();
    setConn({ state: 'online', reconnects: 0 });
    addLog('Mode simulasi aktif (tanpa hardware)', 'info');
    return () => {
      engine.stop();
      simRef.current = null;
    };
  }, [source, handleFrame, handleAck, addLog]);

  // Timer untuk deteksi data basi
  useEffect(() => {
    const id = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const stale = lastMsgAt > 0 && tick - lastMsgAt > CONFIG.staleMs;
  // Status perangkat ditentukan oleh kesegaran telemetry, bukan oleh status broker.
  const online = source === 'sim' ? !stale : lastMsgAt > 0 && !stale;
  const brokerOnline = source === 'sim' ? true : conn.state === 'online';
  // Broker tersambung tetapi belum ada satu pun frame telemetry masuk.
  const waiting = source === 'live' && brokerOnline && lastMsgAt === 0;
  const avgLatency = ack.latencies.length
    ? Math.round(ack.latencies.reduce((a, b) => a + b, 0) / ack.latencies.length)
    : null;

  // ---------- Aksi kontrol ----------
  const sendCommand = useCallback(
    (cmd) => {
      pendingRef.current.set(cmd, Date.now());
      addLog(`→ ${cmd}`, 'info');

      if (source === 'sim') {
        simRef.current?.command(cmd);
        return;
      }
      const sent = mqttRef.current?.publish(cmd);
      if (!sent) {
        pendingRef.current.delete(cmd);
        addLog('Gagal kirim: MQTT tidak terhubung', 'warn');
        showToast('MQTT belum terhubung — perintah tidak terkirim');
      }
    },
    [source, addLog, showToast]
  );

  const handleTogglePump = (turnOn) => {
    sendCommand(turnOn ? `PUMP=ON:${CONFIG.pumpMaxRuntimeSec}` : 'PUMP=OFF');
    if (turnOn) showToast('Perintah pompa ON dikirim');
  };

  const handleSetMode = (mode) => {
    sendCommand(`MODE=${mode}`);
    showToast(`Mode ${mode} dikirim ke ESP32`);
  };

  const handleChangeSetpoint = (low, high) => {
    sendCommand(`SETPOINT=${low},${high}`);
  };

  // Fault injection untuk demo & lampiran laporan (rubrik Paket 3: penanganan gangguan)
  const handleSimulateDropout = () => {
    if (source !== 'sim') return;
    simRef.current?.stop();
    addLog('Fault injection: link diputus 12 detik', 'warn');
    showToast('Link diputus 12 detik — amati banner data basi');
    setTimeout(() => {
      simRef.current?.start();
      addLog('Link pulih — telemetry kembali normal', 'info');
    }, 12500);
  };

  const handleExportCsv = () => {
    const rows = logRowsView;
    if (!rows.length) {
      showToast('Belum ada data untuk diekspor');
      return;
    }
    const header = Object.keys(rows[0]).join(',');
    const body = rows.map((r) => Object.values(r).join(',')).join('\n');
    const blob = new Blob([`${header}\n${body}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smartplant_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addLog(`CSV diekspor (${rows.length} baris)`, 'action');
  };

  const handleClearLogs = () => {
    setLogs([]);
    showToast('Recent activity dibersihkan');
  };

  // Tinggi tiang sensor baru diketahui setelah alat dirakit, jadi nilainya
  // disimpan di browser dan bisa diubah kapan saja tanpa build ulang.
  const handleMountChange = (value) => {
    const v = Math.max(0, Math.min(300, Number(value) || 0));
    setMountCm(v);
    window.localStorage.setItem(MOUNT_KEY, String(v));
  };

  const current = {
    soil: frame.soil_pct,
    temp: frame.temp_c,
    hum: frame.hum_pct,
    distance: frame.distance_cm,
    height: toPlantHeight(frame.distance_cm, mountCm),
  };
  const prev = {
    soil: prevFrame.soil_pct,
    temp: prevFrame.temp_c,
    hum: prevFrame.hum_pct,
    distance: prevFrame.distance_cm,
    height: toPlantHeight(prevFrame.distance_cm, mountCm),
  };

  // Tinggi diturunkan saat render, bukan disimpan per frame: mengubah tinggi
  // tiang di Settings langsung memperbaiki seluruh grafik dan tabel, tanpa
  // menunggu 60 frame baru masuk.
  const chartHistory = history.map((p) => ({
    ...p,
    height: toPlantHeight(p.distance, mountCm),
  }));
  const logRowsView = logRows.map((r) => ({
    ...r,
    height_cm: toPlantHeight(r.distance_cm, mountCm),
  }));

  // Kesehatan sensor diturunkan dari isi telemetry, bukan dari asumsi.
  // Firmware mengirim temp/hum = 0 bila AHT10 gagal, dan distance = -1 bila
  // HC-SR04 tidak menerima pantulan.
  const ahtOk = frame.temp_c !== 0 || frame.hum_pct !== 0;
  const sr04Ok = frame.distance_cm >= 0;

  return (
    <div className="min-h-screen flex bg-[#f6f7f4]">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          online={online}
          stale={stale}
          waiting={waiting}
          source={source}
          reconnects={conn.reconnects}
          brokerOnline={brokerOnline}
          lastUpdated={lastMsgAt ? nowTime() : '—'}
          latencyMs={avgLatency}
          unreadAlerts={unreadAlerts}
          onToggleSource={() => {
            const next = source === 'live' ? 'sim' : 'live';
            setSource(next);
            showToast(next === 'live' ? 'Sumber: MQTT (hardware)' : 'Sumber: simulasi');
          }}
          onToggleMenu={() => setSidebarOpen(true)}
          onClearAlerts={() => {
            setUnreadAlerts(0);
            showToast('Notifikasi dibersihkan');
          }}
        />

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-5">
          {waiting && (
            <div className="bg-[#fef9c3] border border-[#fde047] text-[#a16207] text-xs font-medium px-4 py-2.5 rounded-lg">
              Broker tersambung, menunggu telemetry pertama dari ESP32. Periksa topik di firmware
              (<code className="font-mono">pens/wmlta/2124600097/smartplant/v2</code>), daya alat, dan kredensial Wi-Fi.
            </div>
          )}

          {stale && (
            <div className="bg-[#fef2f2] border border-[#fecaca] text-[#b91c1c] text-xs font-medium px-4 py-2.5 rounded-lg">
              Data basi: tidak ada telemetry lebih dari {CONFIG.staleMs / 1000} detik. Periksa daya ESP32, Wi-Fi, dan broker.
            </div>
          )}

          {(activeTab === 'dashboard' || activeTab === 'sensors') && (
            <OverviewCards current={current} prev={prev} threshold={frame.sp_low} high={frame.sp_high} />
          )}

          {(activeTab === 'dashboard' || activeTab === 'plant') && (
            <PlantMonitor
              soil={current.soil}
              threshold={frame.sp_low}
              lastWatering={lastWatering}
              mode={frame.mode}
            />
          )}

          {(activeTab === 'dashboard' || activeTab === 'history' || activeTab === 'sensors') && (
            <SensorCharts history={chartHistory} range={range} onRangeChange={setRange} />
          )}

          {(activeTab === 'dashboard' || activeTab === 'irrigation') && (
            <IrrigationControl
              pumpOn={frame.pump}
              buzzerOn={frame.buzzer}
              mode={frame.mode}
              setpoint={{ low: frame.sp_low, high: frame.sp_high }}
              ack={ack}
              disabled={!online}
              onTogglePump={handleTogglePump}
              onSetMode={handleSetMode}
              onChangeSetpoint={handleChangeSetpoint}
              onSendRaw={sendCommand}
              onSimulateDropout={handleSimulateDropout}
              canSimulateDropout={source === 'sim'}
            />
          )}

          {activeTab === 'history' && <DataLog rows={logRowsView} onExport={handleExportCsv} />}

          {(activeTab === 'dashboard' || activeTab === 'settings') && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {activeTab === 'settings' && (
                <MountCalibration
                  mountCm={mountCm}
                  distanceCm={lastMsgAt > 0 ? current.distance : NaN}
                  heightCm={current.height}
                  onChange={handleMountChange}
                />
              )}
              <SystemStatus
                online={online}
                stale={stale}
                source={source}
                mode={frame.mode}
                soilWarning={frame.soil_pct < frame.sp_low}
                pumpOn={frame.pump}
                rssi={frame.rssi}
                uptimeMs={frame.uptime_ms}
                seq={frame.seq}
                ackLatency={avgLatency}
                reconnects={conn.reconnects}
                ackOk={ack.ok}
                ackError={ack.error}
                ahtOk={ahtOk}
                sr04Ok={sr04Ok}
              />
              <RecentActivity logs={logs} onClear={handleClearLogs} />
            </div>
          )}
        </main>
      </div>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#163a28] text-white text-xs font-medium px-4 py-2.5 rounded-lg border border-[#224d37] shadow-sm">
          {toast}
        </div>
      )}
    </div>
  );
}
