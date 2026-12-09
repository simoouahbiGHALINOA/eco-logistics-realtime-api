import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { TelemetryReading, Vehicle, validateTelemetry, validateVehicle } from "./domain.js";

const maximumBodyBytes = 1_048_576;

export function createApp(): Server {
  const vehicles = new Map<string, Vehicle>();
  const readings = new Map<string, TelemetryReading>();

  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url ?? "/", "http://localhost");
      if (request.method === "GET" && url.pathname === "/health") {
        return send(response, 200, { status: "ok", service: "eco-logistics-realtime-api" });
      }
      if (request.method === "GET" && url.pathname === "/vehicles") {
        return send(response, 200, { vehicles: [...vehicles.values()] });
      }
      if (request.method === "POST" && url.pathname === "/vehicles") {
        const vehicle = validateVehicle(await readJson(request));
        if (vehicles.has(vehicle.id)) return send(response, 409, { error: "vehicle id already exists" });
        if ([...vehicles.values()].some((item) => item.registration === vehicle.registration)) {
          return send(response, 409, { error: "registration already exists" });
        }
        vehicles.set(vehicle.id, vehicle);
        return send(response, 201, vehicle);
      }
      if (request.method === "POST" && url.pathname === "/telemetry") {
        const reading = validateTelemetry(await readJson(request));
        if (!vehicles.has(reading.vehicleId)) return send(response, 404, { error: "vehicle not found" });
        if (readings.has(reading.id)) return send(response, 409, { error: "telemetry id already exists" });
        readings.set(reading.id, reading);
        return send(response, 201, reading);
      }
      if (request.method === "GET" && url.pathname === "/telemetry") {
        const vehicleId = url.searchParams.get("vehicleId");
        const result = [...readings.values()].filter((item) => !vehicleId || item.vehicleId === vehicleId);
        return send(response, 200, { readings: result });
      }
      const vehicleTelemetry = url.pathname.match(/^\/vehicles\/([^/]+)\/telemetry$/);
      if (request.method === "GET" && vehicleTelemetry) {
        const vehicleId = decodeURIComponent(vehicleTelemetry[1]);
        if (!vehicles.has(vehicleId)) return send(response, 404, { error: "vehicle not found" });
        return send(response, 200, {
          readings: [...readings.values()].filter((item) => item.vehicleId === vehicleId),
        });
      }
      return send(response, 404, { error: "not found" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "invalid request";
      return send(response, message === "request body too large" ? 413 : 400, { error: message });
    }
  });
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  let text = "";
  let bytes = 0;
  for await (const chunk of request) {
    const data = typeof chunk === "string" ? chunk : Buffer.from(chunk);
    bytes += Buffer.byteLength(data);
    if (bytes > maximumBodyBytes) throw new Error("request body too large");
    text += data;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error("request body must be valid JSON");
  }
}

function send(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(body));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 4173);
  createApp().listen(port, "127.0.0.1", () => {
    console.log(`eco-logistics-realtime-api listening on http://127.0.0.1:${port}`);
  });
}
