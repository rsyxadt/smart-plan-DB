import { useEffect, useRef, useState } from 'react';
import mqtt from 'mqtt';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import OverviewCards from './components/OverviewCards';
import PlantMonitor from './components/PlantMonitor';
import SensorCharts from './components/SensorCharts';
import IrrigationControl from './components/IrrigationControl';
import SystemStatus from './components/SystemStatus';
import RecentActivity from './components/RecentActivity';
import { generateInitialHistory, stepSensorReading } from './services/sensorService';

const nowTime = () =>
  new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isRealtime, setIsRealtime] = useState(false);
  const [mqttOnline, setMqttOnline] = useState(false);
  const mqttClientRef = useRef(null);

  const [range, setRange] = useState('1H');
  const [history, setHistory] = useState(() => generateInitialHistory('1H'));

  const [current, setCurrent] = useState({
    soil: 46.2,
    temp: 29.4,
    hum: 65.0,
    distance: 14.5,
  });
  const [prev, setPrev] = useState(current);
  const [lastUpdated, setLastUpdated] = useState(nowTime());

  const [pumpOn, setPumpOn] = useState(false);
  const [autoMode, setAutoMode] = useState(true);
  const [threshold, setThreshold] = useState(35);
  const [durationSec, setDurationSec] = useState(10);
  const [lastWatering, setLastWatering] = useState('Today, 07:30');
  const [unreadAlerts, setUnreadAlerts] = useState(1);
  const [toast, setToast] = useState(null);

  const [logs, setLogs] = useState([
    { id: 1, message: 'Sensor data received from ESP32', time: nowTime(), type: 'info' },
    { id: 2, message: 'System reconnect to MQTT broker 20.205.43.97', time: '07:28:10', type: 'info' },
  ]);

  const addLog = (message, type = 'info') => {
    setLogs((old) => [{ id: Date.now(), message, time: nowTime(), type }, ...old].slice(0, 8));
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    if (isRealtime) {
      const client = mqtt.connect('ws://20.205.43.97:8083/mqtt', {
        clientId: 'SmartPlantReact-' + Math.random().toString(16).slice(2, 8),
        clean: true,
        reconnectPeriod: 3000,
      });
      mqttClientRef.current = client;

      client.on('connect', () => {
        setMqttOnline(true);
        client.subscribe('pens/wmlta/2124600097/smartplant/telemetry');
        addLog('Connected to MQTT broker 20.205.43.97', 'info');
      });

      client.on('offline', () => setMqttOnline(false));

      client.on('message', (topic, message) => {
        if (topic !== 'pens/wmlta/2124600097/smartplant/telemetry') return;
        try {
          const data = JSON.parse(message.toString());
          setCurrent((curr) => {
            setPrev(curr);
            const next = {
              soil: Number(data.soil_pct ?? curr.soil),
              temp: Number(data.temp_c ?? curr.temp),
              hum: Number(data.hum_pct ?? curr.hum),
              distance: Number(data.height_cm ?? curr.distance),
            };
            const label = new Date().toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
            });
            setHistory((h) => [
              ...h.slice(1),
              { time: label, soil: next.soil, temp: next.temp, hum: next.hum },
            ]);
            setLastUpdated(nowTime());
            if (typeof data.pump === 'boolean') setPumpOn(data.pump);
            return next;
          });
        } catch (err) {
          console.error('Invalid MQTT JSON:', err);
        }
      });

      return () => {
        client.end();
        mqttClientRef.current = null;
        setMqttOnline(false);
      };
    }

    const timer = setInterval(() => {
      setCurrent((curr) => {
        setPrev(curr);
        const next = stepSensorReading(curr, pumpOn);
        const label = new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        });

        setHistory((h) => [
          ...h.slice(1),
          { time: label, soil: next.soil, temp: next.temp, hum: next.hum },
        ]);
        setLastUpdated(nowTime());

        if (autoMode && next.soil < threshold && !pumpOn) {
          setPumpOn(true);
          setLastWatering(`Today, ${nowTime().slice(0, 5)}`);
          addLog(`Soil moisture below threshold (${threshold}%) — Pump activated`, 'warn');
          setUnreadAlerts((a) => a + 1);
        } else if (pumpOn && next.soil >= threshold + 15) {
          setPumpOn(false);
          addLog('Automatic watering completed', 'action');
        }

        return next;
      });
    }, 3000);

    return () => clearInterval(timer);
  }, [isRealtime, pumpOn, autoMode, threshold]);

  const handleRangeChange = (newRange) => {
    setRange(newRange);
    setHistory(generateInitialHistory(newRange));
    showToast(`Chart range updated to ${newRange}`);
  };

  const handleTogglePump = (turnOn) => {
    setPumpOn(turnOn);
    if (isRealtime && mqttClientRef.current?.connected) {
      mqttClientRef.current.publish(
        'pens/wmlta/2124600097/smartplant/control',
        JSON.stringify({ pump: turnOn ? 'ON' : 'OFF' })
      );
    }
    if (turnOn) {
      setLastWatering(`Today, ${nowTime().slice(0, 5)}`);
      addLog('Pump activated manually', 'action');
      showToast('Water pump activated');
    } else {
      addLog('Pump stopped manually', 'action');
      showToast('Water pump stopped');
    }
  };

  const handleToggleMode = () => {
    const next = !autoMode;
    setAutoMode(next);
    showToast(`Switched to ${next ? 'Automatic' : 'Manual'} mode`);
    addLog(`Irrigation mode set to ${next ? 'Automatic' : 'Manual'}`, 'info');
  };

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
          online={isRealtime ? mqttOnline : true}
          lastUpdated={lastUpdated}
          unreadAlerts={unreadAlerts}
          isRealtime={isRealtime}
          onToggleSource={() => {
            const next = !isRealtime;
            setIsRealtime(next);
            showToast(next ? 'Switched to Realtime (MQTT)' : 'Switched to Simulation Mode');
          }}
          onToggleMenu={() => setSidebarOpen(true)}
          onClearAlerts={() => {
            setUnreadAlerts(0);
            showToast('Notifications cleared');
          }}
        />

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-5">
          {(activeTab === 'dashboard' || activeTab === 'sensors') && (
            <OverviewCards current={current} prev={prev} threshold={threshold} />
          )}

          {(activeTab === 'dashboard' || activeTab === 'plant') && (
            <PlantMonitor
              soil={current.soil}
              threshold={threshold}
              lastWatering={lastWatering}
            />
          )}

          {(activeTab === 'dashboard' || activeTab === 'history' || activeTab === 'sensors') && (
            <SensorCharts
              history={history}
              range={range}
              onRangeChange={handleRangeChange}
            />
          )}

          {(activeTab === 'dashboard' || activeTab === 'irrigation') && (
            <IrrigationControl
              pumpOn={pumpOn}
              autoMode={autoMode}
              threshold={threshold}
              durationSec={durationSec}
              onTogglePump={handleTogglePump}
              onToggleMode={handleToggleMode}
              onChangeThreshold={setThreshold}
              onChangeDuration={setDurationSec}
            />
          )}

          {(activeTab === 'dashboard' || activeTab === 'settings') && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <SystemStatus
                online={true}
                soilWarning={current.soil < threshold}
                pumpOn={pumpOn}
              />
              <RecentActivity logs={logs} />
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
