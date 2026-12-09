export interface Vehicle {
  id: string;
  registration: string;
  make: string;
  model: string;
  addedAt: string;
}

export interface TelemetryReading {
  id: string;
  vehicleId: string;
  observedAt: string;
  latitude: number;
  longitude: number;
  speedKph: number;
  headingDegrees: number;
}

export function validateVehicle(input: unknown): Vehicle {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("vehicle must be an object");
  }
  const value = input as Record<string, unknown>;
  const id = requiredString(value.id, "id");
  const registration = requiredString(value.registration, "registration").toUpperCase();
  const make = requiredString(value.make, "make");
  const model = requiredString(value.model, "model");
  return { id, registration, make, model, addedAt: new Date().toISOString() };
}

export function validateTelemetry(input: unknown): TelemetryReading {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("telemetry reading must be an object");
  }
  const value = input as Record<string, unknown>;
  const observedAt = requiredString(value.observedAt, "observedAt");
  if (!Number.isFinite(Date.parse(observedAt))) throw new Error("observedAt must be a valid timestamp");
  const latitude = finiteNumber(value.latitude, "latitude");
  const longitude = finiteNumber(value.longitude, "longitude");
  const speedKph = finiteNumber(value.speedKph, "speedKph");
  const headingDegrees = finiteNumber(value.headingDegrees, "headingDegrees");
  if (latitude < -90 || latitude > 90) throw new Error("latitude must be between -90 and 90");
  if (longitude < -180 || longitude > 180) throw new Error("longitude must be between -180 and 180");
  if (speedKph < 0 || speedKph > 250) throw new Error("speedKph must be between 0 and 250");
  if (headingDegrees < 0 || headingDegrees >= 360) throw new Error("headingDegrees must be in [0, 360)");
  return {
    id: requiredString(value.id, "id"),
    vehicleId: requiredString(value.vehicleId, "vehicleId"),
    observedAt: new Date(observedAt).toISOString(),
    latitude,
    longitude,
    speedKph,
    headingDegrees,
  };
}

function requiredString(value: unknown, name: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${name} is required`);
  }
  return value.trim();
}

function finiteNumber(value: unknown, name: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${name} must be a finite number`);
  }
  return value;
}
