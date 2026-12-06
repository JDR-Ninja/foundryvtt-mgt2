# MGT2 — Mongoose Traveller (no oficial)

[Français](README.fr.md) · [English](README.en.md) · [Português (Brasil)](README.pt-BR.md)

Un sistema de juego no oficial para [Foundry Virtual Tabletop](http://foundryvtt.com), para Traveller
de Mongoose Publishing — desarrollado especialmente para la edición francesa traducida por
[Modül](https://www.gameontabletop.com/cf3161/traveller-vf.html).

> **Requiere Foundry VTT v14** (14.366 como mínimo).
>
> La interfaz y el diario de reglas están completos en español. El vocabulario Traveller sigue las
> traducciones comunitarias de Mongoose allí donde nombran un término; los títulos de los libros y
> los nombres de rasgos se quedan en inglés, a falta de una edición española que los nombre.

## Qué hace el sistema

* **Siete tipos de Actor** — Viajero, PNJ, Vehículo, Astronave, Robot, Mundo, Reserva.
* **Dieciocho tipos de Objeto** — del arma y la armadura al lote de carga, el pasaje, el componente
  de nave y el puesto de tripulación.
* **Creación de Viajeros en grupo**, en una cuadrícula de Viajeros × periodos, interrumpible sin
  perder nada, y jugada como la imprime el libro, de la cualificación al licenciamiento: educación
  previa a la carrera, reclutamiento, Sucesos Vitales, lesiones y atención médica, anagáticos,
  leyes de las especies. Las carreras, las educaciones, las tablas compartidas y las especies son
  plantillas que escribe el árbitro.
* **Combate espacial** y **batallas entre flotas**, con una banda de alcance por cada par de naves.
* **Comercio** — Perfil Universal de Mundo analizado, códigos comerciales derivados, comercio
  especulativo, tráfico de escala, manifiesto de bodega.
* **Viajes y salto**, con el combustible real, la hipoteca de la nave y las finanzas de la
  tripulación.
* **La cadena de daño completa**, resuelta del lado del defensor, con primeros auxilios, cirugía y
  recuperación.
* **Cincuenta y una reglas opcionales y variantes** en una sola pantalla de configuración, ordenadas
  por ámbito, cada una con el libro y la página de donde viene; las que ningún libro establece
  tienen su propia página. Una búsqueda las encuentra todas, y un filtro muestra lo que tu mesa ha
  modificado. Por defecto se juega tal como está impreso.
* **Una sola paleta, y es del lector** — cuatro ajustes preestablecidos, once colores de acento, claro
  u oscuro, y un par de éxito y fallo apto para daltonismo. Cada color de texto medido a 4,5:1 o
  mejor.
* **Cinco compendios que el sistema escribe él mismo** — qué hace con las reglas, un diario por
  idioma; una guía del sistema en treinta páginas; y la demostración, con un documento anotado para
  cada tipo de Actor y de Objeto salvo el contrato de recompensa, cinco Viajeros salidos de la
  creación y una Escena.
* **Un `?` en la barra de título** abre la guía por la página de la ventana. Por ahora la guía solo
  existe en inglés; la traducción francesa está por llegar.
* **Cuatro idiomas** — francés, inglés, español y portugués (Brasil).

El detalle versión por versión está en el [changelog](CHANGELOG.es.md).

## Lo que el sistema no hace, a propósito

* **Nunca programa el tiempo.** Una región enuncia su intervalo y su coste; el árbitro mueve el reloj.
  El asalto de combate es la única excepción, porque Foundry ya lo cuenta.
* **No incluye contenido sacado de los libros** — ninguna tabla de carrera, ningún catálogo de equipo,
  ningún texto de reglas. Incluye la estructura y los registros que los hacen funcionar.

## Capturas

<!-- Las capturas en español van en web/screenshots/es/ — ver web/screenshots/README.md -->

La hoja de Viajero en modo juego: habilidades, carreras y la pista de daño.

![Hoja de Viajero](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/es/character-sheet.webp)

El inventario: lo que se lleva encima, lo guardado, un contenedor y su contenido.

![Inventario](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/es/inventory.webp)

La ventana de tirada: la fórmula y el Efecto, calculados mientras se elige.

![Ventana de tirada](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/es/roll-prompt.webp)

La creación en grupo: una cuadrícula de Viajeros × periodos, interrumpible sin perder nada.

![Creación de Viajeros](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/es/chargen.webp)

El combate espacial: una banda de alcance por cada par de naves, y los puestos de la tripulación.

![Combate espacial](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/es/space-combat.webp)

La ficha de mundo: Perfil Universal de Mundo analizado, códigos comerciales derivados.

![Ficha de mundo](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/es/world.webp)

Los cuatro estilos visuales lado a lado sobre fondo oscuro: habilidades, equipo encima y luego dos contenedores en el almacén.

![Los cuatro estilos lado a lado](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/motion/styles-grid.webp)

## Licencia y estado

No oficial, y sin vínculo con Mongoose Publishing ni con Modül. Traveller es una marca de Mongoose
Publishing. Véase [LICENSE](LICENSE) y [CREDITS.md](CREDITS.md).
