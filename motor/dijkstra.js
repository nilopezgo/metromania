// =============================================================================
// dijkstra.js
// La ruta más barata entre dos estaciones (Definición 8 y Proposición 3).
//
// Con la coloración f ya fija, pasar de la estación u a la estación v por el
// tramo uv cuesta:
//
//     peso(u → v) = w(uv) + c(v) + t · [f(u) ≠ f(v)]
//
//   w(uv)              precio del tramo
//   c(v)               precio de la estación a la que se llega
//   t · [f(u) ≠ f(v)]  precio del transbordo, solo si cambian de operador
//
// La búsqueda arranca cobrando c(origen). Así cada estación de la ruta se
// cobra una sola vez (al llegar a ella) y la suma de los pesos de una ruta es
// exactamente C_f(P). Como todos los pesos son positivos, Dijkstra funciona.
//
// Las estaciones de una ruta tienen que estar pintadas. Con la opción
// soloPintadas = true, la búsqueda solo pasa por estaciones con operador.
// =============================================================================


// Costo de pasar de u a v por el tramo uv, con la coloración dada.
export function pesoPaso(nivel, coloracion, u, v) {
  const precioTramo = nivel.tramos.get(u).get(v);
  const precioEstacion = nivel.costoEstacion.get(v);

  // Hay transbordo solo si las dos estaciones están pintadas y con operador distinto.
  let precioTransbordo = 0;
  const operadorU = coloracion[u];
  const operadorV = coloracion[v];
  if (operadorU !== undefined && operadorV !== undefined && operadorU !== operadorV) {
    precioTransbordo = nivel.costoTransbordo;
  }

  return precioTramo + precioEstacion + precioTransbordo;
}


// Busca la ruta más barata de origen a destino con la coloración dada.
//
// opciones.soloPintadas: si es true, solo se puede pasar por estaciones pintadas.
//
// Devuelve { ruta, costo }. Si no hay ningún camino posible devuelve
// { ruta: null, costo: Infinity }.
//
// Es la versión sencilla de Dijkstra, O(n²): en cada vuelta se busca a mano
// la estación con menor costo. Para mapas de 10 a 12 estaciones es más que
// suficiente y se puede seguir paso a paso en papel.
export function rutaMasBarata(nivel, coloracion, origen, destino, opciones) {
  let soloPintadas = false;
  if (opciones !== undefined && opciones.soloPintadas === true) {
    soloPintadas = true;
  }

  // Dice si la búsqueda puede pasar por una estación.
  function sePuedeUsar(id) {
    if (soloPintadas === false) {
      return true;
    }
    return coloracion[id] !== undefined;
  }

  if (!sePuedeUsar(origen) || !sePuedeUsar(destino)) {
    return { ruta: null, costo: Infinity };
  }

  // distancia: el menor costo conocido para llegar a cada estación.
  // anterior:  desde qué estación se llegó con ese costo (para reconstruir la ruta).
  // fijadas:   estaciones cuyo costo ya es definitivo.
  const distancia = new Map();
  for (const id of nivel.ids) {
    distancia.set(id, Infinity);
  }
  const anterior = new Map();
  const fijadas = new Set();

  // Al empezar ya se paga la estación de origen.
  distancia.set(origen, nivel.costoEstacion.get(origen));

  while (fijadas.size < nivel.ids.length) {
    // 1. Buscar la estación no fijada con menor distancia.
    //    Si hay empate, gana la que aparece primero en el nivel.
    let elegida = null;
    for (const id of nivel.ids) {
      if (fijadas.has(id)) {
        continue;
      }
      if (elegida === null || distancia.get(id) < distancia.get(elegida)) {
        elegida = id;
      }
    }

    // 2. Si ya no queda ninguna alcanzable, se termina.
    if (elegida === null || distancia.get(elegida) === Infinity) {
      break;
    }

    // 3. Su distancia ya es la definitiva.
    fijadas.add(elegida);
    if (elegida === destino) {
      break;
    }

    // 4. Relajar: mirar si pasando por la elegida se llega más barato a sus vecinos.
    for (const vecino of nivel.tramos.get(elegida).keys()) {
      if (fijadas.has(vecino) || !sePuedeUsar(vecino)) {
        continue;
      }
      const costoNuevo = distancia.get(elegida) + pesoPaso(nivel, coloracion, elegida, vecino);
      if (costoNuevo < distancia.get(vecino)) {
        distancia.set(vecino, costoNuevo);
        anterior.set(vecino, elegida);
      }
    }
  }

  if (distancia.get(destino) === Infinity) {
    return { ruta: null, costo: Infinity };
  }

  // Reconstruir la ruta caminando hacia atrás desde el destino.
  const alReves = [destino];
  let actual = destino;
  while (actual !== origen) {
    actual = anterior.get(actual);
    alReves.push(actual);
  }
  const ruta = alReves.reverse();

  return { ruta: ruta, costo: distancia.get(destino) };
}
