# mcp-reportia

[![MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.javalenciacai%2Fmcp--reportia-blue?logo=modelcontextprotocol)](https://registry.modelcontextprotocol.io)
[![skills.sh](https://img.shields.io/badge/skills.sh-javalenciacai%2Fmcp--reportia-7c3aed?logo=lightning)](https://skills.sh/javalenciacai/mcp-reportia)
[![npm](https://img.shields.io/npm/v/@james.valencia/mcp-reportia?logo=npm)](https://www.npmjs.com/package/@james.valencia/mcp-reportia)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

Servidor **[MCP](https://modelcontextprotocol.io/)** (Model Context Protocol) independiente que envuelve la **API HTTP real de Reportia** y la expone a través del transporte `stdio` con **JSON-RPC newline-delimited**. Pensado para ser consumido por clientes MCP (Claude Desktop, Cursor, Hermes Agent, otros) con un único `npx`, sin ejecutar código de servidor propio.

> Esta capa **no** contiene lógica de negocio ni secretos propios: actúa como traductor entre el protocolo MCP y los endpoints REST de Reportia. Las credenciales se inyectan desde variables de entorno.

---

## Índice

- [Dónde está indexado](#dónde-está-indexado)
- [Instalación y uso rápido](#instalación-y-uso-rápido)
- [Variables de entorno](#variables-de-entorno)
- [Configuración en clientes MCP](#configuración-en-clientes-mcp)
- [Flujo de release](#flujo-de-release)
- [Herramientas disponibles](#herramientas-disponibles)
- [Perfil de solo lectura](#perfil-de-solo-lectura)
- [Limitaciones conocidas](#limitaciones-conocidas)
- [Seguridad](#seguridad)
- [Rutas cubiertas y omitidas](#rutas-cubiertas-y-omitidas)
- [Desarrollo local](#desarrollo-local)
- [Pruebas](#pruebas)
- [Inspección con MCP Inspector](#inspección-con-mcp-inspector)
- [Arquitectura interna](#arquitectura-interna)
- [Licencia](#licencia)

---

## Dónde está indexado

Este servidor MCP está publicado y discoverable en:

| Plataforma | URL | Formato |
| ---------- | --- | ------- |
| **MCP Registry oficial** (modelcontextprotocol.io) | `io.github.javalenciacai/mcp-reportia` | [`server.json`](./server.json) |
| **npm registry** | [`@james.valencia/mcp-reportia`](https://www.npmjs.com/package/@james.valencia/mcp-reportia) | npm package |
| **skills.sh** (Agent Skills Directory) | [`javalenciacai/mcp-reportia`](https://skills.sh/javalenciacai/mcp-reportia) | [`skills/reportia-mcp-usage/SKILL.md`](./skills/reportia-mcp-usage/SKILL.md) |

Instalación via skills.sh:
```bash
npx skills add javalenciacai/mcp-reportia --skill reportia-mcp-usage
```

---

## Flujo de release

Este repo publica a **npm** y al **MCP Registry oficial** cuando se empuja una etiqueta `v*` (workflow `Publish`, `.github/workflows/publish.yml`). La indexación en **skills.sh** no requiere ninguna acción (scrapeo de GitHub).

### Qué hace el workflow

1. **Job `validate`** — Node 24; `npm ci`, typecheck, test, build y `npm run test:smoke`. Su paso «Gate» compara `package.json.version` con la versión derivada de la etiqueta (o del `version` de una ejecución manual) y **sale con error si difieren**: no publica nada. Después, el paso «Sync server.json» ajusta `server.json` a `package.json` solo en el espacio de trabajo de este job, sin empujarlo; los jobs de publicación hacen su propio checkout y no lo reciben. Por eso `server.json` debe quedar ya con la versión correcta en el commit etiquetado (el MCP Registry rechaza versiones distintas).
2. **Job `publish-npm`** — publica con `npm publish --provenance --access public`, autenticado con el secreto `NPM_TOKEN` del repositorio. Si esa versión ya está en npm, omite la publicación.
3. **Job `publish-mcp-registry`** — valida y publica `server.json` con `mcp-publisher`. El paso de publicar está marcado `continue-on-error`: si el registro lo rechaza, el workflow no falla y el registro puede seguir mostrando una versión anterior.
4. **Job `release`** — crea un GitHub Release con notas auto-generadas. Corre después de `publish-npm` y `publish-mcp-registry`, solo con la puerta abierta y solo al empujar una etiqueta `v*` o en una ejecución manual; si el Release de esa etiqueta ya existe, no lo vuelve a crear.

### Hacer un release

1. Sube la versión en `package.json` y en `server.json` (deben quedar iguales en el commit).
2. Añade la entrada del `CHANGELOG.md` y la nota de release en `release-notes/`.
3. Haz commit y lleva el cambio a `main` (push o merge). La versión debe estar ya en el commit que vas a etiquetar.
4. Solo entonces crea la etiqueta con la misma versión sobre ese commit: `git tag v<versión>` y `git push origin v<versión>`. El workflow lee `package.json` del commit etiquetado; si la etiqueta se creó antes de subir la versión, la puerta falla.

Para reintentar a mano, ve a GitHub → Actions → «Publish» → «Run workflow». El campo `version` **no sirve para sustituir** la versión de `package.json`: el paso «Gate» compara ambas y, si difieren, el job `validate` falla y no se publica nada. Déjalo vacío (publica la versión de `package.json` de la rama elegida) o ponle exactamente esa versión. Tampoco se puede corregir `server.json` en ese momento: la sincronización del job `validate` no llega a los jobs que publican. Para publicar otra versión, súbela en `package.json` y `server.json`, haz commit, empuja y crea la etiqueta, como arriba.

### Rollback

Si necesitas retirar una versión publicada a npm (npm solo lo permite durante las primeras 72 h):

```bash
npm unpublish @james.valencia/mcp-reportia@<versión>
```

Pasado ese plazo hay que publicar un parche. El MCP Registry no soporta rollback; hay que publicar una versión superior con la corrección.

---

## Instalación y uso rápido

El paquete se publica en npm como **`@james.valencia/mcp-reportia`**; el nombre del comando que instala es **`mcp-reportia`** (sin scope). No existe un paquete `mcp-reportia` sin scope en npm: `npx -y mcp-reportia` falla con `E404`.

```bash
# Ejecutar el servidor MCP desde npm, sin instalarlo (necesita las variables de entorno de abajo):
npx -y @james.valencia/mcp-reportia

# O instalarlo en un proyecto y ejecutar su comando:
npm install @james.valencia/mcp-reportia
npx --no-install @james.valencia/mcp-reportia
```

Los clientes MCP (Claude Desktop, Cursor, Hermes, etc.) **lo invocan** por ti como subproceso. No necesitas ejecutarlo a mano salvo para depurar.

> **Versiones anteriores a 0.5.1:** el comando del paquete (`node_modules/.bin/mcp-reportia`, y por tanto `npx`) terminaba sin responder nada; medido en Linux en las 17 versiones publicadas hasta 0.5.0 (0.1.0, 0.1.1, 0.1.3 a 0.1.6, 0.2.0, 0.2.1, 0.3.0 a 0.3.7 y 0.5.0). Con ellas, la configuración que funcionaba era ejecutar `node` sobre `node_modules/@james.valencia/mcp-reportia/dist/server.js`. Desde 0.5.1 el comando arranca el servidor.
>
> **Windows:** el arranque conserva el normalizador anterior de rutas de Git Bash y ahora ejecuta antes `fs.realpathSync` (con respaldo a `path.resolve`) también en Windows, para decidir si arranca. Está verificado en Linux con el paquete instalado; en Windows no se volvió a probar. Si el comando no arranca en tu equipo Windows, ejecuta `node` directamente sobre `dist/server.js`.

---

## Variables de entorno

| Variable                | Obligatoria          | Descripción                                                                                                                              |
| ----------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `REPORTIA_BASE_URL`     | **Sí**               | URL raíz de la API de Reportia, sin barra final (p.ej. `https://reportia.example.com`).                                                  |
| `REPORTIA_TOKEN`        | Condicional\*        | Token Bearer. Alternativa al login por sesión.                                                                                           |
| `REPORTIA_COOKIE`       | Condicional\*        | Cookie de sesión Reportia pre-emitida (p.ej. `connect.sid=s%3A...`). Para callers que ya tienen la sesión del usuario resuelta y quieren que el child autentique como ese usuario sin re-login. |
| `REPORTIA_EMAIL`        | Condicional\*        | Email para login por sesión (cookie).                                                                                                    |
| `REPORTIA_PASSWORD`     | Condicional\*        | Contraseña para login por sesión (cookie).                                                                                               |
| `REPORTIA_COMPANY_ID`   | No                   | `companyId` por defecto cuando la tool lo admita. Acepta entero positivo.                                                                |
| `REPORTIA_READ_ONLY`    | No (def. `false`)    | Perfil de solo lectura: con `true` (o `1`) el servidor registra solo las 38 tools de consulta de `read-only-tools.json` y, si `REPORTIA_COMPANY_ID` está definida, rechaza un `companyId` de entrada distinto (`COMPANY_MISMATCH`; ver «Candado de empresa»). Ausente o vacío = `false`; cualquier otro valor distinto de `true|false|1|0` (sin importar mayúsculas) impide arrancar. Ver [Perfil de solo lectura](#perfil-de-solo-lectura). |
| `REPORTIA_TIMEOUT_MS`   | No (def. `30000`)    | Timeout por petición HTTP en ms.                                                                                                         |
| `REPORTIA_DOWNLOAD_DIR` | No (def. `<directorio temporal del sistema>/mcp-reportia`, p. ej. `/tmp/mcp-reportia` en Linux) | Carpeta donde se guardan los binarios descargados (Excel/PDF exportados). Si falta o está vacía se usa el valor por defecto; una ruta relativa se resuelve contra el directorio desde el que arranca el servidor. |
| `REPORTIA_MAX_DOWNLOAD_BYTES` | No (def. `104857600`, 100 MiB) | Tamaño máximo de una descarga binaria, en bytes. |
| `REPORTIA_USER_AGENT`   | No (def. `mcp-reportia/<versión del paquete>`, p. ej. `mcp-reportia/0.5.1`) | Cabecera `User-Agent` en cada request. No hace falta fijarla: por defecto ya lleva la versión real instalada. |

\* **Exactamente una** de las tres alternativas de auth debe estar presente:

- `REPORTIA_TOKEN` Bearer, o
- `REPORTIA_EMAIL` + `REPORTIA_PASSWORD` sesión cookie (el package hace `POST /api/auth/login` y captura la cookie), o
- `REPORTIA_COOKIE` sesión cookie pre-emitida (el package la usa directo, sin re-login).

Si pasás `REPORTIA_TOKEN` y `REPORTIA_COOKIE` a la vez, `loadConfig` lanza `ConfigError` con el mensaje `REPORTIA_TOKEN y REPORTIA_COOKIE son mutuamente excluyentes — usa solo uno.` para evitar que un token accidental sobreescriba una sesión per-user.

Precedencia cuando se establece una sola: `cookie > bearer > session`. `cookie` gana porque es la que matchea la identidad resuelta upstream; bearer es service-account; session es email+password login (el child se loguea a sí mismo).

Si no se establece ninguna, `loadConfig` lanza `ConfigError` al arrancar el servidor.

> ⚠️ **No** copies credenciales de `el `.env` del repositorio de Reportia` a este repositorio. Este proyecto **no debe** contener secretos. Configúralas en el entorno del cliente MCP que lo invoque.

Revisa `.env.example` para ver todas las variables.

---

## Configuración en clientes MCP

### Claude Desktop (`%APPDATA%\Claude\claude_desktop_config.json`)

Añade una entrada dentro de `mcpServers`:

```jsonc
{
  "mcpServers": {
    "reportia": {
      "command": "npx",
      "args": ["-y", "@james.valencia/mcp-reportia"],
      "env": {
        "REPORTIA_BASE_URL": "https://reportia.example.com",
        "REPORTIA_TOKEN": "<tu-token>",
        "REPORTIA_COMPANY_ID": "123"
      }
    }
  }
}
```

> Durante desarrollo, apunta al servidor compilado de tu clon (después de `npm run build`): `"command": "node"` y `"args": ["<ruta-a-tu-clon>/dist/server.js"]`.

### Cursor (`%USERPROFILE%\.cursor\mcp.json`)

```jsonc
{
  "mcpServers": {
    "reportia": {
      "command": "npx",
      "args": ["-y", "@james.valencia/mcp-reportia"],
      "env": {
        "REPORTIA_BASE_URL": "https://reportia.example.com",
        "REPORTIA_TOKEN": "<tu-token>"
      }
    }
  }
}
```

### Hermes Agent (plugin MCP vía `~/.hermes/config.toml` o UI)

Añade un servidor MCP stdio de nombre `reportia` apuntando a `npx -y @james.valencia/mcp-reportia` y exporta las variables en `env`.

Formato típico:

```toml
[[mcp_servers]]
name = "reportia"
command = "npx"
args = ["-y", "@james.valencia/mcp-reportia"]
[mcp_servers.env]
REPORTIA_BASE_URL = "https://reportia.example.com"
REPORTIA_TOKEN    = "<tu-token>"
REPORTIA_COMPANY_ID = "123"
```

> El nombre exacto del campo varía según la versión de Hermes. Consulta `hermes mcp --help`.

### Caller que ya tiene la sesión del usuario (per-user, recomendado para servidores AI)

Cuando el caller (p.ej. un servidor AI multi-tenant) ya resolvió la sesión de Reportia del usuario activo y quiere que el child autentique como ese mismo usuario — sin re-login y sin service-account — pasale la cookie pre-emitida:

```jsonc
{
  "mcpServers": {
    "reportia": {
      "command": "npx",
      "args": ["-y", "@james.valencia/mcp-reportia"],
      "env": {
        "REPORTIA_BASE_URL": "https://reportia.example.com",
        "REPORTIA_COOKIE": "connect.sid=s%3A<session-id-from-resolved-user>",
        "REPORTIA_COMPANY_ID": "123"
      }
    }
  }
}
```

> El child NO va a llamar a `/api/auth/login` (se salta ese paso), NO va a llamar a `/api/auth/logout` al cerrar (la sesión es del caller, no del child), y va a hacer todas las requests Reportia con la identidad del usuario resuelto. Si el caller está corriendo detrás de un relay que captura la cookie del usuario en runtime (p.ej. la session-derived path del Cowork server), este es el modo de auth que se alinea con ese flujo.

---

## Herramientas disponibles

El servidor expone **67 herramientas** con el prefijo `reportia_`. Todas devuelven JSON (string con `JSON.stringify` pretty-print) y validan su input con Zod. Se agrupan por dominio funcional:

| Dominio | Módulo | Cantidad |
| ------- | ------ | -------- |
| Salud y autenticación | `src/tools/auth-health.ts` | 3 |
| Empresas | `src/tools/companies.ts` | 5 |
| Movimientos contables | `src/tools/accounting-movements.ts` | 4 |
| Mapeo de cuentas | `src/tools/account-mappings.ts` | 5 |
| Reportes de comisiones | `src/tools/commission-reports.ts` | 2 |
| Terceros | `src/tools/third-parties.ts` | 4 |
| Vendedor × factura | `src/tools/salesperson-invoice.ts` | 11 |
| Línea × centro de costo | `src/tools/line-cost-center.ts` | 22 |
| Operaciones (uploads, colas, SIIGO) | `src/tools/operations.ts` | 10 |
| Estado de resultados con procedencia | `src/tools/income-statement.ts` | 1 |
| **Total** | | **67** |

### Salud y autenticación (`src/tools/auth-health.ts`)

| Tool                 | Descripción                                                                 |
| -------------------- | --------------------------------------------------------------------------- |
| `reportia_health`    | Diagnóstico del cliente MCP + ping a `GET /api/health`.                     |
| `reportia_whoami`    | Perfil del usuario autenticado (`GET /api/auth/me`).                        |
| `reportia_logout`    | Cierra la sesión contra Reportia (`POST /api/auth/logout`).                 |

### Empresas (`src/tools/companies.ts`)

| Tool                                   | Tipo                | Descripción                                                                  |
| -------------------------------------- | ------------------- | ---------------------------------------------------------------------------- |
| `reportia_companies_list`              | Listado             | Lista empresas accesibles (`GET /api/companies`).                           |
| `reportia_company_get`                 | Detalle             | Detalle de una empresa (`GET /api/companies/:id`).                           |
| `reportia_company_settings_get`        | Configuración       | Settings de empresa (`GET /api/companies/:id/settings`).                     |
| `reportia_company_settings_update`     | Mutación            | Patch de settings (`PATCH /api/companies/:id/settings`).                     |
| `reportia_company_activate` ⚠️         | **Destructiva**     | Activa empresa (`POST /api/companies/:id/activate`). Requiere `confirm:true`. |

### Movimientos contables (`src/tools/accounting-movements.ts`)

| Tool                                       | Tipo            | Descripción                                                                  |
| ------------------------------------------ | --------------- | ---------------------------------------------------------------------------- |
| `reportia_movements_list`                  | Listado         | Lista movimientos con filtros y paginación.                                  |
| `reportia_movements_export_excel`          | Descarga binaria | Exporta movimientos a Excel y devuelve ruta local.                          |
| `reportia_movements_export_pdf`            | Descarga binaria | Exporta movimientos a PDF y devuelve ruta local.                            |
| `reportia_movements_delete_all` ⚠️         | **Destructiva** | Elimina todos los movimientos de la empresa. Requiere `confirm:true`.        |

### Mapeo de cuentas (`src/tools/account-mappings.ts`)

| Tool                                  | Tipo                | Descripción                                                                  |
| ------------------------------------- | ------------------- | ---------------------------------------------------------------------------- |
| `reportia_account_mappings_list`      | Listado             | Lista mapeos contables (`GET /api/companies/:companyId/account-mappings`).   |
| `reportia_account_mapping_create`     | Mutación            | Crea un mapeo (`POST /api/account-mappings`).                                |
| `reportia_account_mapping_update`     | Mutación            | Actualiza un mapeo (`PATCH /api/account-mappings/:mappingId`).               |
| `reportia_account_mapping_delete` ⚠️  | **Destructiva**     | Elimina un mapeo (`DELETE /api/account-mappings/:mappingId`). Requiere `confirm:true`. |
| `reportia_account_codes_search`       | Búsqueda            | Busca códigos contables para autocompletar (`GET /api/companies/:companyId/account-codes/search`). |

### Reportes de comisiones (`src/tools/commission-reports.ts`)

| Tool                                  | Tipo            | Descripción                                                                  |
| ------------------------------------- | --------------- | ---------------------------------------------------------------------------- |
| `reportia_commission_list`            | Listado         | Lista cálculos de comisión (`GET /api/commission-reports`).                 |
| `reportia_commission_export_excel`    | Descarga binaria | Exporta reporte de comisiones a Excel.                                       |

### Terceros (`src/tools/third-parties.ts`)

| Tool                                       | Tipo        | Descripción                                                                  |
| ------------------------------------------ | ----------- | ---------------------------------------------------------------------------- |
| `reportia_third_parties_list`              | Listado     | Lista terceros (clientes/proveedores).                                       |
| `reportia_third_parties_search`            | Búsqueda    | Búsqueda avanzada de terceros.                                               |
| `reportia_third_parties_get_by_nit`        | Detalle     | Obtiene un tercero por NIT.                                                  |
| `reportia_third_parties_portfolio_balance` | Resumen     | Balance de cartera por tercero.                                              |

### Vendedor × factura (`src/tools/salesperson-invoice.ts`)

Mapeos vendedor → factura, opciones de vendedor, listados de facturas, settings de factura y envío de facturas (email individual y masivo).

| Tool                                       | Tipo                | Descripción                                                                  |
| ------------------------------------------ | ------------------- | ---------------------------------------------------------------------------- |
| `reportia_salesperson_mappings_list`      | Listado             | Lista mapeos vendedor × factura de una empresa.                              |
| `reportia_salesperson_mapping_create`     | Mutación            | Crea un mapeo vendedor × factura.                                            |
| `reportia_salesperson_mapping_update`     | Mutación            | Actualiza un mapeo vendedor × factura.                                       |
| `reportia_salesperson_mapping_delete` ⚠️  | **Destructiva**     | Elimina un mapeo vendedor × factura. Requiere `confirm:true`.                |
| `reportia_salesperson_options_list`       | Listado             | Lista opciones de vendedor para selección / autocompletar.                   |
| `reportia_invoices_list`                  | Listado             | Lista facturas con filtros.                                                  |
| `reportia_invoice_settings_get`           | Configuración       | Lee la configuración de factura de una empresa.                              |
| `reportia_invoice_settings_create`        | Mutación            | Crea la configuración de factura.                                            |
| `reportia_invoice_settings_update`        | Mutación            | Actualiza la configuración de factura.                                       |
| `reportia_invoice_email_send`             | Notificación        | Envía una factura por email (servidor Reportia dispara el envío).            |
| `reportia_invoices_send_multiple`         | Notificación        | Envía varias facturas por email en una sola llamada.                         |

### Línea × centro de costo (`src/tools/line-cost-center.ts`)

Dominio más extenso: gestiona mapeos línea-grupo, mapeos centro de costo, centros de costo disponibles, y todo el ciclo de vida de los reportes de centro de costo (CRUD + ejecutar + duplicar + exportes).

| Tool                                              | Tipo                | Descripción                                                                  |
| ------------------------------------------------- | ------------------- | ---------------------------------------------------------------------------- |
| `reportia_line_group_mappings_list`               | Listado             | Lista mapeos línea-grupo.                                                    |
| `reportia_line_group_mapping_create`              | Mutación            | Crea un mapeo línea-grupo.                                                   |
| `reportia_line_group_mapping_update`              | Mutación            | Actualiza un mapeo línea-grupo.                                              |
| `reportia_line_group_mapping_delete` ⚠️           | **Destructiva**     | Elimina un mapeo línea-grupo. Requiere `confirm:true`.                       |
| `reportia_line_group_suggestions_lines_groups`    | Sugerencias         | Sugerencias de líneas-grupo para autocompletar.                              |
| `reportia_line_group_suggestions_by_type`         | Sugerencias         | Sugerencias de líneas-grupo filtradas por tipo.                              |
| `reportia_line_group_description`                 | Detalle             | Descripción legible de un mapeo línea-grupo.                                 |
| `reportia_cost_center_mappings_list`              | Listado             | Lista mapeos centro de costo.                                                |
| `reportia_cost_center_mapping_create`             | Mutación            | Crea un mapeo centro de costo.                                               |
| `reportia_cost_center_mapping_update`             | Mutación            | Actualiza un mapeo centro de costo.                                          |
| `reportia_cost_center_mapping_delete` ⚠️          | **Destructiva**     | Elimina un mapeo centro de costo. Requiere `confirm:true`.                   |
| `reportia_cost_center_mappings_suggestions`       | Sugerencias         | Sugerencias de mapeos centro de costo.                                       |
| `reportia_cost_centers_available`                 | Listado             | Centros de costo disponibles para una empresa.                               |
| `reportia_cost_center_reports_list`               | Listado             | Lista reportes de centro de costo.                                           |
| `reportia_cost_center_report_get`                 | Detalle             | Detalle de un reporte de centro de costo.                                     |
| `reportia_cost_center_report_create`              | Mutación            | Crea un reporte de centro de costo.                                          |
| `reportia_cost_center_report_update`              | Mutación            | Actualiza un reporte de centro de costo.                                     |
| `reportia_cost_center_report_delete` ⚠️           | **Destructiva**     | Elimina un reporte de centro de costo. Requiere `confirm:true`.              |
| `reportia_cost_center_report_execute`             | Ejecución           | Ejecuta un reporte de centro de costo.                                       |
| `reportia_cost_center_report_duplicate`           | Mutación            | Duplica un reporte de centro de costo (alias: copia).                         |
| `reportia_cost_center_report_export_excel`        | Descarga binaria     | Exporta el resultado del reporte a Excel.                                    |
| `reportia_cost_center_report_export_pdf`          | Descarga binaria     | Exporta el resultado del reporte a PDF.                                      |

### Operaciones (`src/tools/operations.ts`) — uploads, colas y SIIGO

Todas las tools de este módulo son **read-only**: historial/estado de uploads, salud del sistema de colas y de los workers, y herramientas de **consulta** sobre SIIGO (settings, clientes, corridas, trazas, schedules, historial). **No** hay tools de mutación, de subida `multipart/form-data`, ni de control de colas en esta versión.

| Tool                                       | Tipo            | Descripción                                                                  |
| ------------------------------------------ | --------------- | ---------------------------------------------------------------------------- |
| `reportia_uploads_history_list`            | Listado         | Historial de uploads de una empresa (`GET /api/companies/:companyId/upload-history`). |
| `reportia_upload_status_get`               | Detalle         | Estado de un upload específico (`GET /api/upload/:uploadId/status`).         |
| `reportia_health_queue_system`             | Diagnóstico     | Salud del sistema de colas (`GET /api/health/queue-system`).                 |
| `reportia_health_workers`                  | Diagnóstico     | Salud de los workers y lag de la cola (`GET /api/queue/workers/health`).      |
| `reportia_siigo_settings_get`              | Configuración   | Settings SIIGO Pyme de una empresa (`GET /api/companies/:companyId/siigo-settings`). |
| `reportia_siigo_clients_list`              | Listado         | Clientes remotos SIIGO disponibles para una empresa (`GET /api/companies/:companyId/siigo/clients`). |
| `reportia_siigo_sync_runs_list`            | Listado         | Corridas de sincronización SIIGO (`GET /api/companies/:companyId/siigo/sync/runs`). |
| `reportia_siigo_run_trace_get`             | Detalle         | Trazabilidad de una corrida SIIGO (`GET /api/companies/:companyId/siigo/sync/runs/:runId/trace`). |
| `reportia_siigo_schedules_list`            | Listado         | Schedules de sincronización SIIGO (`GET /api/companies/:companyId/siigo/schedules`). |
| `reportia_siigo_history_get`               | Historial       | Historial de comandos SIIGO (`GET /api/companies/:companyId/siigo/history`). |

> ⚠️ Las tools marcadas como **Destructiva** requieren el parámetro `{ "confirm": true }` en su input. Si no se envía, el handler valida con `assertConfirmed(input, '<tool-name>')` (definido en `src/tool-base.ts`) y devuelve un error con `code: "GUARD_REJECTED"` **antes** de cualquier llamada HTTP. El LLM debe pedir confirmación explícita al usuario antes de invocarlas.

`companyId` puede omitirse si configuraste `REPORTIA_COMPANY_ID`; en caso contrario, es obligatorio en todas las tools que tocan datos por empresa.

### Estado de resultados con procedencia (`src/tools/income-statement.ts`)

`reportia_income_statement_get` devuelve el estado de resultados de una empresa para un periodo, con la **procedencia de cada total**: de dónde sale cada cifra y qué movimientos la componen. Es de **solo lectura** (solo `GET`) y está incluida en el [perfil de solo lectura](#perfil-de-solo-lectura).

| Campo de entrada      | Obligatorio | Qué es |
| --------------------- | ----------- | ------ |
| `dateFrom`, `dateTo`  | Sí          | Periodo, `YYYY-MM-DD`, ambos inclusivos. Fechas inexistentes, periodos invertidos o con otro formato se rechazan antes de llamar a Reportia (`INVALID_INPUT` / `INVALID_DATE_RANGE`). |
| `movementsPerAccount` | No (def. 5) | Movimientos de muestra por cuenta, de 0 a 50. Se envía siempre de forma explícita. |
| `account`             | No          | Código o prefijo de una línea del reporte (solo dígitos, 1 a 10). Con él, la tool devuelve el **desglose paginado** de esa línea. |
| `limit`, `offset`     | No          | Solo con `account`: página de movimientos (`limit` 1–1000, por defecto 100; `offset` desde 0). Sin `account` se ignoran y la tool lo avisa en `warnings` (`PARAM_IGNORED`). |
| `companyId`           | No          | Empresa. Si falta se usa `REPORTIA_COMPANY_ID`; si no hay ninguno, `MISSING_COMPANY_ID` sin llamar a Reportia. Con `REPORTIA_READ_ONLY=true` y `REPORTIA_COMPANY_ID` definida, un `companyId` distinto falla con `COMPANY_MISMATCH`. Nunca viaja en la consulta, solo en la ruta. |

**Qué devuelve.** La respuesta de Reportia **tal cual**, más dos campos de la tool: `query` (eco de lo que se pidió, con la empresa resuelta) y `warnings`. La tool no recalcula, no redondea ni reescribe ninguna cifra: los importes son cadenas decimales exactas (por ejemplo `"12000000.625"`) y deben tratarse como texto.

- **Procedencia.** Cada línea (clase 4 ingresos, 5 gastos, 6 costos, luego grupo y cuenta) trae `provenance.filter` (el filtro que reproduce la cifra) y `movementCount`. Las cuentas traen hasta `movementsPerAccount` movimientos de muestra en `movements.rows`.
- **Lo que no cabe se declara, no se oculta.** Cuando Reportia recorta filas, `movements.remainder` (`count`, `debit`, `credit`) dice cuánto quedó fuera, y `rowBudget.truncated` indica si se alcanzó el tope de filas por respuesta que fija Reportia. Para pedir el resto de una línea, repite la llamada con `account`, `limit` y `offset`. La tool nunca recorta filas por su cuenta.
- **Respuesta con datos incompletos.** El contrato espera el `nit` de cada movimiento como cadena: vacía (`""`) si el movimiento no trae NIT, incluidos los valores en blanco (así lo entrega el Reportia con el que se probó esta versión). Si alguna vez llegara `nit` nulo o ausente, o un movimiento con documento incompleto (sin tipo o código), la validación responde `UPSTREAM_CONTRACT_MISMATCH` y no muestra ninguna cifra de origen dudoso, aunque los totales sean correctos.
- **Utilidad bruta, no neta.** `grossProfit.amount` es ingresos menos costos. No hay utilidad operacional ni neta.
- **Cuentas fuera de las clases 4, 5 y 6** aparecen en `unclassified` y no entran en ningún total. Lo excluido o inválido (anulados, importes o sentidos inválidos, movimientos sin fecha) está en `dataQuality`, fuera de los totales.
- **Nombre de cuenta.** Cada movimiento en `movements.rows` trae `accountName`: el texto que la empresa escribió al mapear ese código de cuenta, o `null` si no la mapeó o si la descripción del mapeo queda vacía — siempre que el backend de Reportia conectado ya incluya el mapeo de nombres de cuenta; en una instancia de Reportia sin ese mapeo, `accountName` llega `null` para toda cuenta. No es el nombre oficial de la cuenta, sino una descripción libre de la empresa. El `label` de una hoja (cuenta) es «`<código> · <accountName>`» cuando hay nombre, o solo el código si no lo hay; el de grupo y clase no cambia. El nombre del tercero puede seguir siendo `null`. `definition.notes` lo declara.
- **Cifras no «en vivo».** Esta tool no guarda nada en caché, pero Reportia puede hacerlo (hasta 5 minutos en la versión con la que se probó): dos llamadas seguidas pueden dar cifras distintas si se cargaron datos entre medio, o la misma cifra aunque ya haya datos nuevos.

**Errores.** El resultado es siempre un error explícito, nunca un agregado parcial ni vacío:

| Código | Cuándo |
| ------ | ------ |
| `INVALID_INPUT` | Entrada inválida (aquí o en Reportia, que además aporta `details.issues`). |
| `INVALID_DATE_RANGE` | `dateFrom` posterior a `dateTo`. |
| `MISSING_COMPANY_ID` / `COMPANY_MISMATCH` | Falta la empresa / la empresa pedida no es la fijada con el perfil de solo lectura. Ninguno llama a Reportia. |
| `AUTH_ERROR` | Sesión ausente o vencida. La tool no renueva la sesión. |
| `NOT_FOUND` | La empresa no existe o no hay acceso. El código de Reportia viaja en `details.upstreamCode` (por ejemplo `COMPANY_NOT_ACCESSIBLE`). |
| `RATE_LIMITED` | Reportia respondió 429: limita las peticiones. **No se reintenta.** |
| `UNEXPECTED` | Error interno de Reportia. |
| `NETWORK_ERROR` / `TIMEOUT` | No se pudo llegar a Reportia / tardó demasiado. |
| `UPSTREAM_CONTRACT_MISMATCH` | La respuesta de Reportia no tiene la forma esperada o usa una `schemaVersion` que esta versión no conoce. Un campo adicional que la tool no conoce **no** es un error: se propaga. |
| `OUTPUT_TOO_LARGE` | La salida supera 2 MiB (`MAX_OUTPUT_BYTES`), medidos sobre el texto de la respuesta; en la conexión puede ocupar hasta casi el triple (≈3 veces) según el contenido, porque el protocolo la envía dos veces, en texto y de forma estructurada, y escapa algunos caracteres. Es una red de seguridad: no se devuelven datos parciales; baja `movementsPerAccount` o pide el desglose de una línea con `account`. |

---

## Perfil de solo lectura

Perfil opcional para consumidores que solo deben consultar. **Está apagado por defecto y no se activa en el chat de producción** (que conserva todas las tools). Se activa con `REPORTIA_READ_ONLY=true`; con la variable ausente o vacía el servidor expone las 67 tools. Cualquier valor distinto de `true|false|1|0` (sin importar mayúsculas) impide arrancar.

- **Qué expone:** exactamente las **38** tools de consulta listadas en `read-only-tools.json` (raíz del paquete, ruta instalada `<node_modules>/@james.valencia/mcp-reportia/read-only-tools.json`; forma `{ "schemaVersion": 1, "profile": "read-only", "tools": [...] }`, nombres ordenados). Incluye `reportia_third_parties_portfolio_balance` (usa `POST` solo como transporte; es consulta pura) y las 5 exportaciones, que escriben archivos locales en `REPORTIA_DOWNLOAD_DIR`, nunca en Reportia.
- **Qué deja fuera (29):** las **26** tools mutantes (o con efecto operativo, incluidas `reportia_logout`, `reportia_cost_center_report_execute` y los envíos de correo de facturas) y **3 lecturas de configuración sensibles** (`SENSITIVE_READ_TOOLS` en `src/read-only-tools.ts`). 38 + 3 + 26 = 67.
- **Cómo falla una tool fuera del perfil:** no está registrada; el SDK responde `-32602 «Tool … not found»` y el servidor no hace ninguna llamada HTTP. Los consumidores deben tratarlo como «tool no disponible» sin depender del código exacto.
- **Candado de empresa:** con el perfil activo y `REPORTIA_COMPANY_ID` definido, un `companyId` de entrada distinto falla con `COMPANY_MISMATCH` sin llamar a la API. Sin el perfil, el `companyId` de entrada sigue teniendo prioridad sobre el default.
- **Para quien lo activa:** puede fijar además una lista de tools permitidas (`allowedTools`) como subconjunto de `read-only-tools.json` y verificar al arrancar que `tools/list` ⊆ esa lista; son dos controles independientes y ninguno es obligatorio. Una tool nueva del paquete debe clasificarse en `src/read-only-tools.ts`: un test falla si falta.

---
## Limitaciones conocidas

- **Sin HTTP streaming / SSE:** este servidor solo habla `stdio`. Clientes que solo soporten HTTP no pueden consumirlo directamente.
- **Una sola `ReportiaClient` por proceso:** el login es lazy y global; no se admite multi-cuenta simultánea.
- **Subida de archivos (`multipart/form-data`):** el cliente HTTP está preparado (`FormData` desde `undici`) pero las tools actuales **no exponen endpoints de upload** (no hay POST/PUT con `multipart/form-data`). Sí se exponen dos tools **read-only** sobre el histórico y estado de uploads existentes: `reportia_uploads_history_list` (GET `/api/companies/:companyId/upload-history`) y `reportia_upload_status_get` (GET `/api/upload/:uploadId/status`). Si Reportia añade en el futuro endpoints de carga, basta con añadir un ToolDefinition que use `ctx.client.call(..., { formData })`.
- **Sin caché persistente:** cada invocación vuelve a llamar a la API. El LLM debe sentirse libre de hacer `tools/list` cuando lo necesite.
- **Errores HTTP:** se traducen a tipos estructurados (`AUTH_ERROR`, `NOT_FOUND`, `VALIDATION_ERROR`, `ROW_LIMIT_EXCEEDED`, `UNPROCESSABLE_ENTITY`, `NETWORK_ERROR`, `TIMEOUT`). El cliente nunca expone secretos en el mensaje.
- **Smoke test offline:** `npm run test:smoke` arranca el servidor con `REPORTIA_BASE_URL=http://127.0.0.1:9` (puerto cerrado). No hace llamadas reales; solo valida el handshake MCP.
- **Prueba de integración local:** para una prueba de extremo a extremo usa `npm run test:integration`: levanta su propio servidor de prueba local en 127.0.0.1 y nunca llama a la API real de Reportia; si le pasás una URL, tiene que ser loopback (127.0.0.1/localhost/::1) o el script falla antes de arrancar nada.
- **Sin reintentos automáticos:** ante 5xx el servidor reporta error; el LLM puede reintentar manualmente.

## Seguridad

El servidor está diseñado para minimizar superficie de ataque cuando es invocado por un LLM:

- **No hay herramienta HTTP genérica**: las tools son curadas por dominio (67 endpoints específicos). El LLM no puede apuntar el cliente a una URL arbitraria ni a una IP interna.
- **Validación Zod en cada input**: ningún handler llega a la red sin antes pasar por un esquema que rechaza tipos, rangos y formatos inválidos.
- **Tools destructivas requieren `confirm: true` literal**: se declaran con `destructive: true` y verifican con `assertConfirmed(...)` antes de cualquier llamada HTTP. Si falta `confirm`, devuelven `GUARD_REJECTED` **sin tocar la API**. El LLM debe pedirle al usuario confirmación explícita antes de invocarlas.
- **Interpolación segura en URLs**: los IDs numéricos (companyId, mappingId, reportId, runId, uploadId) son validados como `z.number().int().positive()` antes de la interpolación. Los strings de path (NIT, invoiceId, mappingId de líneas/centros) usan `encodeURIComponent` y/o se restringen a un alfabeto seguro (`[A-Za-z0-9-]+` para NITs).
- **Cabeceras HTTP saneadas**: el `User-Agent` configurable vía `REPORTIA_USER_AGENT` se sanitiza contra CRLF (header injection) en `src/client.ts:sanitizeUserAgent`.
- **Sin secretos en logs**: los mensajes de error exponen el endpoint y el código HTTP, pero nunca el token, la cookie, la contraseña ni el cuerpo completo del body. La cookie `connect.sid` se mantiene en memoria del cliente y nunca aparece en respuestas JSON.
- **Login con cookie persistente**: el modo sesión reutiliza la cookie `connect.sid` recibida de `/api/auth/login` y la rota solo si Reportia la renueva; nunca se escribe a disco.
- **Tests de regresión de seguridad** (`tests/security.test.ts`): 16 tests que verifican que ninguna tool destructiva omite `confirm`, que ningún esquema acepta inputs peligrosos, y que el orden de guards (resolveCompanyId → assertConfirmed) prefiere errores informativos sobre GUARD_REJECTED cuando el problema es de configuración.

---

## Rutas cubiertas y omitidas

### Cubiertas (`tools/`)

| Endpoint                                              | Tool                                            |
| ----------------------------------------------------- | ----------------------------------------------- |
| `GET  /api/health`                                    | `reportia_health`                               |
| `GET  /api/auth/me`                                   | `reportia_whoami`                               |
| `POST /api/auth/logout`                               | `reportia_logout`                               |
| `GET  /api/companies`                                 | `reportia_companies_list`                       |
| `GET  /api/companies/:id`                             | `reportia_company_get`                          |
| `GET  /api/companies/:id/settings`                    | `reportia_company_settings_get`                 |
| `PATCH /api/companies/:id/settings`                   | `reportia_company_settings_update`              |
| `POST /api/companies/:id/activate`                    | `reportia_company_activate`                     |
| `GET  /api/accounting-movements` (con filtros)        | `reportia_movements_list`                       |
| `GET  /api/accounting-movements/export/excel`         | `reportia_movements_export_excel`               |
| `GET  /api/accounting-movements/export/pdf`           | `reportia_movements_export_pdf`                 |
| `DELETE /api/accounting-movements`                    | `reportia_movements_delete_all`                 |
| `GET/POST/PATCH/DELETE /api/account-mappings/...`     | `reportia_account_mapping_*`                    |
| `GET /api/account-codes/search`                       | `reportia_account_codes_search`                 |
| `GET /api/commission-reports`                         | `reportia_commission_list`                      |
| `GET /api/commission-reports/export/excel`            | `reportia_commission_export_excel`              |
| `GET /api/third-parties`                              | `reportia_third_parties_list`                   |
| `GET /api/third-parties/search`                       | `reportia_third_parties_search`                 |
| `GET /api/third-parties/by-nit/:nit`                  | `reportia_third_parties_get_by_nit`             |
| `GET /api/third-parties/portfolio-balance`            | `reportia_third_parties_portfolio_balance`      |
| `GET /api/companies/:id/reports/income-statement`     | `reportia_income_statement_get`                 |
| `GET /api/companies/:id/reports/account-aggregates/movements` | `reportia_income_statement_get` (con `account`) |

### Omitidas (fuera de alcance de esta versión)

- Login por sesión desde una tool (no se necesita: ya se hace lazy desde `ReportiaClient`).
- Cualquier endpoint de subida (`multipart/form-data`) — la superficie se limita a `GET /api/companies/:companyId/upload-history` y `GET /api/upload/:uploadId/status` (read-only).
- Endpoints administrativos internos que requieren scopes no documentados públicamente.
- Versionado antiguo (`/api/v0/*`).

> ⚠️ Esta tabla refleja la superficie **actual** de `src/tools/*.ts`. Antes de añadir rutas nuevas, edita `src/tools/<modulo>.ts`, re-exporta en `src/tools/index.ts` y corre `npm run typecheck && npm test`.

---

## Desarrollo local

Requisitos:

- Node.js ≥ 20
- npm ≥ 9

```bash
# 1) Instalar dependencias
npm install

# 2) Compilar TypeScript a dist/
npm run build

# 3) Verificar tipos sin emitir
npm run typecheck

# 4) Ejecutar el servidor (lee dist/server.js, stdio)
npm run start
```

Los tests **no** requieren Reportia levantada ni credenciales; usan entorno sintético.

---

## Pruebas

```bash
# Suite unitaria (Vitest) — sin red, sin credenciales
npm test

# Smoke de protocolo MCP sobre stdio y del comando del paquete instalado
# (el segundo paso empaqueta e instala el paquete en un directorio temporal: necesita red para resolver dependencias)
npm run test:smoke

# Smoke del perfil de solo lectura (38 tools; un valor inválido no arranca)
npm run test:smoke:readonly

# Smoke de integracion contra un mock local propio (no toca la API real)
npm run build
npm run test:integration
```

`npm run test:smoke` encadena dos scripts. El primero (`scripts/jsonrpc-smoke.mjs`) lanza `dist/server.js` como subproceso, le envía `initialize` + `tools/list` por JSON-RPC newline-delimited y verifica que la respuesta contenga al menos una herramienta. El segundo (`scripts/bin-install-smoke.mjs`) empaqueta el paquete con `npm pack`, lo instala en un directorio temporal limpio y envía `initialize` por los tres caminos de arranque (el enlace `node_modules/.bin/mcp-reportia`, `npx --no-install mcp-reportia` y `node dist/server.js` del paquete instalado), con la versión esperada. Ninguno realiza llamadas HTTP contra Reportia (apuntan a `127.0.0.1:9`).

El test de integración (`scripts/integration-smoke.mjs`) **no habla con un Reportia real**: levanta su propio mock HTTP en 127.0.0.1 (puerto libre del SO), hace `initialize`, `tools/list`, `reportia_health` y `reportia_whoami` (que debe devolver `AUTH_ERROR` con un token inválido) contra ese mock y lo cierra al terminar. Si se le pasa una URL explícita, tiene que ser loopback; cualquier otra cosa lo hace fallar cerrado (código 2) sin arrancar nada. Para comprobar compatibilidad con un Reportia desplegado hay que usar las tools de verdad contra ese servidor, no este script.

Si solo quieres validar que la compilación y los tipos no están rotos:

```bash
npm run typecheck && npm run build
```

---

## Inspección con MCP Inspector

```bash
npm run inspect
```

Esto ejecuta `npx @modelcontextprotocol/inspector node dist/server.js`, que abre una UI web para enviar manualmente los métodos del protocolo (`initialize`, `tools/list`, `tools/call`, etc.).

---

## Arquitectura interna

```
src/
├── server.ts               # Arranca McpServer + StdioServerTransport y registra tools.
├── config.ts               # Carga y valida env vars (Zod). Tres auth modes: bearer / session / cookie.
├── client.ts               # Cliente HTTP sobre undici. Bearer, sesión cookie propia, o cookie pre-emitida.
├── errors.ts               # Jerarquía ReportiaError.
├── tool-base.ts            # Helpers: ToolDefinition, ok/fail, resolveCompanyId, assertConfirmed.
├── package-info.ts         # Versión real del paquete (lee package.json); la usan initialize y el User-Agent.
├── read-only-tools.ts      # Clasificación de las 67 tools y perfil de solo lectura.
└── tools/
    ├── index.ts            # allTools = union de los modulos.
    ├── auth-health.ts      # reportia_health / whoami / logout.
    ├── companies.ts        # reportia_companies_*.
    ├── accounting-movements.ts  # reportia_movements_*.
    ├── account-mappings.ts # reportia_account_mapping_* y account_codes_search.
    ├── commission-reports.ts # reportia_commission_*.
    ├── third-parties.ts    # reportia_third_parties_*.
    ├── salesperson-invoice.ts # reportia_salesperson_* e invoices.
    ├── line-cost-center.ts # reportia_line_group_* y reportia_cost_center_*.
    ├── operations.ts       # uploads, colas y SIIGO (solo lectura).
    └── income-statement.ts # reportia_income_statement_get.

scripts/
├── jsonrpc-smoke.mjs       # Smoke de protocolo (sin red contra Reportia).
├── bin-install-smoke.mjs   # Instala el tarball en un directorio limpio y arranca el servidor por sus tres caminos.
├── read-only-smoke.mjs     # Smoke del perfil de solo lectura.
└── integration-smoke.mjs   # Integración contra un mock HTTP local.

tests/                      # Vitest, una prueba por módulo (config, client, security, read-only-profile, income-statement, package-version, ...).
```

Convenciones:

- Cada tool **debe** usar un esquema Zod (`z.object({...})`) para validar su input.
- Los handlers **deben** envolver `ctx.client.call(...)` en `try/catch` y usar `ok(...)`/`fail(...)` de `tool-base.ts`.
- Tools mutaciones destructivas **deben** declarar `destructive: true` y verificar `confirm: true` con `assertConfirmed(...)` o equivalente en su handler.

---

## Licencia

[MIT](./LICENSE)
