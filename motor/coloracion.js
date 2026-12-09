// =============================================================================
// coloracion.js
// Coloraciones propias del grafo de peleas H (o de una parte de él, H[S]).
//
//   recorrerColoraciones  pasa por todas las coloraciones propias, sin repetir
//                         las que solo cambian el nombre de los colores
//   numeroCromatico       χ(H[S]): el menor número de operadores posible
//   coloracionVoraz       Proposición 2: siempre alcanzan Δ + 1 operadores
//   gradoMaximo           Δ: el máximo número de peleas de una estación
//   cliqueMaximo          Proposición 1: un clique de tamaño q obliga a usar
//                         al menos q operadores (χ ≥ q)
//
// Los operadores se numeran 1, 2, 3, ... Casi todas las funciones reciben
// una lista ids con las estaciones S que interesan. Si no se da, se usan
// todas las estaciones del mapa.
// =============================================================================


// Cuenta cuántas peleas tiene la estación id con estaciones del conjunto enS.
function peleasDentro(nivel, id, enS) {
  let cuenta = 0;
  for (const otra of nivel.peleas.get(id)) {
    if (enS.has(otra)) {
      cuenta = cuenta + 1;
    }
  }
  return cuenta;
}


// Recorre todas las coloraciones propias y llama a visitar(coloracion, k) con
// cada una (k = cantidad de operadores usados).
//
// Dos coloraciones que solo se diferencian en el nombre de los colores
// (por ejemplo, cambiar todos los 1 por 2 y todos los 2 por 1) cuentan como
// la misma, y solo se visita una. El truco: cada estación solo puede usar un
// color que ya se usó o el siguiente color nuevo.
//
// opciones:
//   ids           estaciones a colorear (por defecto, todas)
//   kMax          máximo de colores que se pueden usar
//   parcial       si es true, cada estación también puede quedar sin pintar
//   obligatorias  Set de estaciones que sí o sí deben quedar pintadas
//
// Ojo: el objeto coloracion que recibe visitar se reutiliza. Si se quiere
// guardar, hay que copiarlo. Si visitar devuelve true, el recorrido se detiene.
export function recorrerColoraciones(nivel, visitar, opciones) {
  if (opciones === undefined) {
    opciones = {};
  }
  let ids = nivel.ids;
  if (opciones.ids !== undefined) {
    ids = opciones.ids;
  }
  let kMax = ids.length;
  if (opciones.kMax !== undefined) {
    kMax = opciones.kMax;
  }
  let parcial = false;
  if (opciones.parcial === true) {
    parcial = true;
  }
  let obligatorias = new Set();
  if (opciones.obligatorias !== undefined) {
    obligatorias = opciones.obligatorias;
  }

  const coloracion = {};
  let detener = false;

  // Función recursiva: decide el color de la estación número i.
  // usados = cuántos colores distintos se han usado hasta ahora.
  function asignar(i, usados) {
    if (detener) {
      return;
    }

    // Caso base: ya se decidieron todas las estaciones.
    if (i === ids.length) {
      const respuesta = visitar(coloracion, usados);
      if (respuesta === true) {
        detener = true;
      }
      return;
    }

    const id = ids[i];

    // Opción A: dejar esta estación sin pintar (si se permite).
    if (parcial && !obligatorias.has(id)) {
      asignar(i + 1, usados);
      if (detener) {
        return;
      }
    }

    // Opción B: pintarla con un color ya usado o con el siguiente nuevo.
    let limite = usados + 1;
    if (limite > kMax) {
      limite = kMax;
    }
    for (let color = 1; color <= limite; color++) {
      // ¿Algún peleado ya tiene este color?
      let choca = false;
      for (const peleado of nivel.peleas.get(id)) {
        if (coloracion[peleado] === color) {
          choca = true;
          break;
        }
      }
      if (choca) {
        continue;
      }

      coloracion[id] = color;
      let nuevosUsados = usados;
      if (color > usados) {
        nuevosUsados = color;
      }
      asignar(i + 1, nuevosUsados);
      delete coloracion[id];   // se deshace para probar la siguiente opción

      if (detener) {
        return;
      }
    }
  }

  asignar(0, 0);
}


// Versión antigua: solo coloraciones totales (todas las estaciones pintadas).
export function recorrerColoracionesPropias(nivel, visitar, kMax) {
  if (kMax === undefined) {
    kMax = nivel.ids.length;
  }
  recorrerColoraciones(nivel, visitar, { kMax: kMax });
}


// χ(H[S]): el menor k con el que se pueden pintar todas las estaciones de S
// sin que dos peleadas queden iguales. Prueba k = 1, 2, 3, ... hasta que exista una.
export function numeroCromatico(nivel, ids) {
  if (ids === undefined) {
    ids = nivel.ids;
  }
  if (ids.length === 0) {
    return 0;
  }
  for (let k = 1; k <= ids.length; k++) {
    let existe = false;
    recorrerColoraciones(nivel, function () {
      existe = true;
      return true;   // con encontrar una basta: se detiene el recorrido
    }, { ids: ids, kMax: k });
    if (existe) {
      return k;
    }
  }
  return ids.length;
}


// Coloración voraz (es la demostración de la Proposición 2 convertida en algoritmo).
// Se recorren las estaciones de la que más pelea a la que menos, y a cada una
// se le da el menor color que no tenga ninguna de sus peleadas ya pintadas.
export function coloracionVoraz(nivel, ids) {
  if (ids === undefined) {
    ids = nivel.ids;
  }
  const enS = new Set(ids);

  // Copia de la lista ordenada de mayor a menor número de peleas dentro de S.
  const orden = ids.slice();
  orden.sort(function (a, b) {
    return peleasDentro(nivel, b, enS) - peleasDentro(nivel, a, enS);
  });

  const coloracion = {};
  for (const id of orden) {
    // Colores que ya tienen sus peleadas.
    const ocupados = new Set();
    for (const peleado of nivel.peleas.get(id)) {
      ocupados.add(coloracion[peleado]);
    }
    // El menor color libre.
    let color = 1;
    while (ocupados.has(color)) {
      color = color + 1;
    }
    coloracion[id] = color;
  }
  return coloracion;
}


// Δ: el mayor número de peleas que tiene una estación dentro de S.
export function gradoMaximo(nivel, ids) {
  if (ids === undefined) {
    ids = nivel.ids;
  }
  const enS = new Set(ids);
  let maximo = 0;
  for (const id of ids) {
    const grado = peleasDentro(nivel, id, enS);
    if (grado > maximo) {
      maximo = grado;
    }
  }
  return maximo;
}


// Un clique de tamaño máximo en H[S]: un grupo de estaciones que pelean todas
// entre sí. Se buscan todos con el método de Bron–Kerbosch y se guarda el más
// grande. Para niveles pequeños es rápido.
export function cliqueMaximo(nivel, ids) {
  if (ids === undefined) {
    ids = nivel.ids;
  }
  let mejor = [];

  // actual:     el grupo que se está armando (todos pelean entre sí)
  // candidatos: estaciones que todavía se pueden agregar al grupo
  // excluidos:  estaciones ya probadas (evitan repetir el mismo grupo)
  function extender(actual, candidatos, excluidos) {
    if (candidatos.length === 0 && excluidos.length === 0) {
      // El grupo ya no se puede agrandar: es un clique maximal.
      if (actual.length > mejor.length) {
        mejor = actual.slice();
      }
      return;
    }

    const porProbar = candidatos.slice();
    for (const v of porProbar) {
      const peleadosDeV = nivel.peleas.get(v);

      // Siguiente paso: agregar v y quedarse solo con los que pelean con v.
      const nuevoActual = actual.slice();
      nuevoActual.push(v);
      const nuevosCandidatos = [];
      for (const x of candidatos) {
        if (peleadosDeV.has(x)) {
          nuevosCandidatos.push(x);
        }
      }
      const nuevosExcluidos = [];
      for (const x of excluidos) {
        if (peleadosDeV.has(x)) {
          nuevosExcluidos.push(x);
        }
      }
      extender(nuevoActual, nuevosCandidatos, nuevosExcluidos);

      // v ya se probó: sale de candidatos y pasa a excluidos.
      const restantes = [];
      for (const x of candidatos) {
        if (x !== v) {
          restantes.push(x);
        }
      }
      candidatos = restantes;
      excluidos = excluidos.slice();
      excluidos.push(v);
    }
  }

  extender([], ids.slice(), []);
  return mejor;
}
