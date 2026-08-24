# PrintPulse Pro - Realtime Cloudflare Worker

The edge-native backend gateway for PrintPulse Pro, providing high-throughput telemetry ingestion, remote command routing, and duplex WebSocket state synchronization for 3D printer fleets.

---

## 🏛️ System Architecture

```
┌──────────────────────────────────────────────┐
│ CUSTOMER LOCAL NETWORK                       │
│                                              │
│  [3D Printer] (Klipper / Bambu / OctoPrint)  │
│         │                                    │
│         ▼ (Local LAN / USB / Serial)         │
│  [Local PrintPulse Connector Node]           │
│         │                                    │
│         ▼ Secure Outbound HTTPS / WSS        │
└─────────┼────────────────────────────────────┘
          │ (Internet)
          ▼
┌──────────────────────────────────────────────┐
│ CLOUDFLARE EDGE WORKER                       │
│                                              │
│  [printpulse-realtime Worker]                │
│         │                                    │
│         ├──► [PrinterSession Durable Object] │
│         │         │ (Duplex WebSocket sync)  │
│         ▼         ▼                          │
│  [Supabase DB] ◄──┘                          │
│         │                                    │
│         ▼ Realtime Subscription              │
│  [PrintPulse React Dashboard]                │
└──────────────────────────────────────────────┘
```

### Key Architectural Rules
1. **Outbound Only**: The cloud never initiates direct TCP connections into customer private IP subnets (`192.168.x.x`, `10.x.x.x`, `172.16.x.x`). The local connector initiates secure outbound connections to Cloudflare.
2. **Unified Data Schema**: Development simulation uses the exact same normalized telemetry schema and connector contracts as future physical hardware adapters.
3. **Zero Secret Leakage**: Database service keys, webhook secrets, and private auth tokens are kept strictly in Cloudflare Worker secrets and never exposed to the frontend.

---

## 🚀 Quickstart & Local Development

### 1. Prerequisites
- Node.js 18+
- [Cloudflare Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/)

### 2. Installation
```bash
cd printpulse-realtime
npm install
```

### 3. Running Locally
Start the local Worker dev server:
```bash
npm run dev
# or
npx wrangler dev
```
By default, Wrangler will bind to `http://localhost:8787` (or available local port).

---

## 📡 API Endpoints

### 1. Health & Version Checks

#### `GET /health`
Verifies Worker liveness.
```bash
curl http://localhost:8787/health
```
**Response (200 OK):**
```json
{
  "status": "ok",
  "service": "printpulse-realtime"
}
```

#### `GET /version`
Returns service metadata and runtime environment.
```bash
curl http://localhost:8787/version
```
**Response (200 OK):**
```json
{
  "service": "printpulse-realtime",
  "version": "0.1.0",
  "environment": "development",
  "apiVersion": "v1",
  "timestamp": "2026-08-23T20:55:00.000Z"
}
```

---

### 2. Printer Ingestion & Commands

#### `POST /api/printers/:printerId/connect`
Registers or validates an outbound connection from a local connector or simulator.
```bash
curl -X POST http://localhost:8787/api/printers/printer-voron-24/connect \
  -H "Content-Type: application/json" \
  -d '{
    "connectorType": "simulated",
    "connectorVersion": "1.0.0",
    "deviceInfo": {
      "model": "Voron 2.4 350mm",
      "manufacturer": "Custom Voron"
    }
  }'
```
**Response (200 OK):**
```json
{
  "success": true,
  "printerId": "printer-voron-24",
  "connection": "development",
  "service": "printpulse-realtime",
  "connectorType": "simulated",
  "message": "Development connection established. Outbound session ready for telemetry.",
  "timestamp": "2026-08-23T20:55:00.000Z"
}
```

---

#### `POST /api/printers/:printerId/telemetry`
Ingests normalized live telemetry. Validates numeric boundaries and schema integrity.
```bash
curl -X POST http://localhost:8787/api/printers/printer-voron-24/telemetry \
  -H "Content-Type: application/json" \
  -d '{
    "timestamp": "2026-08-23T20:55:00.000Z",
    "status": "printing",
    "nozzleTemperature": 215.4,
    "nozzleTargetTemperature": 215.0,
    "bedTemperature": 60.1,
    "bedTargetTemperature": 60.0,
    "chamberTemperature": 38.5,
    "printProgress": 42.5,
    "currentLayer": 51,
    "totalLayers": 120,
    "printSpeed": 100,
    "fanSpeed": 80,
    "estimatedTimeRemaining": 1420,
    "estimatedTotalTime": 2480,
    "filamentUsed": 7.8,
    "powerState": "on"
  }'
```
**Response (200 OK):**
```json
{
  "success": true,
  "printerId": "printer-voron-24",
  "message": "Telemetry accepted and processed.",
  "timestamp": "2026-08-23T20:55:00.000Z",
  "details": {
    "success": true,
    "message": "Telemetry received and broadcasted."
  }
}
```

---

#### `POST /api/printers/:printerId/command`
Dispatches a control command to the printer's active session.
Supported commands: `pause`, `resume`, `cancel`, `home`, `emergencyStop`, `preheat`, `coolDown`, `setTemperature`, `setSpeed`, `setFan`, `customGcode`, `reset`.

```bash
curl -X POST http://localhost:8787/api/printers/printer-voron-24/command \
  -H "Content-Type: application/json" \
  -d '{
    "command": "pause",
    "parameters": {
      "reason": "User requested filament change"
    }
  }'
```
**Response (200 OK):**
```json
{
  "success": true,
  "printerId": "printer-voron-24",
  "command": "pause",
  "dispatchedTo": "development_stub",
  "message": "Command \"pause\" accepted in development mode (no hardware connected).",
  "timestamp": "2026-08-23T20:55:00.000Z"
}
```

---

#### `GET /api/printers/:printerId/state`
Queries the cached session state stored inside the printer's Durable Object.
```bash
curl http://localhost:8787/api/printers/printer-voron-24/state
```

---

### 3. WebSocket Realtime Sync

#### `GET /api/printers/:printerId/ws` or `GET /ws/:printerId`
Upgrades an HTTP connection to a full-duplex WebSocket session.

- **Connector Node**: Sends live telemetry and receives incoming remote commands.
- **Dashboard Client**: Receives real-time telemetry broadcasts and dispatches commands.

**Wire Message Protocol:**
```json
{
  "type": "telemetry",
  "printerId": "printer-voron-24",
  "timestamp": "2026-08-23T20:55:00.000Z",
  "payload": { ... }
}
```

---

## 🔒 Authentication & Secrets

In production, authenticate requests using:
- Header: `Authorization: Bearer <CONNECTOR_AUTH_SECRET>`
- Or Header: `X-PrintPulse-Token: <CONNECTOR_AUTH_SECRET>`

Set production secrets via Wrangler:
```bash
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put CONNECTOR_AUTH_SECRET
```

---

## 📦 Deployment to Cloudflare

Deploy the worker to your Cloudflare account:
```bash
npm run deploy
# or
npx wrangler deploy
```
