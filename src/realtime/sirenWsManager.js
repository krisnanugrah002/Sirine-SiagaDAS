import {
  buildSirenWsUrl,
  computeReconnectDelayMs,
  FALLBACK_POLL_INTERVAL_MS,
  WS_CLOSE_POLICY_VIOLATION,
} from './wsBackoff.js';

export class SirenWsManager {
  constructor({
    wsBaseUrl,
    dasId,
    token,
    onStatusChange,
    onMessage,
    onFallbackPoll,
    WebSocketClass = typeof WebSocket !== 'undefined' ? WebSocket : null,
  }) {
    this.wsBaseUrl = wsBaseUrl;
    this.dasId = dasId;
    this.token = token;
    this.onStatusChange = onStatusChange || (() => {});
    this.onMessage = onMessage || (() => {});
    this.onFallbackPoll = onFallbackPoll || (async () => {});
    this.WebSocketClass = WebSocketClass;

    this.socket = null;
    this.status = 'connecting';
    this.attempt = 0;
    this.reconnectTimer = null;
    this.pollTimer = null;
    this.destroyed = false;
    this.onlineHandler = null;
  }

  setStatus(nextStatus, errorMessage = '') {
    this.status = nextStatus;
    this.onStatusChange(nextStatus, errorMessage);
  }

  clearReconnectTimer() {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  stopFallbackPolling() {
    if (this.pollTimer !== null) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  startFallbackPolling() {
    if (this.destroyed || this.pollTimer !== null) {
      return;
    }
    this.onFallbackPoll().catch(() => {});
    this.pollTimer = setInterval(() => {
      if (!this.destroyed) {
        this.onFallbackPoll().catch(() => {});
      }
    }, FALLBACK_POLL_INTERVAL_MS);
  }

  scheduleReconnect() {
    if (this.destroyed || this.reconnectTimer !== null) {
      return;
    }
    const delayMs = computeReconnectDelayMs(this.attempt);
    this.attempt += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.destroyed) {
        this.connect();
      }
    }, delayMs);
  }

  start() {
    this.destroyed = false;
    if (typeof window !== 'undefined' && !this.onlineHandler) {
      this.onlineHandler = () => {
        if (!this.destroyed && this.status === 'polling') {
          this.attempt = 0;
          this.clearReconnectTimer();
          this.connect();
        }
      };
      window.addEventListener('online', this.onlineHandler);
    }
    this.connect();
  }

  connect() {
    if (this.destroyed) {
      return;
    }

    this.clearReconnectTimer();
    if (!this.WebSocketClass) {
      this.setStatus('polling', 'Browser tidak mendukung WebSocket.');
      this.startFallbackPolling();
      return;
    }

    if (this.socket && (this.socket.readyState === 0 || this.socket.readyState === 1)) {
      return;
    }

    this.setStatus(this.attempt === 0 ? 'connecting' : 'polling');
    const url = buildSirenWsUrl({
      wsBaseUrl: this.wsBaseUrl,
      dasId: this.dasId,
      token: this.token,
    });

    let ws;
    try {
      ws = new this.WebSocketClass(url);
    } catch (err) {
      this.setStatus('polling', err?.message || 'Gagal membuka koneksi WebSocket.');
      this.startFallbackPolling();
      this.scheduleReconnect();
      return;
    }

    this.socket = ws;

    ws.onopen = () => {
      if (this.destroyed || this.socket !== ws) {
        ws.close();
        return;
      }
      this.attempt = 0;
      this.clearReconnectTimer();
      this.stopFallbackPolling();
      this.setStatus('connected', '');
      // Sinkronkan active-alerts segera saat WS tersambung agar tidak ada alert terlewat
      this.onFallbackPoll().catch(() => {});
    };

    ws.onmessage = (event) => {
      if (this.destroyed || this.socket !== ws) {
        return;
      }
      try {
        const parsed = JSON.parse(event.data);
        this.onMessage(parsed);
      } catch {
        // Abaikan frame non-JSON
      }
    };

    ws.onerror = () => {
      // Penutupan koneksi ditangani oleh onclose
    };

    ws.onclose = (event) => {
      if (this.socket === ws) {
        this.socket = null;
      }
      if (this.destroyed) {
        return;
      }
      if (event?.code === WS_CLOSE_POLICY_VIOLATION) {
        this.stopFallbackPolling();
        this.clearReconnectTimer();
        this.setStatus(
          'auth_error',
          'Token WebSocket Sirine ditolak server (kode 1008).'
        );
        return;
      }

      this.setStatus('polling');
      this.startFallbackPolling();
      this.scheduleReconnect();
    };
  }

  reconnectNow() {
    if (this.destroyed) {
      return;
    }
    this.attempt = 0;
    this.clearReconnectTimer();
    if (this.socket) {
      try {
        this.socket.close();
      } catch {
        // Abaikan close error
      }
      this.socket = null;
    }
    this.connect();
  }

  sendJson(payload) {
    if (!this.socket || this.socket.readyState !== 1) {
      return false;
    }
    try {
      this.socket.send(JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  stop() {
    this.destroyed = true;
    this.clearReconnectTimer();
    this.stopFallbackPolling();

    if (typeof window !== 'undefined' && this.onlineHandler) {
      window.removeEventListener('online', this.onlineHandler);
      this.onlineHandler = null;
    }

    if (this.socket) {
      try {
        this.socket.close();
      } catch {
        // Abaikan close error
      }
      this.socket = null;
    }
  }
}
