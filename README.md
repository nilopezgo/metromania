# Metro Manía

Proyecto final de Matemáticas Discretas I (2025963), Universidad Nacional de Colombia.

El jugador asigna un **operador** (un color) a cada estación sin que dos estaciones **peleadas** queden con el mismo operador (coloración propia), y traza la **ruta más barata** de cada viaje. Cada operador usado cuesta, cada estación y cada tramo cuestan, y cada cambio de operador dentro de una ruta cobra un **transbordo**. El motor verifica las jugadas y calcula el óptimo con Dijkstra.

El proyecto tiene tres partes: el **motor** (la lógica), una **consola** para probarlo y la **interfaz web**. La consola y la web usan el mismo motor sin tocarlo.

## Requisitos

Node.js 18 o superior. No hay que instalar paquetes.

## Uso

**Jugar en el navegador:** abrir `juego.html` con doble clic. Es la versión empaquetada en un solo archivo.

```bash
node consola.js                      # jugar en la consola
node herramientas/empaquetar.js      # regenerar juego.html después de cambiar el motor, la web o un nivel
node pruebas/pruebas.js              # correr las pruebas
node herramientas/calcular-optimos.js  # óptimo y presupuesto de cada nivel
```

Ejemplo de partida (nivel 5):

```
> nivel 5
> pintar 1 Am Re Te Ch
> pintar 2 Ke
> pintar 3 Ga
> ruta 1 Am Re Te Ch
> terminar
```

Escribe `ayuda` en la consola para ver todos los comandos.

## Reglas

- Solo hay que pintar las estaciones de la ruta (se pueden pintar más). Entre las estaciones pintadas, dos peleadas no pueden tener el mismo operador.
- Cada operador distinto que se use cuesta, aunque pinte estaciones fuera de la ruta. Las estaciones y los tramos se pagan solo si la ruta pasa por ellos.
- Un nivel tiene uno o varios viajes. Todos comparten la misma coloración.
- Colores y rutas se pueden cambiar en cualquier orden. `terminar` valida todo.
- El nivel se supera si **Total ≤ presupuesto**. Siempre se muestra la solución óptima.
- Estrellas: mínimo de operadores para las estaciones de tu ruta, ruta más barata con lo que pintaste, total óptimo.

## Estructura

```
juego-metro/
├── motor/                  lógica pura: no imprime ni lee archivos
│   ├── modelo.js           Def. 1–7: validar nivel, coloración propia, rutas, transbordos, costos
│   ├── dijkstra.js         Def. 8 y Prop. 3: ruta más barata para una coloración
│   ├── coloracion.js       Prop. 1 (clique), Prop. 2 (voraz), χ(H), recorrer coloraciones propias
│   ├── optimo.js           mejor coloración + rutas del nivel
│   ├── partida.js          estado de una partida y reglas del juego
│   └── index.js            lo que importan la consola y la web
├── consola.js              interfaz de texto
├── web/                    interfaz web (módulos; necesita servidor o GitHub Pages)
│   ├── index.html
│   ├── estilos.css
│   ├── main.js             arranque de la versión con servidor
│   ├── interfaz.js         arma la página, recibe los clics y vuelve a dibujar
│   ├── mapa.js             dibuja el mapa: rieles, rutas, estaciones, etiquetas
│   ├── peleas.js           grupos de rivales y rayos de las peleas
│   ├── ventanas.js         ventana de inicio de nivel y ventana de resultado
│   ├── tutorial.js         tutorial guiado sobre el Nivel 1 (pasos, globo, zona iluminada)
│   ├── fondo.js            ilustración de fondo o ciudad dibujada con código
│   ├── imagenes.js         elige entre la imagen propia y el dibujo provisional
│   ├── utilidades.js       colores, escapar texto, distancias, azar con semilla
│   ├── dibujos.js          dibujos provisionales (SVG) de cada ícono
│   ├── recursos/           imágenes propias (PNG) y fondos (JPG)
│   └── fuentes/            tipografías
├── juego.html              web empaquetada en un solo archivo (se abre con doble clic)
├── niveles/nivel01.json …  niveles
├── niveles/indice.json     lista de niveles que carga la web
├── herramientas/
│   ├── calcular-optimos.js
│   └── empaquetar.js       genera juego.html
└── pruebas/pruebas.js
```

## Qué función implementa cada definición

| Definición o resultado | Función |
| --- | --- |
| Def. 1–3: mapa G, costos, grafo de peleas H | `validarNivel`, `prepararNivel` (modelo.js) |
| Def. 4: coloración propia de las estaciones pintadas | `esColoracionPropia`, `peleasEnConflicto`, `operadoresUsados`, `estacionesSinPintar` |
| Def. 5: ruta | `revisarRuta`, `esRutaValida` |
| Def. 6: transbordos | `contarTransbordos` |
| Def. 7: costo de la ruta y total | `costoRuta`, `costoTotal` |
| Def. 8 + Prop. 3: peso para Dijkstra (solo por estaciones pintadas) | `pesoPaso`, `rutaMasBarata` (dijkstra.js) |
| Prop. 1: un clique de q estaciones obliga a q operadores | `cliqueMaximo` (coloracion.js) |
| Prop. 2: Δ + 1 operadores siempre alcanzan | `coloracionVoraz` |
| Número cromático χ(H[S]) de un conjunto de estaciones S | `numeroCromatico` |
| Objetivo del nivel | `calcularOptimo` (optimo.js) |

**Peso de Dijkstra.** Ir de u a v cuesta `w(uv) + c(v) + t·[f(u) ≠ f(v)]`, y la búsqueda arranca con `c(origen)`. Así cada estación de la ruta se cobra una sola vez, al llegar a ella, y la suma de pesos de una ruta es exactamente su costo C_f(P), todo en enteros.

## Los 12 niveles

Cada nivel agrega una idea nueva. El presupuesto de los niveles 9 a 12 es exactamente el óptimo: solo pasa la solución perfecta.

| # | Nivel | Estaciones | Viajes | Presupuesto | Qué enseña |
| --- | --- | --- | --- | --- | --- |
| 1 | Primer viaje | 5 | 1 | $24 | Buscar la ruta más barata (sin peleas) |
| 2 | Lo más corto no es lo más barato | 6 | 1 | $19 | Las estaciones también cuestan: lo más corto no es lo más barato |
| 3 | Dos que no se hablan | 4 | 1 | $17 | Una pelea en la ruta corta: conviene rodear |
| 4 | Barrios rivales | 6 | 1 | $27 | Origen y destino rivales: dónde hacer el transbordo |
| 5 | El triángulo | 7 | 1 | $33 | Un triángulo de peleas obliga a 3 operadores |
| 6 | Dos viajes, los mismos operadores | 7 | 2 | $50 | Dos viajes comparten operadores |
| 7 | Hora pico | 8 | 1 | $28 | Transbordo caro: evitar las rutas con peleas |
| 8 | Por arriba o por abajo | 8 | 1 | $45 | Menos tramos pero muchas peleas: contar transbordos |
| 9 | Cuatro rivales | 10 | 1 | $42 | Cuatro estaciones peleadas entre sí: 4 operadores |
| 10 | Rutas que se cruzan | 8 | 2 | $50 | Dos viajes que se cruzan |
| 11 | Operadores carísimos | 8 | 1 | $43 | Operadores carísimos: mejor varios transbordos que un operador más |
| 12 | Gran final | 10 | 3 | $99 | Gran final: tres viajes |

## Formato de un nivel

```json
{
  "id": 5,
  "titulo": "El triángulo",
  "descripcion": "Kennedy, Galerías y Teusaquillo se pelean entre sí.",
  "costoOperador": 5,
  "costoTransbordo": 6,
  "presupuesto": 33,
  "viajes": [{ "origen": "Am", "destino": "Ch" }],
  "estaciones": [{ "id": "Am", "nombre": "Américas", "costo": 1 }],
  "tramos": [{ "u": "Am", "v": "Ke", "costo": 3 }],
  "peleas": [["Ke", "Ga"], ["Ga", "Te"], ["Ke", "Te"]]
}
```

Los costos deben ser enteros positivos (el transbordo puede ser 0). Si falta `presupuesto`, se usa el óptimo. La interfaz web usa `"x"` y `"y"` de cada estación para dibujarla, y opcionalmente `"etiqueta": "arriba"` o `"abajo"` para elegir dónde va su nombre; el motor ignora esos campos.

## Límites

El óptimo se calcula probando todas las coloraciones propias parciales (cada estación pintada con algún operador o sin pintar, sin contar dos veces las que solo renombran colores), con una poda que no cambia el resultado. Los niveles deben ser pequeños (hasta unas 10 estaciones); para revisar uno nuevo se usa `herramientas/calcular-optimos.js`.

## Interfaz web

- `juego.html` se abre con doble clic y funciona sin internet. Hay que regenerarlo con `node herramientas/empaquetar.js` cada vez que cambie algo.
- `web/index.html` es la versión con módulos, la que se publica en GitHub Pages (queda en `.../web/`). Abierta con doble clic no funciona, porque los navegadores bloquean los módulos en archivos locales; para probarla en el computador se usa un servidor local (por ejemplo `npx serve .` y abrir `/web/`).
- Los archivos de `web/` no tienen reglas propias: todo lo que valida o cobra lo preguntan a la clase `Partida`. Así, cambiar el diseño visual no puede romper la matemática.

## Imágenes y tipografías

La interfaz trae dibujos provisionales para todo. Para cambiarlos por imágenes propias:

1. Guardar cada imagen como PNG con fondo transparente en `web/recursos/`, con uno de estos nombres:
   `estacion` (o `estacion-1a` … `estacion-8b`, según el precio), `operador`, `ruta`, `deshacer`, `reiniciar`, `pista`, `solucion`, `gorra-1` … `gorra-6`, `borrador`, `pin`, `bandera`, `ticket`, `candado`, `estrella`, `estrella-vacia`, `tren`, `borrar-ruta`, `cinta`, `corona`, `check`, `equis`, `cerrar`, `estacion-letrero`, `transbordo`, `rayo`, `destello`, `brillito`, `rieles`.
   Fondos (JPG): `fondo-1` … `fondo-12` (uno por nivel), `fondo-grupo1` … `fondo-grupo3` (uno por cada 4 niveles) o `fondo` (uno para todos).
2. Correr `node herramientas/empaquetar.js`. Las imágenes que existan reemplazan a los dibujos; las que falten siguen con el dibujo provisional.

Recomendado: 512 × 512 px, mismo estilo para todas, sin texto adentro. Los colores de los operadores son #3b82f6, #f97316, #10b981, #a855f7, #eab308 y #ec4899.

Tipografías: Lilita One (títulos, números y botones) y Nunito (textos), con licencia libre SIL OFL. Están en `web/fuentes/` y van incrustadas en `juego.html`, así que el juego funciona sin internet.

## Estilo del código

El código está escrito para que se pueda leer y explicar fácil: funciones cortas con nombres en español, un comentario al inicio de cada archivo y de cada función, `if` en vez de operadores ternarios, ciclos `for` en vez de cadenas de `map`/`filter`/`reduce`, y concatenación de textos con `+`. Los algoritmos son los mismos de antes, con la misma velocidad: las pruebas comparan el motor contra métodos de fuerza bruta en los 12 niveles.
