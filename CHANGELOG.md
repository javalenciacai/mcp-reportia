# Changelog

## Sin publicar

- Documentación: la nota vigente de la v0.5.1 pasa a llamarse `2026-11-27-mcp-reportia-v0.5.1.md` (renombrado puro, mismo contenido) y `release-notes/README.md` se alinea con la regla unificada de nombres: toda nota publicada lleva su versión, distintivo `-integrada` para las absorbidas, guía de citas y fecha de una versión según el tipo de etiqueta.
- Documentación: el texto común de `release-notes/README.md` (nombres, nota `-integrada`, citas, fecha de una versión y redacción) se cita literal del canónico publicado en el repositorio del método, etiqueta `v0.5.6`.

- [Nota de versión](release-notes/2026-11-27-mcp-reportia-v0.5.1.md)

## v0.5.1

### Fix: `node_modules/.bin/mcp-reportia` (and local `npx mcp-reportia`) never started the server (REQ-MCP-BIN-01)

**Root cause**: `isMainEntrypoint()` in `src/server.ts` required `path.basename(process.argv[1])` to equal `server.js` before comparing resolved paths. npm's `bin` entry creates `node_modules/.bin/mcp-reportia` as a symlink to `dist/server.js`; Node does not resolve symlinks in `process.argv[1]`, so when the process is launched through that symlink (or through `npx`, which resolves the same symlink), `argv[1]`'s basename is `mcp-reportia`, never `server.js`. The basename check failed before any path comparison ran, `main()` was never invoked, and the process exited with code 0 and empty stdout — `node dist/server.js` run directly was unaffected, since `argv[1]` is already the real file in that case. Measured on Linux in all 17 published versions (`0.1.0`, `0.1.1`, `0.1.3` to `0.1.6`, `0.2.0`, `0.2.1`, `0.3.0` to `0.3.7` and `0.5.0`; no other versions are listed in npm): each was installed in a clean directory and `node_modules/.bin/mcp-reportia` produced no response to `initialize`, while `node <package>/dist/server.js` did respond.

**Fix**: both sides of the comparison are now resolved with `fs.realpathSync` (falling back to `path.resolve` if it throws) before the basename and path checks run, so a symlinked `argv[1]` is compared against the real target file it points to. The existing Windows / Git Bash POSIX-vs-native path normalization (`normalizeForCompare`) was kept, and the vitest import case (where `main()` must not run) is unchanged; what changed is the order: `realpathSync` now runs first, on every platform including Windows, and the normalization compares its result.

**Known limitation**: verified on Linux with the installed package; Windows was not retested. On Windows the previous Git Bash path normalizer was kept, but it now runs after `realpathSync` (with `path.resolve` fallback), which is new behavior there and has not been exercised on Windows.

**Tests**: new `scripts/bin-install-smoke.mjs`, chained into `test:smoke` (so it runs in CI): packs the current `package.json` with `npm pack`, installs the tarball in a clean temporary directory with no workspace, and sends `initialize` through (a) the npm bin symlink, (b) `npx --no-install`, and (c) `node dist/server.js` inside the installed package, failing closed if any path doesn't respond with the expected `serverInfo.version`.

### Fix: real package version reported at `initialize` and in the User-Agent (REQ-MCP-VERSION-01)

**Root cause**: `src/server.ts:14` (`new McpServer({ name: 'mcp-reportia', version: '0.1.0' })`), `src/client.ts:114` (`CLIENT_VERSION`) and `src/config.ts` (default `userAgent`, two call sites) hardcoded the version of the very first release. Every subsequent bump (0.3.x–0.5.0) updated `package.json` but never these three sites, so `initialize` and the outgoing `User-Agent` header kept reporting `0.1.0` regardless of the installed version.

**Fix**: new `src/package-info.ts` reads `version` from `package.json` once at module load (`PACKAGE_VERSION`), resolved relative to the module's own directory so it works both from `src/` (tests) and `dist/` (build). `server.ts`, `client.ts` and `config.ts` now import it instead of hardcoding a literal. `server.json`'s `REPORTIA_USER_AGENT` description no longer names a fixed version either. The observable differences are the reported version string in three places: `serverInfo.version` at `initialize`, `client.version` in the `reportia_health` result (`0.1.0` → `0.5.1`), and the default `User-Agent` header sent to Reportia (`mcp-reportia/0.1.0` → `mcp-reportia/0.5.1`, unless `REPORTIA_USER_AGENT` is set). `reportia_health` is therefore the one tool whose output changes; no other tool changes.

**Tests**: new `tests/package-version.test.ts` pins `PACKAGE_VERSION` against `package.json`, the MCP `initialize` handshake's `serverInfo.version`, and the default `User-Agent`/`client.version`.

### Fix: `test:integration` no longer calls the real Reportia API (REQ-MCP-TEST-01)

**Root cause**: `scripts/integration-smoke.mjs` defaulted `baseUrl` to the production Reportia URL when no argument was given, so `npm run test:integration` made live, unauthenticated HTTP calls to production (`GET /api/health`, `GET /api/auth/me` with a fake token) every time it ran with no arguments.

**Fix**: the script now starts its own minimal HTTP mock on `127.0.0.1` (OS-assigned free port), runs the same handshake and tool calls against it, and shuts it down afterward — no network call ever leaves the machine. An explicit `baseUrl` argument is still accepted, but the script now validates it is loopback (`127.0.0.1`/`localhost`/`::1`) and exits with an error (fail closed) before starting anything, child process included, if it isn't.

### Docs: `server.json` description and README account-name wording

- `server.json`'s top-level `description` was 159 characters; the MCP registry's publish step rejects descriptions over 100 and had started failing with HTTP 422. Shortened to 96 characters while keeping the same scope (accounting, SIIGO, income statement with provenance, read-only profile).
- `README.md`: corrected a stale claim that `accountName` is always `null` in the income-statement movement rows. When the connected Reportia backend already includes account-name mapping, Reportia returns the company's own account-mapping description there (or `null` if the company never mapped that code, or if the mapped description is empty), and a leaf's `label` includes it (`"<code> · <name>"`) when present; on a Reportia backend without that mapping, `accountName` keeps coming back `null` for every account. No code change — the tool already accepted and propagated this field; only the documentation was wrong.
- `README.md`, `release-notes/` and `server.json`: every client configuration and quick-start command now uses the scoped package name `@james.valencia/mcp-reportia` (`npx -y mcp-reportia` fails with `E404`: `mcp-reportia` is only the bin name). The "Flujo de release" section was rewritten to match `publish.yml` (it described Trusted Publishing as pending and promised that `npm version` updates `server.json`; the workflow publishes with `NPM_TOKEN` and `--provenance`, and syncs `server.json` itself). The default of `REPORTIA_DOWNLOAD_DIR` is documented as `<os tmpdir>/mcp-reportia` (it said `./downloads`, here and in `server.json`; the code never used it); `REPORTIA_MAX_DOWNLOAD_BYTES` is now in the table; backend-dependent figures (rate limit, row budget, cache window, `nit` shape) are worded as what Reportia did in the version tested, not as guarantees of this package. Test and architecture sections match the current scripts and files.
- `README.md`: corrige la frase que describía un movimiento sin `nit` como si Reportia aún emitiera `null`; `nit` siempre es cadena (`""` si el movimiento no tiene tercero). Prueba permanente (`third.nit` vacío pasa; nulo o ausente falla cerrado con `UPSTREAM_CONTRACT_MISMATCH`).

## v0.5.0 - fecha de publicación: la de la etiqueta v0.5.0

Incluye el perfil de solo lectura (que estaba previsto para 0.4.0, que no se publica por separado) y la tool de estado de resultados.

### Estado de resultados con procedencia

- **Nueva** `reportia_income_statement_get` (`src/tools/income-statement.ts`): estado de resultados de un periodo (`dateFrom`/`dateTo`, inclusivos) con la procedencia de cada total (`provenance.filter`, `movementCount`, movimientos de muestra por cuenta y `remainder` de lo que no cupo). Con `account` devuelve el desglose paginado de una línea (`limit`/`offset`). Solo `GET`; clasificada en `READ_ONLY_TOOLS`.
- La respuesta de Reportia se propaga **sin reescribir ni recalcular** (importes como cadenas decimales exactas), más `query` (eco) y `warnings`. Validación no estricta: exige los campos del contrato y tolera los nuevos; si falta alguno, o la `schemaVersion` no se conoce, responde `UPSTREAM_CONTRACT_MISMATCH`.
- `movementsPerAccount` (0–50, por defecto 5) se envía siempre explícito. Una sola capa de truncado, la de Reportia; la tool solo responde `OUTPUT_TOO_LARGE` (sin datos parciales) si la salida supera 2 MiB.
- Empresa como el resto de las tools de consulta: `companyId` de la entrada, si no `REPORTIA_COMPANY_ID`, si ninguno `MISSING_COMPANY_ID` (sin llamar a la API); con `REPORTIA_READ_ONLY=true` rige el candado de empresa. `companyId` nunca viaja en la consulta.
- Errores de Reportia mapeados: 400 → `INVALID_INPUT`, 401 → `AUTH_ERROR`, 404 → `NOT_FOUND` (con `details.upstreamCode`), 429 → `RATE_LIMITED` (sin reintento), 5xx → `UNEXPECTED`. Periodo inválido o invertido (`INVALID_INPUT` / `INVALID_DATE_RANGE`) se rechaza sin llamar a la API.
- **Límites declarados (solo documentación):** el tope de 2 MiB se mide sobre el texto; en la conexión la respuesta puede ocupar hasta casi el triple (≈3 veces) su tamaño en texto según el contenido, porque el protocolo la envía dos veces, en texto y de forma estructurada, y escapa algunos caracteres. Y si Reportia devuelve terceros o documentos de un movimiento incompletos (sin `nit`, o sin tipo o código de documento), la validación responde `UPSTREAM_CONTRACT_MISMATCH` aunque los totales sean correctos. Sin cambio de comportamiento.
- **Perfil de solo lectura y totales:** el catálogo pasa de 66 a **67** tools y el perfil de solo lectura de 37 a **38** (`read-only-tools.json` regenerado). `README.md` documenta la tool y `server.json` ajusta los conteos.

- **Pruebas:** nueva prueba que fija que las entradas de `unclassified[]` con clave alfanumérica (por ejemplo `41A`, `4A`) y selector `account: null` se propagan intactas y no provocan peticiones de desglose, y que una hoja del árbol con `account: null` sigue siendo `UPSTREAM_CONTRACT_MISMATCH`. Sin cambios en el código de la tool.

### Perfil de solo lectura y lista canónica

- **Nuevo** `REPORTIA_READ_ONLY` (ausente o vacío = `false`; cualquier otro valor distinto de `true|false|1|0` (sin importar mayúsculas) impide arrancar con `ConfigError`). Con `true`, `createMcpServer` registra solo las 38 tools de `READ_ONLY_TOOLS`; una tool no registrada la rechaza el SDK (`-32602 Tool … not found`) sin llamar a la API.
- **Nuevo** `src/read-only-tools.ts`: tres listas explícitas (`READ_ONLY_TOOLS` 38, `SENSITIVE_READ_TOOLS` 3, `MUTATING_TOOLS` 26) que suman las 67 tools. Un test de exhaustividad falla si una tool nueva no se clasifica. No se deriva de `destructive`: no cubre 11 mutantes: los 10 create/update de mapeos y reportes de centro de costo, y `logout`.
- **Nuevo** `read-only-tools.json` en la raíz del paquete (incluido en `files`): `{ schemaVersion: 1, profile: "read-only", tools: [...] }`.
- **Seguridad**: el perfil deja fuera tres lecturas de configuración sensibles (clasificadas como `SENSITIVE_READ_TOOLS`).
- **Candado de empresa**: con el perfil activo y `REPORTIA_COMPANY_ID`, un `companyId` de entrada distinto falla con `COMPANY_MISMATCH` (`ToolContext.lockCompany`). Sin el perfil, sin cambios.
- **CI**: paso `test:smoke:readonly` (38 tools con el flag; valor inválido no arranca). `server.json` alineado con el paquete (versión, descripción, variable nueva).
- **Compatibilidad**: sin la variable, las 66 tools de 0.3.7 se comportan igual y se suma la de estado de resultados (67; semver minor). El chat de producción no activa el perfil y no cambia.

### Dependencias

- Actualización de dependencias de runtime por avisos de seguridad: `@modelcontextprotocol/sdk` 1.30.0 → 1.32.2 (versión exacta), `undici` 6.28.0 → 6.29.1 y sus dependencias transitivas, y la acción de publicación de GitHub fijada por commit. Sin cambios de comportamiento en las tools.
- El mínimo declarado de `undici` sube a `^6.29.1`. El paquete no incluye lockfile, así que quien lo instala resuelve según los rangos declarados.
- Al publicar esta versión se intentará actualizar la ficha del registro público de servidores MCP (`server.json`, ahora alineado con el paquete); la actualización no está garantizada, porque el paso del registro tolera el fallo, y hasta confirmarla el registro puede seguir mostrando una versión anterior.

## v0.3.7 - 2026-09-12

### Fix `client.call()` dropping query params before HTTP request (REQ-MCP-OUTPUT-04 chain round 5)

**Root cause**: `src/client.ts:262` read `const url = buildUrl(endpoint)` without passing `opts.query`. The `rawFetch` opts type also omitted `query`, so TypeScript's structural typing didn't flag the missing argument. As a result, every query parameter passed to MCP tools (`dateFrom`, `dateTo`, `limit`, `offset`, `nit`, `numeroDocumento`, `tipoComprobante`, `emailStatus`) was silently dropped before reaching Reportia's upstream endpoint. The MCP child returned the full table on every call — for movements, that's 19,604 rows instead of the filtered 215.

**Why it took 5 iterations**: v0.3.4's parse-time rejection masked this bug — the schema rejected calls before they reached the client layer. v0.3.6's `extractRawShape` fix restored the call path but exposed this deeper client-layer bug.

**Fix**: `rawFetch`'s opts type now declares `query?: RequestOptions['query']`, and `buildUrl(endpoint, opts.query)` forwards it. 2 lines total.

**Tests**: New `tests/client.test.ts` (3 cases via undici monkey-patch) pins the URL-construction contract. Full suite 123/123 green.

## v0.3.6 - 2026-09-12

### Fix `tool.inputSchema.shape` undefined for ZodEffects (REQ-MCP-OUTPUT-04 regression)

**Root cause**: `src/server.ts:25` read `tool.inputSchema.shape` to extract the raw shape for the MCP SDK. After v0.3.4 added `.strict().superRefine()` to `ListFiltersInput`, the schema became a `ZodEffects` whose `.shape` is `undefined`. The MCP SDK 1.30 silently substitutes `properties: {}` when inputSchema is undefined, dropping all LLM-supplied filter arguments while injecting its own context keys (signal, sessionId, _meta, requestId). The chat agent saw `INVALID_INPUT: unrecognized_keys: [signal, sessionId, _meta]` despite the schema correctly declaring those fields.

**Fix**: New helper `extractRawShape(schema)` in `src/tool-base.ts` that drills through `ZodEffects` (`_def.schema`) and `ZodPipeline` (`_def.in`) wrappers. `server.ts:25` now calls `extractRawShape(tool.inputSchema)` instead of `.shape`. Plain ZodObjects get identical behavior to before (the helper returns `schema.shape` directly).

**Tests**: New `tests/zod-shape.test.ts` (9 assertions for the helper covering plain ZodObject, `.superRefine`, `.refine`, `.pipe`, primitive, defensive fallback, multi-layer wrappers, key reachability) + new `tests/server.test.ts` (2 integration tests against the real MCP SDK 1.30 with ZodEffects inputSchema + a plain-ZodObject backward-compat test). Full suite 120/120 green.

## v0.3.5 - 2026-09-11

### Defense in depth, take 3 (REQ-MCP-OUTPUT-05, incident 2026-09-11 round 3)

The v0.3.4 parse-time rejection worked — but it had a subtle coupling bug. The MCP SDK (modelcontextprotocol/sdk) injects transport-level JSON-RPC metadata into every call envelope: `signal` (AbortSignal handle), `sessionId` (session identifier), `_meta` (implementation-defined metadata per spec 2025-03-26). With `.strict()` enabled in v0.3.4, the schema rejected these as `unrecognized_keys` BEFORE `.superRefine` could run. Result: even when the LLM passed `dateFrom: '2026-02-01'` correctly, the LLM received `"At least one row-narrowing filter is required"` — a misleading error that made the LLM conclude the upstream was broken.

The fix: declare `signal`, `sessionId`, `_meta` as `z.unknown().optional()` (or `z.string().optional()` for `sessionId`) on the schema. They're accepted by the strict check, then `.superRefine` runs as before on the row-narrowing filter contract.

- 4 new REQ-MCP-OUTPUT-05 tests pin the contract:
  - Schema accepts transport metadata alongside a real filter (no false reject).
  - Schema rejects a no-filter call WITHOUT short-circuiting on unrecognized_keys (so the LLM sees the row-filter error, not the transport error).
  - Schema still rejects genuine typos (`startDate`, `endDate`, `someRandomTypo`) via `unrecognized_keys`.
  - Schema still rejects arbitrary other unknown keys.
- 109/109 tests pass (43 in accounting-movements, up from 39 in v0.3.4).
- No type changes needed (`ToolDefinition<T extends z.ZodTypeAny>` already accommodates).

### Why this matters

`.strict()` runs before `.superRefine()`. When transport metadata was rejected as `unrecognized_keys`, the LLM saw the transport error first and never reached the helpful row-filter error. The chat agent's policy was "abort on repeated INVALID_INPUT" — so it stopped retrying, reporting the bug as "INVALID_INPUT, the filter didn't make it through". The fix ensures that the schema validates the **known** fields strictly (typos still rejected) while accepting the **transport** fields explicitly (so they don't masquerade as user-supplied unknown keys).

## v0.3.4 - 2026-09-11

### Defense in depth, take 2 (REQ-MCP-OUTPUT-04, incident 2026-09-11 round 2)

The previous release (v0.3.3) added a `NO_FILTER` warning at the response level when `reportia_movements_list` was called without any row-narrowing filter. That was insufficient — the chat agent called without a filter 4 times in a row despite the warning, and the operator reported the filter was broken because the agent's diagnostic mixed unfiltered rows with the echoed query.

This release converts the warning into a **parse-time rejection**:

- **`reportia_movements_list` input schema now requires at least one of `dateFrom`, `dateTo`, `nit`, `numeroDocumento`, `tipoComprobante`, `emailStatus`**. A no-filter call (only `companyId` + pagination params) is rejected by the Zod schema with a structured error that names the missing filters.
- **Escape hatch**: a new `confirmBroadQuery: true` input parameter explicitly opts into a broad/unfiltered query. The default is `false`, so any LLM call without a row-narrowing filter is rejected unless the LLM deliberately sets `confirmBroadQuery: true`. The echo includes `query.confirmBroadQuery: true` so the LLM can see its own opt-in.
- **`NO_FILTER` warning** still fires (as a SECOND-LINE audit trail) when the call succeeds with `confirmBroadQuery: true` and no filter. The warning is no longer the first signal — the schema rejection is — but it's still useful for operators reading the request log.
- 12 new tests pin the REQ-MCP-OUTPUT-04 contract: the schema rejects no-filter payloads, accepts the `confirmBroadQuery: true` opt-in, and the warning fires only when the opt-in is explicit.
- One pre-existing security test (`tests/security.test.ts`) was updated to handle the chained `.strict().superRefine()` schema (the inner `.shape` is reachable via `_def.schema.shape`).

### Why this is the right defense in depth

The `NO_FILTER` warning was correct but insufficient because LLMs can ignore warnings under context pressure. Hard parse-time errors cannot be ignored — the call fails and the LLM must retry. Combined with v0.3.3's system-prompt change (in Cowork.CTis), the LLM is now told (soft) "don't do this" and the MCP layer rejects it (hard) when the LLM tries anyway.

## v0.3.3 - 2026-09-11

### Defense in depth (REQ-MCP-OUTPUT-03, incident 2026-09-11)

The chat agent called `reportia_movements_list` WITHOUT `dateFrom`/`dateTo` even when the user specified a date range, then reported the date filter was broken. The upstream filter works correctly — verified via direct curl returning the expected 215 rows for Feb 1-2 on companyId=1. The failure mode was entirely LLM-side: the LLM mixed 19,604 unfiltered rows into the same context as 215 filtered rows and concluded the filter was broken.

This release adds a `NO_FILTER` warning in the response payload when the LLM calls without any row-narrowing filter. The warning is paired with a Cowork system-prompt change (separate PR) that bans no-filter calls when the user gave any date context.

- **`reportia_movements_list` response now carries a `warnings` field** (REQ-MCP-OUTPUT-03). The array is empty (omitted from the payload) when at least one of `dateFrom`, `dateTo`, `nit`, `numeroDocumento`, `tipoComprobante`, `emailStatus` is supplied. When none is supplied, the array contains a single `{ code: 'NO_FILTER', message: '...' }` entry that tells the LLM "you called without filters, that's probably wrong" — the loud-failure pattern that lets the LLM catch its own mistake without remembering prior calls.
- **No breaking changes to the `query` echo** (REQ-MCP-07 still works as before). The new `warnings` field is purely additive: clients that ignore it see no change.

## v0.3.2 - 2026-09-11

### Fixes

- **`downloadDir` default**: the default download path changed from `process.cwd()/downloads` to `os.tmpdir()/mcp-reportia`. The previous default assumed the cwd is writable, which fails with `EACCES` in containers where the cwd is `/app` and the filesystem is read-only (incident 2026-09-10). Operators who want a persistent path can still pin `REPORTIA_DOWNLOAD_DIR` to e.g. `/data/artifacts`.

### Improvements

- **`reportia_movements_list` response echoes the resolved query** (REQ-MCP-07). The response now wraps the upstream payload as `{ query, movements, total, limit, offset }` where `query` mirrors the resolved input filters (`companyId`, `dateFrom`, `dateTo`, `nit`, `numeroDocumento`, `tipoComprobante`, `emailStatus`, `limit`, `offset`). This lets the LLM verify each response against the exact call it just made. Loud-failure pattern from incident 2026-09-10 where the LLM confused two separate tool calls (different `limit` values) and reported the date filter was broken.
- **Tool description guidance** added to `reportia_movements_list`: when the expected row count is >5000, prefer `reportia_movements_export_excel` (writes to disk) instead of iterating with `limit` to avoid the stdio transport cap at the upstream.

## v0.3.1 â€” 2026-09-09

### BREAKING

- `reportia_movements_list`: input date params renamed from `startDate`/`endDate` to `dateFrom`/`dateTo` to match the upstream `GET /api/companies/:companyId/movements` contract. Calling the tool with `startDate` or `endDate` now fails zod validation with `Unrecognized key(s) in object: 'startDate'` (or `'endDate'`) â€” the schema is now `.strict()`. Migration: replace `startDate`/`endDate` with `dateFrom`/`dateTo` in every call to `reportia_movements_list`.
- `reportia_movements_export_excel` and `reportia_movements_export_pdf` are **unchanged** â€” they still accept `startDate`/`endDate` because the export endpoints (`/accounting-movements/export/{excel,pdf}`) still read those names.

### Internals

- `ExportInput` is now defined standalone (no `.extend` of `ListFiltersInput`) so the list-schema rename can never silently cascade into the export schema. A WHY comment above both schemas documents the contract split.