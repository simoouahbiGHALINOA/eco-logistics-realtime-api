import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../dist/server.js";
import { validateTelemetry, validateVehicle } from "../dist/domain.js";

async function withServer(run) {
  const server = createApp();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test("vehicle validation normalizes registration and rejects missing identity", () => {
  assert.equal(validateVehicle({ id: "truck-1", registration: "ab-123", make: "Volvo", model: "FH" }).registration, "AB-123");
  assert.throws(() => validateVehicle({ id: "", registration: "ab-123", make: "Volvo", model: "FH" }), /id is required/);
});

test("telemetry enforces geographic and motion bounds", () => {
  assert.throws(
    () => validateTelemetry({ id: "r1", vehicleId: "v1", observedAt: "2025-01-01T10:00:00Z", latitude: 91, longitude: 0, speedKph: 10, headingDegrees: 0 }),
    /latitude must be between/,
  );
  assert.throws(
    () => validateTelemetry({ id: "r1", vehicleId: "v1", observedAt: "not-a-date", latitude: 0, longitude: 0, speedKph: 10, headingDegrees: 0 }),
    /valid timestamp/,
  );
});

test("fleet API registers vehicles, accepts telemetry and filters by vehicle", async () => {
  await withServer(async (baseUrl) => {
    const created = await fetch(`${baseUrl}/vehicles`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: "truck-1", registration: "ab-123", make: "Volvo", model: "FH" }),
    });
    assert.equal(created.status, 201);
    const reading = await fetch(`${baseUrl}/telemetry`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: "gps-1", vehicleId: "truck-1", observedAt: "2025-01-01T10:00:00Z", latitude: 51.5, longitude: -0.1, speedKph: 74, headingDegrees: 90 }),
    });
    assert.equal(reading.status, 201);
    const result = await fetch(`${baseUrl}/vehicles/truck-1/telemetry`);
    assert.equal((await result.json()).readings.length, 1);
    const unknownVehicle = await fetch(`${baseUrl}/telemetry`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: "gps-2", vehicleId: "missing", observedAt: "2025-01-01T10:00:00Z", latitude: 0, longitude: 0, speedKph: 0, headingDegrees: 0 }),
    });
    assert.equal(unknownVehicle.status, 404);
  });
});
