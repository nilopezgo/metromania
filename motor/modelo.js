// =============================================================================
// modelo.js
// Aquí está el modelo matemático del juego (Definiciones 1 a 7).
//
//   G = (V, E)   el mapa: estaciones (vértices) y tramos (aristas)       Def. 1
//   w, c, L, t   costos: de cada tramo, de cada estación, de cada         Def. 2
//                operador y de cada transbordo
//   H = (V, F)   el grafo de peleas: dos estaciones peleadas no           Def. 3
//                pueden tener el mismo operador
//   f            la coloración: a cada estación pintada le da un          Def. 4
//                operador (un número 1, 2, 3, ...)
//   P            una ruta: la lista de estaciones de un viaje             Def. 5
//   T_f(P)       los transbordos de una ruta                              Def. 6
//   C_f(P)       el costo de una ruta y el total del nivel                Def. 7
//
// Este archivo solo hace cálculos: no dibuja ni imprime nada. Por eso lo
// usan igual la consola, la página web y las pruebas.
// =============================================================================


// -----------------------------------------------------------------------------
// Funciones pequeñas de ayuda
// -----------------------------------------------------------------------------

// Dice si x es un número entero mayor que 0.
function esEnteroPositivo(x) {
  return Number.isInteger(x) && x > 0;
}

// Dice si x es un número entero mayor o igual que 0.
function esEnteroNoNegativo(x) {
  return Number.isInteger(x) && x >= 0;
}

// Devuelve un texto que representa el par {u, v} sin importar el orden.
// Así "Am|Ke" sirve tanto para (Am, Ke) como para (Ke, Am).
export function clavePar(u, v) {
  if (u < v) {
    return u + '|' + v;
  } else {
    return v + '|' + u;
  }
}


// -----------------------------------------------------------------------------
// Leer los viajes del nivel
// -----------------------------------------------------------------------------

// Un nivel puede traer "viajes": [{origen, destino}, ...]
// o, si tiene un solo viaje, los campos "origen" y "destino".
// Esta función siempre devuelve una lista de viajes.
function leerViajes(datos) {
  const viajes = [];
  if (Array.isArray(datos.viajes)) {
    for (const v of datos.viajes) {
      viajes.push({ origen: v.origen, destino: v.destino });
    }
  } else if (datos.origen !== undefined && datos.destino !== undefined) {
    viajes.push({ origen: datos.origen, destino: datos.destino });
  }
  return viajes;
}


// -----------------------------------------------------------------------------
// Validar un nivel
// -----------------------------------------------------------------------------

// Revisa que el archivo JSON de un nivel cumpla todas las reglas del modelo.
// Devuelve una lista de textos con los errores. Si la lista está vacía,
// el nivel es válido.
export function validarNivel(datos) {
  const errores = [];

  if (!datos || typeof datos !== 'object') {
    errores.push('El nivel no es un objeto.');
    return errores;
  }

  // 1. Estaciones: cada una con id único y costo entero positivo.
  let estaciones = [];
  if (Array.isArray(datos.estaciones)) {
    estaciones = datos.estaciones;
  }
  if (estaciones.length < 2) {
    errores.push('El nivel necesita al menos 2 estaciones.');
  }

  const ids = new Set();
  for (const e of estaciones) {
    if (typeof e.id !== 'string' || e.id === '') {
      errores.push('Hay una estación sin id.');
    } else if (ids.has(e.id)) {
      errores.push('La estación ' + e.id + ' está repetida.');
    } else {
      ids.add(e.id);
    }
    if (!esEnteroPositivo(e.costo)) {
      errores.push('La estación ' + e.id + ' debe tener un costo entero positivo.');
    }
  }

  // 2. Tramos: unen dos estaciones distintas que existen, sin repetirse,
  //    y con costo entero positivo.
  let tramos = [];
  if (Array.isArray(datos.tramos)) {
    tramos = datos.tramos;
  }
  const tramosVistos = new Set();
  for (const tramo of tramos) {
    const nombre = tramo.u + '–' + tramo.v;
    if (!ids.has(tramo.u) || !ids.has(tramo.v)) {
      errores.push('El tramo ' + nombre + ' usa una estación que no existe.');
    } else if (tramo.u === tramo.v) {
      errores.push('El tramo ' + nombre + ' une una estación consigo misma.');
    } else {
      const clave = clavePar(tramo.u, tramo.v);
      if (tramosVistos.has(clave)) {
        errores.push('El tramo ' + nombre + ' está repetido.');
      }
      tramosVistos.add(clave);
    }
    if (!esEnteroPositivo(tramo.costo)) {
      errores.push('El tramo ' + nombre + ' debe tener un costo entero positivo.');
    }
  }

  // 3. Peleas: pares [u, v] de estaciones distintas que existen, sin repetirse.
  let peleas = [];
  if (Array.isArray(datos.peleas)) {
    peleas = datos.peleas;
  }
  const peleasVistas = new Set();
  for (const pelea of peleas) {
    if (!Array.isArray(pelea) || pelea.length !== 2) {
      errores.push('Cada pelea debe ser un par [u, v].');
      continue;
    }
    const u = pelea[0];
    const v = pelea[1];
    const nombre = u + '–' + v;
    if (!ids.has(u) || !ids.has(v)) {
      errores.push('La pelea ' + nombre + ' usa una estación que no existe.');
    } else if (u === v) {
      errores.push('La pelea ' + nombre + ' une una estación consigo misma.');
    } else if (peleasVistas.has(clavePar(u, v))) {
      errores.push('La pelea ' + nombre + ' está repetida.');
    } else {
      peleasVistas.add(clavePar(u, v));
    }
  }

  // 4. Costos generales del nivel.
  if (!esEnteroPositivo(datos.costoOperador)) {
    errores.push('costoOperador debe ser un entero positivo.');
  }
  if (!esEnteroNoNegativo(datos.costoTransbordo)) {
    errores.push('costoTransbordo debe ser un entero mayor o igual que 0.');
  }
  if (datos.presupuesto !== undefined && !esEnteroPositivo(datos.presupuesto)) {
    errores.push('presupuesto debe ser un entero positivo.');
  }

  // 5. Viajes: al menos uno, con origen y destino distintos que existan.
  const viajes = leerViajes(datos);
  if (viajes.length === 0) {
    errores.push('El nivel necesita al menos un viaje (origen y destino).');
  }
  for (const viaje of viajes) {
    const nombre = viaje.origen + ' → ' + viaje.destino;
    if (!ids.has(viaje.origen) || !ids.has(viaje.destino)) {
      errores.push('El viaje ' + nombre + ' usa una estación que no existe.');
    } else if (viaje.origen === viaje.destino) {
      errores.push('El viaje ' + nombre + ' empieza y termina en la misma estación.');
    }
  }

  // 6. Cada viaje debe tener al menos un camino posible en G.
  //    Se revisa con un recorrido en anchura (BFS) desde el origen.
  if (errores.length === 0) {
    // Lista de vecinos de cada estación.
    const vecinos = new Map();
    for (const id of ids) {
      vecinos.set(id, []);
    }
    for (const tramo of tramos) {
      vecinos.get(tramo.u).push(tramo.v);
      vecinos.get(tramo.v).push(tramo.u);
    }

    for (const viaje of viajes) {
      const alcanzadas = new Set();
      alcanzadas.add(viaje.origen);
      const cola = [viaje.origen];
      let posicion = 0;
      while (posicion < cola.length) {
        const actual = cola[posicion];
        posicion = posicion + 1;
        for (const vecino of vecinos.get(actual)) {
          if (!alcanzadas.has(vecino)) {
            alcanzadas.add(vecino);
            cola.push(vecino);
          }
        }
      }
      if (!alcanzadas.has(viaje.destino)) {
        errores.push('No hay ningún camino de ' + viaje.origen + ' a ' + viaje.destino + '.');
      }
    }
  }

  return errores;
}


// -----------------------------------------------------------------------------
// Preparar un nivel
// -----------------------------------------------------------------------------

// Convierte el JSON del nivel (ya revisado) en un objeto cómodo para el motor.
// Guarda G y H como listas de adyacencia (Map), para que preguntar
// "¿hay tramo entre u y v?" o "¿u y v pelean?" sea inmediato.
export function prepararNivel(datos) {
  const errores = validarNivel(datos);
  if (errores.length > 0) {
    throw new Error('Nivel inválido:\n- ' + errores.join('\n- '));
  }

  // Lista de ids en el mismo orden del archivo.
  const ids = [];
  // estacion: id -> objeto completo de la estación (nombre, costo, x, y...).
  const estacion = new Map();
  // costoEstacion: id -> c(v).
  const costoEstacion = new Map();
  for (const e of datos.estaciones) {
    ids.push(e.id);
    estacion.set(e.id, e);
    costoEstacion.set(e.id, e.costo);
  }

  // tramos: el grafo G. Para cada estación u, un Map con sus vecinos v y el costo w(uv).
  const tramos = new Map();
  for (const id of ids) {
    tramos.set(id, new Map());
  }
  for (const tramo of datos.tramos) {
    tramos.get(tramo.u).set(tramo.v, tramo.costo);
    tramos.get(tramo.v).set(tramo.u, tramo.costo);
  }

  // peleas: el grafo H. Para cada estación u, el conjunto de estaciones que pelean con u.
  // listaPeleas: las mismas peleas como lista de pares [u, v].
  const peleas = new Map();
  for (const id of ids) {
    peleas.set(id, new Set());
  }
  const listaPeleas = [];
  if (Array.isArray(datos.peleas)) {
    for (const pelea of datos.peleas) {
      const u = pelea[0];
      const v = pelea[1];
      peleas.get(u).add(v);
      peleas.get(v).add(u);
      listaPeleas.push([u, v]);
    }
  }

  let titulo = '';
  if (datos.titulo !== undefined) {
    titulo = datos.titulo;
  }
  let descripcion = '';
  if (datos.descripcion !== undefined) {
    descripcion = datos.descripcion;
  }

  return {
    id: datos.id,
    titulo: titulo,
    descripcion: descripcion,
    ids: ids,
    estacion: estacion,
    costoEstacion: costoEstacion,
    tramos: tramos,
    peleas: peleas,
    listaPeleas: listaPeleas,
    viajes: leerViajes(datos),
    costoOperador: datos.costoOperador,
    costoTransbordo: datos.costoTransbordo,
    presupuesto: datos.presupuesto,
  };
}


// -----------------------------------------------------------------------------
// Definición 4: coloración parcial propia
//
// No hace falta pintar todas las estaciones. f se define solo sobre las
// estaciones pintadas S, y debe ser propia: si u y v están pintadas y pelean,
// entonces f(u) ≠ f(v). Las estaciones de cada ruta sí deben estar pintadas
// (eso se revisa al terminar el nivel, en partida.js).
//
// En el código, la coloración es un objeto { idEstacion: numeroDeOperador }.
// Una estación sin pintar simplemente no aparece en el objeto.
// -----------------------------------------------------------------------------

// Devuelve las estaciones de la lista ids que todavía no tienen operador.
// Si no se da la lista, revisa todas las estaciones del nivel.
export function estacionesSinPintar(nivel, coloracion, ids) {
  if (ids === undefined) {
    ids = nivel.ids;
  }
  const sinPintar = [];
  for (const id of ids) {
    if (coloracion[id] === undefined) {
      sinPintar.push(id);
    }
  }
  return sinPintar;
}

// Devuelve las peleas [u, v] donde las dos estaciones tienen el mismo operador.
// Si la lista sale vacía, la coloración es propia.
export function peleasEnConflicto(nivel, coloracion) {
  const conflictos = [];
  for (const pelea of nivel.listaPeleas) {
    const u = pelea[0];
    const v = pelea[1];
    if (coloracion[u] !== undefined && coloracion[u] === coloracion[v]) {
      conflictos.push(pelea);
    }
  }
  return conflictos;
}

// Dice si la coloración es propia (ninguna pelea con el mismo operador).
export function esColoracionPropia(nivel, coloracion) {
  return peleasEnConflicto(nivel, coloracion).length === 0;
}

// k: cuántos operadores distintos se están usando.
export function operadoresUsados(coloracion) {
  const distintos = new Set();
  for (const id in coloracion) {
    if (coloracion[id] !== undefined) {
      distintos.add(coloracion[id]);
    }
  }
  return distintos.size;
}


// -----------------------------------------------------------------------------
// Definición 5: ruta
// -----------------------------------------------------------------------------

// Revisa que una ruta sea válida para un viaje:
//   - empieza en el origen y termina en el destino,
//   - cada paso usa un tramo que existe en G,
//   - no repite estaciones (es un camino simple).
// Devuelve { ok: true/false, error: texto o null }.
export function revisarRuta(nivel, viaje, ruta) {
  if (!Array.isArray(ruta) || ruta.length === 0) {
    return { ok: false, error: 'Falta trazar la ruta.' };
  }
  if (ruta.length < 2) {
    return { ok: false, error: 'La ruta está incompleta.' };
  }
  for (const id of ruta) {
    if (!nivel.estacion.has(id)) {
      return { ok: false, error: 'La estación ' + id + ' no existe.' };
    }
  }
  if (ruta[0] !== viaje.origen) {
    return { ok: false, error: 'La ruta debe empezar en ' + viaje.origen + '.' };
  }
  if (ruta[ruta.length - 1] !== viaje.destino) {
    return { ok: false, error: 'La ruta debe terminar en ' + viaje.destino + '.' };
  }

  // Si al meter las estaciones en un conjunto hay menos, es porque alguna se repite.
  const sinRepetir = new Set(ruta);
  if (sinRepetir.size !== ruta.length) {
    return { ok: false, error: 'La ruta no puede repetir estaciones.' };
  }

  for (let i = 1; i < ruta.length; i++) {
    const anterior = ruta[i - 1];
    const actual = ruta[i];
    if (!nivel.tramos.get(anterior).has(actual)) {
      return { ok: false, error: 'No existe un tramo entre ' + anterior + ' y ' + actual + '.' };
    }
  }

  return { ok: true, error: null };
}

// Versión corta: solo responde verdadero o falso.
export function esRutaValida(nivel, viaje, ruta) {
  return revisarRuta(nivel, viaje, ruta).ok;
}


// -----------------------------------------------------------------------------
// Definiciones 6 y 7: transbordos y costos
// -----------------------------------------------------------------------------

// T_f(P): cuántas veces la ruta pasa de un operador a otro distinto.
// Si una de las dos estaciones del paso todavía no está pintada, ese paso
// no se cuenta. Así se pueden mostrar costos de rutas a medio pintar.
export function contarTransbordos(ruta, coloracion) {
  let total = 0;
  for (let i = 1; i < ruta.length; i++) {
    const operadorAnterior = coloracion[ruta[i - 1]];
    const operadorActual = coloracion[ruta[i]];
    if (operadorAnterior !== undefined && operadorActual !== undefined && operadorAnterior !== operadorActual) {
      total = total + 1;
    }
  }
  return total;
}

// C_f(P): costo de una ruta, separado por partes.
//   tramos       = suma de w de los tramos usados
//   estaciones   = suma de c de las estaciones visitadas
//   transbordos  = T_f(P)
//   total        = tramos + estaciones + t · transbordos
// También sirve para rutas a medio trazar (por eso la interfaz puede mostrar
// el dinero gastado mientras el jugador juega).
export function costoRuta(nivel, ruta, coloracion) {
  let tramos = 0;
  for (let i = 1; i < ruta.length; i++) {
    tramos = tramos + nivel.tramos.get(ruta[i - 1]).get(ruta[i]);
  }

  let estaciones = 0;
  for (const id of ruta) {
    estaciones = estaciones + nivel.costoEstacion.get(id);
  }

  const transbordos = contarTransbordos(ruta, coloracion);
  const costoTransbordos = nivel.costoTransbordo * transbordos;

  return {
    tramos: tramos,
    estaciones: estaciones,
    transbordos: transbordos,
    costoTransbordos: costoTransbordos,
    total: tramos + estaciones + costoTransbordos,
  };
}

// Total del nivel = L · k + C_f(P1) + C_f(P2) + ... + C_f(Pm)
// rutas tiene una ruta por cada viaje, en el mismo orden de los viajes.
export function costoTotal(nivel, coloracion, rutas) {
  const k = operadoresUsados(coloracion);
  const costoOperadores = nivel.costoOperador * k;

  const porViaje = [];
  let total = costoOperadores;
  for (const ruta of rutas) {
    const costo = costoRuta(nivel, ruta, coloracion);
    porViaje.push(costo);
    total = total + costo.total;
  }

  return {
    operadores: k,
    costoOperadores: costoOperadores,
    porViaje: porViaje,
    total: total,
  };
}
