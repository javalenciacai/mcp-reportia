# Notas de release — mcp-reportia

Cada versión publicada de `@james.valencia/mcp-reportia` cierra con un **release**. Un release son
tres cosas:

1. **Una versión (semver) y su tag en git** (`v0.3.7`, `v0.4.0`…).
2. **Una nota de release dirigida a quien usa el paquete**, en este directorio.
3. **La anotación de qué versión está en uso en cada entorno**, que lleva quien mantiene el paquete.

Mientras no existan el tag y la publicación, la nota es un borrador: **no hay release**.

## Para quién se escribe

Para quien instala el paquete y lo conecta a un cliente MCP (un asistente de IA, un agente, una
aplicación propia), y para quien usa ese asistente para consultar Reportia. La nota dice **qué
pasa diferente para esa persona**: qué herramientas aparecen, cambian o dejan de existir, qué
variables de entorno se pueden usar y qué se corrige. Se escribe en español, tratando de **tú**.

| ❌ técnico | ✅ para quien usa el paquete |
|---|---|
| `fix(client): forward opts.query to buildUrl` | "Los filtros que le pides al asistente (fechas, NIT, límite) ya llegan completos a Reportia." |
| `feat: add cookie auth mode` | "Puedes conectar el paquete con una sesión ya iniciada usando `REPORTIA_COOKIE`." |
| `ci: retry con backoff` | No va en la nota: no cambia nada para quien usa el paquete. |

## Nombre del archivo

> **Cita pendiente de verificación.** Este bloque reproduce el texto canónico previsto para la
> v0.5.6 de `kaizen-org` en `release-notes/README.md`. Cuando se publique, se cotejará la cita
> con el original y se corregirá cualquier diferencia.

**Invariante: ninguna nota publicada queda sin sufijo de versión.** El nombre base
`AAAA-MM-DD-mcp-reportia.md` se usa **solo mientras la nota no se ha publicado**; al publicarse, la
nota se renombra y lleva su versión: `AAAA-MM-DD-mcp-reportia-vX.Y.Z.md`, con la fecha de
publicación de esa versión. Si un mismo día se publican dos versiones, **cada nota lleva la suya**.

### Nota absorbida: el distintivo `-integrada`

Cuando **una nota se integró en la nota definitiva de su versión**, la nota anterior se conserva con
el distintivo `-integrada`. Significa que **el contenido de esa nota se integró en la nota
definitiva de su versión**; no es la nota vigente, y quien busque qué cambió en esa versión debe leer
la otra. El nombre queda `AAAA-MM-DD-mcp-reportia-vX.Y.Z-integrada.md`. El distintivo es fijo: sin
él, nadie puede reconocer ni buscar una nota absorbida.

### Fecha de una versión

La fecha de una versión publicada es la de su **etiqueta**, no la de un commit cualquiera. Hay tres
casos, según cómo esté hecha la etiqueta (`git cat-file -t vX.Y.Z` devuelve `tag` si es anotada y
`commit` si es ligera):

| Etiqueta | Comando | Qué devuelve |
|---|---|---|
| Anotada | `git for-each-ref refs/tags/vX.Y.Z --format='%(taggerdate:short)'` | La fecha de la etiqueta. |
| Ligera | `git log -1 --format=%cd --date=short vX.Y.Z` | No hay fecha de etiqueta (no hay *tagger*): `%(taggerdate:short)` sale vacío. La mejor aproximación es la fecha del *committer* (`%cd`), **nunca** la del autor (`%ad`). |
| Regla que evita el caso ligero | Usar **siempre etiqueta anotada** y ponerla **el día de la publicación**. | La fecha de la versión **es** la de su etiqueta. |

En este repositorio hay 16 etiquetas: 9 ligeras y 7 anotadas, así que la ligera es la mayoría y una
guía que solo dijera «usa `%(taggerdate:short)`» dejaría sin respuesta a más de la mitad de los casos.

**Aviso:** el comando que se usaba antes, `git log -1 --format=%ad --date=short vX.Y.Z`, da la fecha
del **autor** del commit. Hoy coincide con la de la etiqueta en las etiquetas medidas, así que el
defecto está **latente**: el día que una etiqueta se ponga en otro día, o al recuperar un release
antiguo, se anunciaría una fecha que no es la de publicación.

### Cómo citar una nota

- **Una nota ya publicada se cita con su etiqueta** (el árbol de su tag, no la rama de código):
  el nombre del archivo puede haber cambiado desde entonces, pero **el contenido es el mismo**.
- **Si la nota no tiene etiqueta** (porque se escribió **después** de su propia etiqueta, o porque su
  versión se publicó sin etiqueta SemVer), se cita **por el commit en que se añadió** o **por una
  etiqueta posterior que ya la contenga**.
- Antes de enlazar, **comprueba que el archivo existe en el destino que eliges**
  (`git ls-tree --name-only <etiqueta-o-commit> release-notes/`).

## Cómo se escribe

Cada nota empieza con el nombre del paquete, la versión y la fecha, y tiene tres secciones:

- **Qué vas a notar**: los cambios visibles. Qué herramientas aparecen, cambian o se corrigen y
  qué variables de entorno se pueden usar. Promete solo lo que el cambio hace.
- **Lo que NO cambia**: para que nadie espere de más. Lo que sigue igual se dice de forma explícita.
- **Lo que todavía puede fallar**: los problemas conocidos que alguien puede encontrar, con el
  rodeo si lo hay. Una nota que oculta un problema conocido es peor que no tener nota. Si de una
  versión no se puede saber qué cambió para quien la usa, la nota lo dice
  («sin cambios visibles para quien usa el paquete») y no inventa.

Reglas:

- **Sin jerga interna**: nada de nombres de clases, ramas, tickets ni commits. Sí van los nombres
  de las herramientas MCP (`reportia_movements_list`) y de las variables de entorno
  (`REPORTIA_COOKIE`), porque son lo que la persona escribe o ve.
- Si un cambio es de seguridad, se explica **qué dejó de estar abierto**, no cómo se explotaba.
- Los cambios que solo son de infraestructura (CI, publicación, pruebas, documentación interna)
  **no van en la nota**: van en el [`CHANGELOG.md`](../CHANGELOG.md) técnico o en el release de
  GitHub.
- La nota describe lo que **está publicado** en esa versión, verificado contra el código del tag.
- Una nota de una versión ya publicada que descubre un fallo posterior lo declara en «Lo que
  todavía puede fallar», indicando en qué versión se corrigió.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Notas de release | `release-notes/AAAA-MM-DD-mcp-reportia-vX.Y.Z.md` (sin versión solo mientras no se publica) |
| Esta convención | `release-notes/README.md` |
| Registro técnico | [`CHANGELOG.md`](../CHANGELOG.md) |
| Versión y tag | git, en este repositorio |
| Paquete publicado | [`@james.valencia/mcp-reportia`](https://www.npmjs.com/package/@james.valencia/mcp-reportia) en npm |

Una versión sin nota para quien usa el paquete no está terminada: la nota es parte de la entrega.
