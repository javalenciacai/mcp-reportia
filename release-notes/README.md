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

El texto común de este apartado son **las tres viñetas de nombres** (la codificación y la frontera son de cada repo) → y se cita literal.
El texto común de los apartados siguientes es el canónico de `kaizen-org`, publicado en la etiqueta
`v0.5.10` ([`release-notes/README.md` de esa etiqueta](https://github.com/javalenciacai/kaizen-org/blob/v0.5.10/release-notes/README.md)).
Se cita literal; los ejemplos y las reglas propias de este repo quedan aquí.

- Una nota por versión publicada con tag SemVer: `AAAA-MM-DD-mcp-reportia-vX.Y.Z.md` (por ejemplo, `2026-11-27-mcp-reportia-v0.5.1.md`).
- **Ninguna nota publicada queda sin sufijo de versión.** El nombre base `AAAA-MM-DD-mcp-reportia.md` se usa solo mientras la nota no se ha publicado; al publicarse, el nombre lleva su versión (`AAAA-MM-DD-mcp-reportia-vX.Y.Z.md`).
- Si un mismo día se publican dos versiones, cada nota lleva la suya. No hace falta ninguna regla especial para ese caso.

### Nota absorbida: el distintivo `-integrada`

Cuando el contenido de una nota se integró en la nota definitiva de su versión, la nota anterior no se borra: se conserva con el distintivo `-integrada`, y el nombre queda `AAAA-MM-DD-mcp-reportia-vX.Y.Z-integrada.md`.

- **Significado fijo:** `-integrada` significa que **el contenido de esa nota se integró en la nota definitiva de su versión**. Ese es el único sentido del distintivo.
- **Por qué fijo:** si cada autor usara una palabra distinta, nadie podría reconocer ni buscar las notas absorbidas.
- **Qué hacer con ella:** conservarla tal cual, sin editarla. Para saber qué dice la versión, se lee la nota definitiva (la que lleva el mismo `vX.Y.Z` sin distintivo).

### Cómo citar una nota

1. **Nota ya publicada, con etiqueta:** se cita con su etiqueta, enlazando al fichero **en el árbol de esa etiqueta** (`.../blob/vX.Y.Z/release-notes/<nombre>.md`), no a la rama de código. El nombre pudo cambiar desde entonces (por ejemplo, una nota publicada con el nombre base y renombrada después con su versión); el contenido es el mismo, y la etiqueta conserva la ruta de entonces.
2. **Nota sin etiqueta:** ocurre cuando la nota se escribió **después** de su propia etiqueta, o cuando su versión se publicó sin etiqueta SemVer. Se cita **por el commit en que se añadió**, o **por una etiqueta posterior que ya la contenga**.
3. **Nota sin publicar:** no se cita como publicada; se referencia por el PR que la introduce.

Antes de enlazar, **comprueba que el fichero existe en el destino elegido** (etiqueta o commit): `git cat-file -e <destino>:release-notes/<nombre>.md` no debe dar error.

**Cuando la nota ya cambió de nombre, cita el nombre que tiene en su etiqueta.** El árbol de una etiqueta conserva el nombre que la nota tenía cuando se publicó: si después se renombró (por ejemplo, al pasar a llevar su versión), **el nombre del árbol de esa etiqueta no cambia**. Por eso la cita va al fichero **con el nombre que tiene en esa etiqueta**, y si además se quiere la versión actual, esa se cita **por el commit** que la añadió. Es decir: **una guía no cita un nombre, cita un nombre-con-su-etiqueta**.

### Fecha de una versión

La fecha de una versión publicada es la de **su etiqueta**, no la del commit al que apunta.

- **Etiqueta anotada:** `git for-each-ref --format='%(taggerdate:short)' refs/tags/vX.Y.Z`. Es la fecha en que se etiquetó, que es la de publicación.
- **Etiqueta ligera:** no tiene fecha de etiqueta (no hay `tagger`). La mejor aproximación es la fecha del **committer**: `git log -1 --format=%cd --date=short vX.Y.Z`. **Nunca** se usa la del autor (`%ad`), que puede ser anterior si alguien hizo `rebase` o `amend`.
- **Regla que evita el caso anterior:** usar siempre etiqueta anotada y crearla el día de la publicación. Así la fecha de la versión **es** la de su etiqueta y no hay nada que aproximar.

**Aviso:** `git log -1 --format=%ad --date=short vX.Y.Z` (fecha del autor) coincide hoy con la fecha de la etiqueta en las versiones revisadas, por lo que el defecto está latente. El día que se etiquete en otro día, o al recuperar un release antiguo, se anunciará una fecha que no es la de publicación. Por eso no basta con que el comando sea correcto: esta regla debe aplicarse siempre.

## Contenido propio de este repo

Este apartado **no forma parte del texto común**: es de `mcp-reportia`. Complementa los apartados «Cómo citar una nota» y «Fecha de una versión», de los que se movió sin cambiar su texto.

### Ejemplo propio de «Cómo citar una nota»

**Ejemplo de este repo** (no forma parte del texto común). La nota de la v0.5.1 dentro de la etiqueta
`v0.5.1` se llama `2026-11-27-mcp-reportia.md`: su nombre cambió después, cuando se le añadió la versión.
Se cita con su etiqueta, en el árbol de esa etiqueta, con el nombre que tiene allí:
<https://github.com/javalenciacai/mcp-reportia/blob/v0.5.1/release-notes/2026-11-27-mcp-reportia.md>
(`git cat-file -e v0.5.1:release-notes/2026-11-27-mcp-reportia.md` no da error). Con el nombre actual de la
rama (`2026-11-27-mcp-reportia-v0.5.1.md`), que solo difiere en el sufijo de versión, esa cita no resolvería dentro de la etiqueta.

### Dato propio de «Fecha de una versión»

En este repositorio hay 16 etiquetas: 9 ligeras y 7 anotadas, así que la ligera es la mayoría y una
guía que solo dijera «usa `%(taggerdate:short)`» dejaría sin respuesta a más de la mitad de los casos.

## Cómo se escribe cada afirmación

El **texto común** de este apartado y del siguiente («Reglas de escritura») es el que todos los repos citan literal. Los ejemplos van aparte y cada repo conserva los suyos.

Cada cosa que la nota dice tiene una de estas tres formas, y no se mezclan:

1. **Un hecho.** Lo que el cambio hace, medido. Si no lo has medido, no lo escribas.
2. **Una probabilidad, sin disfrazarla de hecho.** Si el efecto depende de que el fallo fuera puntual, se dice **con su matiz o con su cifra** ("suele bastar", "en 7 de 9 cargas"), y **nunca como garantía** ("si recupera", "siempre", "queda resuelto"): una probabilidad presentada como hecho tranquiliza a quien lee y lo hace decidir sobre una garantía que no existe.
3. **La acción que funciona.** Lo que la persona puede hacer cuando algo falla, si lo has medido.

### Ejemplos de este repo

Solo ilustran las tres formas; no forman parte del texto común.

1. **Un hecho:** "`reportia_health` informa la versión real del paquete"; "el comando `mcp-reportia` instalado arranca el servidor en Linux".
2. **Una probabilidad:** "suele bastar", o "en N de M intentos", con N y M medidos.
3. **La acción que funciona:** "si tu cliente no recibe respuesta, ejecuta el archivo del servidor directamente"; solo si lo has medido.

## Reglas de escritura

Complementan las tres formas de «Cómo se escribe cada afirmación»; se aplican a toda nota:

- Los **problemas conocidos** van declarados en «Lo que todavía puede fallar».
- **No afirmes en plural y absoluto** lo que solo se cumple en parte: si es una parte, di "parte de…".
- **No enumeres en la nota** lo que es inventario técnico: el detalle exacto va en el PR o en el `CHANGELOG.md`, y la nota lo cuenta en general.
- **No prometas** que se conserva el trabajo en curso si no lo has medido.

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
