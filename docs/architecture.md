# Architecture

## Domain boundaries

`src/domain.ts` owns the `Vehicle` and `TelemetryReading` types and validates fleet identity, UTC timestamps, geographic coordinates, motion measurements, and field presence. The HTTP adapter in `src/server.ts` translates requests into domain values and maps validation, missing-vehicle, and duplicate conflicts to HTTP statuses.

## Request flow and state

The API uses Node's built-in HTTP server and a process-local map for vehicle and telemetry state. Telemetry ingestion requires a registered vehicle, rejects duplicate IDs, and supports fleet-wide or per-vehicle queries. The process-local store is intentionally volatile; replace the maps with a durable repository/event store before operating across restarts or multiple replicas.

Request bodies are JSON and capped at 1 MiB. The transport is loopback-bound by default; a production deployment should terminate TLS and provide authentication, authorization, rate limiting, and durable storage at its platform boundary.

## Verification

`npm run check` type-checks strict TypeScript; `npm run lint` runs ESLint; `npm test` builds and runs domain plus HTTP integration tests using ephemeral loopback ports. `docs/index.html` is a static project overview published through GitHub Pages.
