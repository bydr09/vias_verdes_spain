# Observatorio de Vías Verdes — especificación

> Hacia dónde puede crecer el mapa. La web actual (`web/`) cubre una parte: mapa,
> buscador, filtros, fichas con procedencia y una capa editorial vacía en
> `web/data/observatorio.json`. Lo que se describe aquí es una propuesta, no el
> estado actual, y cualquier ampliación debe respetar las reglas de `AGENTS.md`.

**Propósito:** mantener un inventario geográfico y documental de las vías verdes
españolas y sus ampliaciones, con especial atención a tramos nuevos, obras,
proyectos y discontinuidades, distinguiendo lo que está oficialmente abierto de lo
que se puede recorrer de hecho.

## 1. Visión y propuesta de valor

Construir un **observatorio de infraestructuras cicloturistas**, no otro catálogo de rutas ni un sustituto de Wikiloc/Komoot. Debe responder: **¿qué tramos de antiguas líneas ferroviarias están oficialmente abiertos, cuáles se pueden recorrer realmente, qué obras o proyectos están avanzando y qué evidencia existe?**

Público: cicloturistas, usuarios de gravel/MTB, asociaciones, investigadores de patrimonio ferroviario y personas interesadas en inversiones públicas y continuidad de corredores.

**Diferenciador:** separar el *estado administrativo*, la *apertura oficial* y la *transitabilidad observada*, y conservar un historial verificable de cambios.

## 2. Experiencia de usuario

### 2.1 Pantalla principal: mapa + buscador + filtros

- Mapa de España con corredores y **segmentos individuales**, nunca un color único para toda una vía si sus tramos difieren.
- Buscador por nombre, municipio, provincia, comunidad y corredor ferroviario.
- Filtros por estado, fecha de última revisión, existencia de obras, incidencias, accesibilidad y disponibilidad de GPX.
- Leyenda ilustrativa: verde = apertura oficial confirmada; ámbar = obras; azul = proyecto/tramitación; rojo = suspendido/descartado; gris = desconocido. **Los colores representan una dimensión seleccionada, no sustituyen las otras.**
- Vista alternativa en listado, con enlaces directos a fichas.
- Cada elemento indica cuándo se comprobó y qué fuente respalda su estado.

### 2.2 Ficha de corredor y ficha de tramo

**Corredor:** nombre, descripción, antiguo trazado ferroviario, mapa, longitud documentada, segmentos ordenados, discontinuidades, municipios, enlaces oficiales y evolución histórica.

**Tramo:** extremos geográficos, geometría, kilómetros medidos y método de medición, firme, pendientes si hay datos, accesos, obstáculos, estado administrativo, apertura oficial, estado físico observado, fuentes y fecha de última comprobación.

Pestañas sugeridas: **Resumen · Tramos · Evolución · Fuentes · Incidencias**.

### 2.3 Ejemplo de lectura de la interfaz

```text
OBSERVATORIO DE VÍAS VERDES
[Buscar corredor...]  [Provincia] [Estado] [Actualizado desde]

MAPA DE TRAMOS                        FICHA DE CORREDOR
 ───── VERDE ─────                    Ruta de la Plata
 ───── ÁMBAR ─────                    [Resumen] [Tramos] [Evolución]
 ───── VERDE ─────                    Tramo A: apertura confirmada
                                      Tramo B: estado por verificar
                                      Tramo C: apertura confirmada
                                      Fuentes | Última revisión

Leyenda: abierto / obras / proyecto / suspendido / desconocido
```

*Este esquema es un wireframe, no un mapa real ni una afirmación sobre estados actuales.*

## 3. Modelo de estados: tres dimensiones obligatorias

| Dimensión | Ejemplos de valores | Qué significa |
|---|---|---|
| Administrativa | propuesto, estudio, proyecto, licitación, adjudicado, obras, suspendido, descartado, desconocido | Fase documental o contractual |
| Apertura oficial | abierto, no abierto, apertura parcial, desconocido | Reconocimiento público del uso |
| Condición física observada | transitable, transitable con limitaciones, cortado, no evaluado | Situación sobre el terreno, con fecha y evidencia |

**Reglas:** no inferir apertura de una foto, un GPX o una licitación; no inferir transitabilidad de una inauguración antigua; no tratar una previsión de apertura como fecha confirmada. Los estados pueden cambiar de forma independiente. Guardar estado anterior, nuevo, fecha, autor y evidencia.

## 4. Seguimiento de obras y proyectos

Registrar hitos con **fecha del hecho**, **fecha de publicación**, **fecha de comprobación**, organismo, documento/enlace y resumen verificable. Hitos posibles: anuncio, estudio, aprobación, financiación, licitación, adjudicación, inicio, modificación, paralización, recepción, inauguración, mantenimiento.

La ficha mostrará una línea temporal y permitirá comparar cómo estaba el mapa en una fecha pasada. Si una obra lleva mucho tiempo sin noticias, marcar **sin actualización reciente**, no automáticamente *paralizada*.

## 5. Novedades y alertas

- Feed de cambios confirmados: adjudicaciones, inicios de obra, aperturas, cortes y cambios de trazado.
- Suscripción opcional a corredores, provincias o tipos de evento.
- Detección semiautomática de novedades en fuentes públicas; **revisión humana antes de publicar cambios oficiales**.
- Alertas con enlace a fuente, fecha y descripción concreta de qué cambió.
- Evitar avisos repetidos cuando varias fuentes replican la misma noticia.

## 6. Aportaciones de ciclistas

Formulario para indicar fecha de paso, tramo exacto, tipo de incidencia, descripción, fotos opcionales y ubicación aproximada. Estados de moderación: pendiente, verificado como reporte de campo, rechazado, caducado. Mostrar siempre como **reporte de usuario** y nunca promover automáticamente a *estado oficial*. Evitar publicar datos personales o ubicaciones sensibles innecesarias.

## 7. Fuentes y calidad del dato

Fuentes candidatas: Fundación de los Ferrocarriles Españoles / programa Vías Verdes, diputaciones, ayuntamientos, gobiernos autonómicos, boletines oficiales, Plataforma de Contratación del Sector Público, documentación técnica y OpenStreetMap para geometría (respetando licencias y atribución).

Cada afirmación relevante debe conservar `source_url`, `source_type`, `publisher`, `published_at`, `checked_at`, `claim`, `verification_status` y, si procede, copia o referencia persistente del documento. Distinguir **fuente oficial**, **cartografía**, **prensa** y **reporte de campo**. Una ausencia de información no equivale a ausencia de proyecto.

## 8. Caso piloto: Ruta de la Plata

Usar el corredor Salamanca–Plasencia para validar el modelo, dividiéndolo en segmentos como Salamanca–Alba de Tormes, Alba–Navalmoral de Béjar y Navalmoral de Béjar–Plasencia **solo como punto de partida para investigar**. Antes de publicar, verificar límites, geometrías, kilómetros y estados en fuentes actuales. El objetivo es que el usuario vea claramente qué está oficialmente abierto, qué puede estar físicamente practicable sin apertura formal y qué documentación respalda cada conclusión.

Añadir otros corredores piloto de Castilla y León y Extremadura, como Eresma, sin presuponer estados ni trazados.

## 9. MVP y fases

**MVP (fase 1):** inventario pequeño y verificado; mapa segmentado; búsqueda/filtros; ficha de tramo/corredor; estados independientes; fuente y fecha; cronología básica; panel de administración; importación manual GeoJSON/GPX con validación.

**Fase 2:** comparación temporal, feed de novedades, seguimiento de licitaciones y alertas, con revisión editorial.

**Fase 3:** reportes de campo moderados, fotos, exportaciones autorizadas (incluidos enlaces a GPX oficiales cuando estén disponibles) y análisis de continuidad.

**No incluir inicialmente:** enrutador completo, red social, promesas de fechas de apertura calculadas por IA ni scraping indiscriminado.

## 10. Modelo de datos orientativo

- `Greenway`: identificador, nombre, descripción, corredor, ámbito territorial.
- `GreenwaySegment`: `greenway_id`, geometría, extremos, longitud, firme y metadatos.
- `SegmentStatus`: segmento, dimensión, valor, vigencia, fecha de revisión, evidencia.
- `Project`: proyecto asociado a uno o varios segmentos, promotor, descripción.
- `ProjectMilestone`: proyecto, tipo de hito, fechas, resumen, fuente.
- `EvidenceSource`: URL, organismo, tipo, fechas, estado de validación.
- `FieldReport`: segmento, fecha de observación, incidencia, moderación y evidencias.
- `ChangeLog` y `Subscription`: auditoría y seguimiento opcional.

Es una propuesta orientativa: en la web estática actual, el equivalente es el GeoJSON más la capa editorial.

## 11. Criterios de aceptación

1. Un corredor con estados diferentes se dibuja por tramos, sin simplificarlo a un solo estado.
2. Cada estado oficial mostrado tiene fuente verificable y fecha de revisión.
3. Un reporte de campo no puede cambiar el estado oficial.
4. La ficha distingue claramente *sin verificar* de *no existe*.
5. Un cambio de estado conserva historial y permite recuperar la versión anterior.
6. Los GPX/geometrías inválidos no se publican silenciosamente.
7. El mapa y el listado ofrecen información equivalente y son utilizables en móvil.
8. El MVP puede funcionar con carga editorial manual sin depender de automatizaciones externas.

## 12. Desarrollo

Al implementar una fase, partir del MVP del apartado 9, respetar el modelo de tres
dimensiones del apartado 3 y validar los criterios de aceptación del apartado 11.
No inventar datos reales ni estados de infraestructuras.

**Orden sugerido:** modelo de datos y fuentes → importación de tramos → mapa y filtros → fichas → cronología → edición → pruebas.
