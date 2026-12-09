# eco-logistics-realtime-api

# ECO Logistics Realtime API

A strict TypeScript HTTP API for registering fleet vehicles and ingesting GPS/vehicle telemetry.

## Run and validate

Requires Node.js 22 or newer.

```sh
npm ci
npm run check
npm run lint
npm test
npm start
```

The service listens on `127.0.0.1:4173` by default. Override the port with `PORT`.

## API

- `GET /health` — service health
- `GET /vehicles` — registered fleet vehicles
- `POST /vehicles` — register `{ "id", "registration", "make", "model" }`
- `POST /telemetry` — ingest `{ "id", "vehicleId", "observedAt", "latitude", "longitude", "speedKph", "headingDegrees" }`
- `GET /telemetry?vehicleId=truck-1` — query telemetry, optionally by vehicle
- `GET /vehicles/{id}/telemetry` — telemetry for a registered vehicle

Telemetry validates timestamps, coordinate ranges, speed (0–250 km/h), heading, and the associated vehicle. Duplicate vehicle IDs/registrations and telemetry IDs are rejected. The current store is process-local memory; deployments that need durable history should connect a persistent event store.

Example:

```sh
curl -X POST http://127.0.0.1:4173/vehicles \
  -H 'content-type: application/json' \
  -d '{"id":"truck-1","registration":"AB-123","make":"Volvo","model":"FH"}'
```

See [architecture](docs/architecture.md) for boundaries and operational notes.
