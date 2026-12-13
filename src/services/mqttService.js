import mqtt from 'mqtt';
import { CONFIG } from '../config';

/**
 * Membungkus koneksi MQTT agar App.jsx hanya mengurus state.
 * - subscribe: telemetry, ack, status
 * - publish: control (JSON { cmd, ts })
 * - melaporkan status koneksi + jumlah reconnect ke UI
 */
export function createMqttService({ onStatus, onTelemetry, onAck, onLog }) {
  const client = mqtt.connect(CONFIG.brokerUrl, {
    clientId: 'SmartPlantWeb-' + Math.random().toString(16).slice(2, 8),
    clean: true,
    reconnectPeriod: 3000,
    connectTimeout: 8000,
  });

  let reconnects = 0;

  client.on('connect', () => {
    client.subscribe([CONFIG.topics.telemetry, CONFIG.topics.ack, CONFIG.topics.status]);
    onStatus({ state: 'online', reconnects });
    onLog?.(`MQTT terhubung ke ${CONFIG.brokerUrl}`, 'info');
  });

  client.on('reconnect', () => {
    reconnects += 1;
    onStatus({ state: 'connecting', reconnects });
  });

  client.on('offline', () => onStatus({ state: 'offline', reconnects }));
  client.on('error', (err) => {
    onStatus({ state: 'offline', reconnects });
    onLog?.(`MQTT error: ${err?.message || err}`, 'warn');
  });

  client.on('message', (topic, payload) => {
    let data;
    try {
      data = JSON.parse(payload.toString());
    } catch {
      onLog?.('Payload bukan JSON valid — diabaikan', 'warn');
      return;
    }

    if (topic === CONFIG.topics.telemetry) onTelemetry(data);
    else if (topic === CONFIG.topics.ack) onAck(data);
    else if (topic === CONFIG.topics.status) onStatus({ state: data.online ? 'online' : 'offline', reconnects });
  });

  return {
    publish(cmd) {
      if (!client.connected) return false;
      const ts = Date.now();
      client.publish(CONFIG.topics.control, JSON.stringify({ cmd, ts }));
      return ts;
    },
    isConnected: () => client.connected,
    end: () => client.end(true),
  };
}
