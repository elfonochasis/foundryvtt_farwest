[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/B0B83H7BQ)

# Far West para Foundry VTT

> **No oficial.** Sistema hecho por un aficionado, sin relación con la editorial. *Far West* y sus textos pertenecen a sus autores y editoriales; para jugar necesitas los manuales originales. El sistema lo recuerda al iniciar un mundo.

[![Última versión](https://img.shields.io/github/v/release/elfonochasis/foundryvtt_farwest?label=versi%C3%B3n)](https://github.com/elfonochasis/foundryvtt_farwest/releases/latest)
![Foundry v13–v14](https://img.shields.io/badge/Foundry-v13%20%E2%80%93%20v14-orange)
[![Descargas](https://img.shields.io/github/downloads/elfonochasis/foundryvtt_farwest/total?label=descargas)](https://github.com/elfonochasis/foundryvtt_farwest/releases)

Sistema no oficial para *Far West*, el juego de wuxia y western de Adamant Entertainment, en **Foundry VTT v14**, compatible con v13. Interfaz y compendios en **español e inglés**. Hace falta el manual.

*Unofficial system for Far West, Adamant Entertainment's wuxia-western RPG. Interface and compendia in Spanish and English: it follows your Foundry language. You need the rulebook to play.*

![Hoja de héroe](docs/capturas/heroe.jpg)

## Instalación

En Foundry VTT: **Configuración → Sistemas de juego → Instalar sistema** y pega la URL de manifiesto:

```
https://github.com/elfonochasis/foundryvtt_farwest/releases/latest/download/system.json
```

Cada commit en `main` publica una versión nueva y Foundry avisa de la actualización.

> Las reglas están comprobadas con los ejemplos del manual, y el sistema se ha probado en Foundry 14.371 con un Narrador y un jugador conectados a la vez. En la [wiki](docs/wiki/Lo-que-falta-por-probar.md) está lo probado y lo que falta.

La [wiki](https://github.com/elfonochasis/foundryvtt_farwest/wiki) explica cómo se usa el sistema en Foundry: la hoja, las tiradas, las herramientas del director y los ajustes.

## La hoja

- **Pulsa** una recámara, una habilidad o un arma para tirar. **Mayús+clic** tira sin diálogo.
- El Espíritu es un cinto de cartuchos y cada herida, un balazo. Los dos se tocan para corregirlos.
- **Mejorar** pone el coste en experiencia junto a cada rasgo.
- **Arrastra** armas, estilos y habilidades a la barra de macros.

![Espíritu y habilidades](docs/capturas/heroe-2.jpg)
![Armas](docs/capturas/heroe-3.jpg)

La **creación** sigue los pasos del manual, con tiradas de origen y oficio, las ocho plantillas impresas y la cuenta de lo que queda por repartir.

![Creación](docs/capturas/creacion.jpg)

## En la mesa

![Tarjetas de chat](docs/capturas/chat.jpg)

- **D6Plus entero:** Dado Salvaje, Dados Salvajes por Espíritu antes o después de tirar, aspectos, Destino y Joss.
- **Los 80 estilos de kung fu:** reparten dados, cambian la habilidad, la iniciativa o el daño, y lanzan sus tiradas enfrentadas con su tabla.
- **Combate:** distancia medida entre fichas, maniobras, localizaciones, cobertura, visibilidad, escala, defensa que dura el asalto, y Espíritu para frenar el daño. Todo se puede deshacer.
- **Duelo:** miradas por asaltos, ventaja que se guarda y desenfundar pasando dados del arma a la iniciativa.
- **Heridas y curación**, Consecuencias, caídas, choques, vehículos y su tripulación.

![Diálogo de ataque](docs/capturas/dialogo.jpg)

## Mesa del Narrador

En los controles de token o con **Mayús+N**: estado del grupo, tiradas pedidas, aspectos forzados, premios, peligros, aspectos de la escena, y generadores de aventuras, poblados, encuentros y nombres.

![Mesa del Narrador](docs/capturas/panel.jpg)

## Compendios

8 héroes de plantilla, 31 personajes y animales, 3 vehículos, 80 estilos, 68 armas, 280 bienes, armaduras e ingenios, 102 rasgos entre ventajas, defectos, clanes, orígenes y oficios, 13 tablas y la pantalla del Narrador, en los dos idiomas. Las descripciones son resúmenes con su página: el texto completo está en el manual.

## Ilustraciones de tu manual

El sistema no reparte las ilustraciones ni los textos del libro. Si tienes el PDF, en **Configurar ajustes → Far West → Usar el arte del manual** se sacan en tu navegador unas 135 ilustraciones, listas para retratos y fichas, y si quieres las páginas como diarios. Los ocho clanes se visten solos.

## Lo que el manual deja abierto

Está explicado en [Dudas del manual](docs/wiki/Dudas-del-manual.md). Lo que más se nota:

- **Explosivos:** la tabla de la página 113 repite el alcance en la columna de daño. El daño está vacío: escribe el de tu mesa.
- **Estrellas Errantes:** su plantilla da 24 de Espíritu y la fórmula, 26. Se usa el 24 impreso.
- **Defensa de los sin rango:** su número fijo es la dificultad, tal cual. Hay un ajuste para usar la mayor entre esa y la del arma.
- **Gente corriente:** el manual no dice qué armas lleva, así que llega sin ellas.

## Traducir

Todo el texto del sistema está en `lang/es.json`. Para traducirlo, copia ese archivo como `lang/xx.json` (con el código del idioma), traduce los textos sin tocar las claves ni lo que va entre llaves, como `{nombre}`, y añádelo a `languages` en `system.json`. Los pasos y detalles están en la [wiki](https://github.com/elfonochasis/foundryvtt_farwest/wiki/Traducir). Las traducciones son bienvenidas como *pull request*.

## Soporte y otros sistemas

En **Configurar ajustes → Far West → Soporte y otros sistemas**, o en la barra lateral:

- **Informar de un error:** abre una [incidencia en GitHub](https://github.com/elfonochasis/foundryvtt_farwest/issues) o un correo con el diagnóstico ya relleno.
- **Más sistemas y módulos:** el [recopilatorio](https://github.com/elfonochasis/recopilatorio_foundryvtt), con el manifiesto de cada uno.

## Desarrollo

```
npm install
npm run check      # archivos, iconos, textos y acciones que se citan
npm test           # reglas con los ejemplos del manual y partidas simuladas
npm run textos     # genera lang/ desde tools/textos.tsv
npm run capturas   # vuelve a hacer docs/capturas
```

El contenido está en `module/contenido/`, en parejas de español e inglés. El diseño, en [`DESIGN.md`](DESIGN.md).

## Licencia

Código bajo MIT. *Far West* es de Adamant Entertainment. Proyecto de aficionados, gratuito y sin relación con la editorial. Arte, iconos y tipografías, en [`CREDITOS.md`](CREDITOS.md).
