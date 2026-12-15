# AGENTS.md — mcp-reportia

## Uso del nombre de la plataforma contable en la interfaz pública y la documentación

El 2026-12-14, el Owner autorizó conservar el nombre de la plataforma contable
solo en estos seis identificadores de herramientas y en el manifiesto publicado en el registro MCP:

1. `reportia_siigo_settings_get`
2. `reportia_siigo_clients_list`
3. `reportia_siigo_sync_runs_list`
4. `reportia_siigo_run_trace_get`
5. `reportia_siigo_schedules_list`
6. `reportia_siigo_history_get`
7. `server.json` (manifiesto publicado).

Los identificadores forman parte del contrato publicado. Si cambian, los agentes y clientes
que invocan las herramientas por su nombre actual dejarían de encontrarlas.

En las descripciones de herramientas, los comentarios, el README y el resto de la documentación,
describe la función de la plataforma en términos genéricos sin mencionar su nombre.

Sigue prohibido publicar cualquier otro nombre de entidad, banco o cliente, así como cualquier
ruta privada.
