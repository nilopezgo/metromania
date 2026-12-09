// =============================================================================
// partida.js
// La clase Partida guarda el estado de un nivel mientras se juega y aplica
// las reglas. No imprime nada: cada método devuelve datos y un mensaje, y la
// consola o la página web deciden cómo mostrarlos.
//
// Reglas del juego:
//   - Solo hay que pintar las estaciones de las rutas (se pueden pintar más).
//     Entre las pintadas, dos peleadas no pueden tener el mismo operador.
//   - Cada operador distinto que se use cuesta L, aunque pinte estaciones
//     que no están en la ruta.
//   - Un nivel puede tener uno o varios viajes; todos comparten la coloración.
//   - Se puede pintar y trazar en cualquier orden. Todo se revisa al final,
//     cuando se llama a terminar().
//   - El nivel se supera si Total ≤ presupuesto. Siempre se muestra el óptimo.
// =============================================================================

import {
  prepararNivel,
  estacionesSinPintar,
  peleasEnConflicto,
  operadoresUsados,
  revisarRuta,
  costoRuta,
  costoTotal,
} from './modelo.js';
import { numeroCromatico, cliqueMaximo } from './coloracion.js';
import { calcularOptimo, rutasOptimasPara, estacionesDeRutas } from './optimo.js';


// Copia una coloración (objeto { id: operador }).
function copiarColoracion(coloracion) {
  return Object.assign({}, coloracion);
}

// Copia una lista de rutas (cada ruta es una lista de ids).
function copiarRutas(rutas) {
  const copia = [];
  for (const ruta of rutas) {
    copia.push(ruta.slice());
  }
  return copia;
}

// Escribe una lista de peleas como texto: "Am–Ke, Ch–Te".
function textoDePeleas(peleas) {
  const partes = [];
  for (const pelea of peleas) {
    partes.push(pelea[0] + '–' + pelea[1]);
  }
  return partes.join(', ');
}


export class Partida {

  // Crea una partida nueva a partir del JSON de un nivel.
  constructor(datosNivel) {
    this.nivel = prepararNivel(datosNivel);   // el nivel ya convertido en grafos
    this.coloracion = {};                     // { id: operador } de las estaciones pintadas
    this.rutas = [];                          // una ruta (lista de ids) por viaje
    for (let i = 0; i < this.nivel.viajes.length; i++) {
      this.rutas.push([]);
    }
    this.historial = [];                      // estados anteriores, para deshacer
    this.optimoGuardado = null;               // el óptimo, cuando ya se calculó
  }


  // ---------------------------------------------------------------------------
  // Ayudas internas
  // ---------------------------------------------------------------------------

  // Guarda una copia del estado actual para poder deshacer después.
  guardarEnHistorial() {
    this.historial.push({
      coloracion: copiarColoracion(this.coloracion),
      rutas: copiarRutas(this.rutas),
    });
  }

  // Dice si una estación existe en el nivel.
  existe(id) {
    return this.nivel.estacion.has(id);
  }

  // Dice si i es el número de un viaje que existe (0, 1, 2, ...).
  esViajeValido(i) {
    return Number.isInteger(i) && i >= 0 && i < this.rutas.length;
  }

  // Devuelve las estaciones de la lista que no existen en el nivel.
  buscarInexistentes(ids) {
    const faltan = [];
    for (const id of ids) {
      if (!this.existe(id)) {
        faltan.push(id);
      }
    }
    return faltan;
  }

  // El óptimo se calcula una sola vez, la primera vez que se pide.
  // (get permite escribir partida.optimo sin paréntesis.)
  get optimo() {
    if (this.optimoGuardado === null) {
      this.optimoGuardado = calcularOptimo(this.nivel);
    }
    return this.optimoGuardado;
  }

  // El presupuesto del nivel. Si el archivo no trae uno, se usa el óptimo.
  get presupuesto() {
    if (this.nivel.presupuesto !== undefined) {
      return this.nivel.presupuesto;
    }
    return this.optimo.total;
  }


  // ---------------------------------------------------------------------------
  // Pintar estaciones
  // ---------------------------------------------------------------------------

  // Le pone el operador dado (1, 2, 3, ...) a una o varias estaciones.
  pintar(ids, operador) {
    if (!Number.isInteger(operador) || operador < 1) {
      return { ok: false, mensaje: 'El operador debe ser un entero mayor o igual que 1.' };
    }
    const faltan = this.buscarInexistentes(ids);
    if (faltan.length > 0) {
      return { ok: false, mensaje: 'No existen: ' + faltan.join(', ') + '.' };
    }

    this.guardarEnHistorial();
    for (const id of ids) {
      this.coloracion[id] = operador;
    }

    // Se avisa si quedaron peleadas con el mismo operador (se puede corregir después).
    const conflictos = peleasEnConflicto(this.nivel, this.coloracion);
    let mensaje = 'Listo.';
    if (conflictos.length > 0) {
      mensaje = 'Ojo: hay peleadas con el mismo operador: ' + textoDePeleas(conflictos) + '.';
    }
    return { ok: true, mensaje: mensaje, conflictos: conflictos };
  }

  // Cambia toda la coloración de una vez (cuenta como un solo paso al deshacer).
  aplicarColoracion(coloracion) {
    const faltan = this.buscarInexistentes(Object.keys(coloracion));
    if (faltan.length > 0) {
      return { ok: false, mensaje: 'No existen: ' + faltan.join(', ') + '.' };
    }
    for (const id in coloracion) {
      const operador = coloracion[id];
      if (!Number.isInteger(operador) || operador < 1) {
        return { ok: false, mensaje: 'Los operadores deben ser enteros mayores o iguales que 1.' };
      }
    }
    this.guardarEnHistorial();
    this.coloracion = copiarColoracion(coloracion);
    return { ok: true, mensaje: 'Coloración aplicada.' };
  }

  // Le quita el operador a una o varias estaciones.
  despintar(ids) {
    const faltan = this.buscarInexistentes(ids);
    if (faltan.length > 0) {
      return { ok: false, mensaje: 'No existen: ' + faltan.join(', ') + '.' };
    }
    this.guardarEnHistorial();
    for (const id of ids) {
      delete this.coloracion[id];
    }
    return { ok: true, mensaje: 'Listo.' };
  }


  // ---------------------------------------------------------------------------
  // Trazar rutas
  // ---------------------------------------------------------------------------

  // Agrega una estación al final de la ruta del viaje i (la ruta se arma paso a paso).
  agregarParada(i, id) {
    if (!this.esViajeValido(i)) {
      return { ok: false, mensaje: 'Ese viaje no existe.' };
    }
    if (!this.existe(id)) {
      return { ok: false, mensaje: 'La estación ' + id + ' no existe.' };
    }

    const ruta = this.rutas[i];
    const origen = this.nivel.viajes[i].origen;
    const destino = this.nivel.viajes[i].destino;
    const ultima = ruta[ruta.length - 1];   // undefined si la ruta está vacía

    if (ruta.length === 0 && id !== origen) {
      return { ok: false, mensaje: 'La ruta debe empezar en ' + origen + '.' };
    }
    if (ultima === destino) {
      return { ok: false, mensaje: 'La ruta ya llegó al destino.' };
    }
    if (ruta.includes(id)) {
      return { ok: false, mensaje: 'La ruta ya pasa por ' + id + '.' };
    }
    if (ruta.length > 0 && !this.nivel.tramos.get(ultima).has(id)) {
      return { ok: false, mensaje: 'No existe un tramo entre ' + ultima + ' y ' + id + '.' };
    }

    this.guardarEnHistorial();
    ruta.push(id);
    if (id === destino) {
      return { ok: true, mensaje: 'Llegaste al destino.' };
    }
    return { ok: true, mensaje: 'Listo.' };
  }

  // Quita la última estación de la ruta del viaje i.
  quitarUltimaParada(i) {
    if (!this.esViajeValido(i)) {
      return { ok: false, mensaje: 'Ese viaje no existe.' };
    }
    if (this.rutas[i].length === 0) {
      return { ok: false, mensaje: 'La ruta está vacía.' };
    }
    this.guardarEnHistorial();
    const quitada = this.rutas[i].pop();
    return { ok: true, mensaje: 'Se quitó ' + quitada + ' de la ruta.' };
  }

  // Cambia la ruta completa del viaje i (antes se revisa con la Def. 5).
  fijarRuta(i, ids) {
    if (!this.esViajeValido(i)) {
      return { ok: false, mensaje: 'Ese viaje no existe.' };
    }
    const revision = revisarRuta(this.nivel, this.nivel.viajes[i], ids);
    if (!revision.ok) {
      return { ok: false, mensaje: revision.error };
    }
    this.guardarEnHistorial();
    this.rutas[i] = ids.slice();
    return { ok: true, mensaje: 'Ruta guardada.' };
  }

  // Deja vacía la ruta del viaje i.
  borrarRuta(i) {
    if (!this.esViajeValido(i)) {
      return { ok: false, mensaje: 'Ese viaje no existe.' };
    }
    this.guardarEnHistorial();
    this.rutas[i] = [];
    return { ok: true, mensaje: 'Ruta borrada.' };
  }


  // ---------------------------------------------------------------------------
  // Acciones generales
  // ---------------------------------------------------------------------------

  // Vuelve al estado anterior a la última jugada.
  deshacer() {
    if (this.historial.length === 0) {
      return { ok: false, mensaje: 'No hay nada que deshacer.' };
    }
    const anterior = this.historial.pop();
    this.coloracion = anterior.coloracion;
    this.rutas = anterior.rutas;
    return { ok: true, mensaje: 'Deshecho.' };
  }

  // Borra colores y rutas (se puede deshacer).
  reiniciar() {
    this.guardarEnHistorial();
    this.coloracion = {};
    this.rutas = [];
    for (let i = 0; i < this.nivel.viajes.length; i++) {
      this.rutas.push([]);
    }
    return { ok: true, mensaje: 'Nivel reiniciado.' };
  }

  // Foto del estado actual, para mostrarla en pantalla.
  // Incluye el dinero gastado hasta ahora, que cambia con cada jugada:
  // operadores usados + tramos y estaciones de las rutas (aunque estén a medio
  // trazar) + transbordos entre estaciones pintadas.
  estado() {
    const conflictos = peleasEnConflicto(this.nivel, this.coloracion);

    const viajes = [];
    let gastadoEnRutas = 0;
    let todoCompleto = true;
    for (let i = 0; i < this.nivel.viajes.length; i++) {
      const viaje = this.nivel.viajes[i];
      const ruta = this.rutas[i];
      const completa = revisarRuta(this.nivel, viaje, ruta).ok;
      const sinPintar = estacionesSinPintar(this.nivel, this.coloracion, ruta);
      const costo = costoRuta(this.nivel, ruta, this.coloracion);

      viajes.push({
        origen: viaje.origen,
        destino: viaje.destino,
        ruta: ruta.slice(),
        completa: completa,
        sinPintar: sinPintar,
        costo: costo,
      });
      gastadoEnRutas = gastadoEnRutas + costo.total;
      if (!completa || sinPintar.length > 0) {
        todoCompleto = false;
      }
    }

    const operadores = operadoresUsados(this.coloracion);
    const costoOperadores = operadores * this.nivel.costoOperador;
    const gastado = costoOperadores + gastadoEnRutas;

    return {
      coloracion: copiarColoracion(this.coloracion),
      conflictos: conflictos,
      operadores: operadores,
      costoOperadores: costoOperadores,
      viajes: viajes,
      gastado: gastado,
      presupuesto: this.presupuesto,
      restante: this.presupuesto - gastado,
      listoParaTerminar: todoCompleto && conflictos.length === 0,
    };
  }

  // Pista: cuántos operadores usa la mejor solución y una estación por la que pasa.
  pista() {
    const optimo = this.optimo;
    const ruta = optimo.rutas[0];
    const intermedias = ruta.slice(1, ruta.length - 1);   // sin origen ni destino

    let clave = null;
    if (intermedias.length > 0) {
      clave = intermedias[Math.floor(intermedias.length / 2)];
    }

    let texto = 'La mejor solución usa ' + optimo.operadores + ' operador';
    if (optimo.operadores !== 1) {
      texto = texto + 'es';
    }
    texto = texto + '.';

    if (clave !== null) {
      let nombre = this.nivel.estacion.get(clave).nombre;
      if (nombre === undefined) {
        nombre = clave;
      }
      let cualRuta = 'Su ruta';
      if (optimo.rutas.length > 1) {
        cualRuta = 'Su ruta del viaje 1';
      }
      texto = texto + ' ' + cualRuta + ' pasa por ' + nombre + '.';
    } else {
      texto = texto + ' Su ruta va directo del origen al destino.';
    }

    return { operadores: optimo.operadores, estacion: clave, texto: texto };
  }


  // ---------------------------------------------------------------------------
  // Terminar el nivel
  // ---------------------------------------------------------------------------

  // Revisa todo, calcula el resultado y las tres estrellas.
  terminar() {
    const varios = this.nivel.viajes.length > 1;

    // 1. Revisar que la jugada sea válida.
    const errores = [];
    const conflictos = peleasEnConflicto(this.nivel, this.coloracion);
    if (conflictos.length > 0) {
      errores.push('Hay peleadas con el mismo operador: ' + textoDePeleas(conflictos) + '.');
    }
    for (let i = 0; i < this.nivel.viajes.length; i++) {
      let etiqueta = '';
      if (varios) {
        etiqueta = 'Viaje ' + (i + 1) + ': ';
      }
      const revision = revisarRuta(this.nivel, this.nivel.viajes[i], this.rutas[i]);
      if (!revision.ok) {
        errores.push(etiqueta + revision.error);
        continue;
      }
      const sinPintar = estacionesSinPintar(this.nivel, this.coloracion, this.rutas[i]);
      if (sinPintar.length > 0) {
        errores.push(etiqueta + 'pinta las estaciones de la ruta: ' + sinPintar.join(', ') + '.');
      }
    }
    if (errores.length > 0) {
      return { valido: false, errores: errores };
    }

    // 2. Calcular lo que hizo el jugador y compararlo.
    const jugador = costoTotal(this.nivel, this.coloracion, this.rutas);
    const optimo = this.optimo;
    const mejoresParaSusColores = rutasOptimasPara(this.nivel, this.coloracion);
    const usadas = estacionesDeRutas(this.rutas);
    const minimo = numeroCromatico(this.nivel, usadas);

    // 3. Las tres estrellas.
    //    Estrella 1: usó el mínimo de operadores para las estaciones de sus rutas.
    //    Estrella 2: con sus colores, cada ruta es la más barata posible.
    //    Estrella 3: su total es igual al óptimo del nivel.
    let rutasMasBaratas = true;
    for (let i = 0; i < jugador.porViaje.length; i++) {
      if (jugador.porViaje[i].total !== mejoresParaSusColores[i].costo) {
        rutasMasBaratas = false;
      }
    }
    const estrellas = {
      minimoOperadores: jugador.operadores === minimo,
      mejorRutaParaSusColores: rutasMasBaratas,
      totalOptimo: jugador.total === optimo.total,
    };
    let numeroEstrellas = 0;
    if (estrellas.minimoOperadores) {
      numeroEstrellas = numeroEstrellas + 1;
    }
    if (estrellas.mejorRutaParaSusColores) {
      numeroEstrellas = numeroEstrellas + 1;
    }
    if (estrellas.totalOptimo) {
      numeroEstrellas = numeroEstrellas + 1;
    }

    // 4. Comentarios para que el jugador entienda qué pudo mejorar.
    const comentarios = [];

    if (!estrellas.minimoOperadores) {
      let texto = 'Para las estaciones de tu ruta ';
      if (minimo === 1) {
        texto = texto + 'bastaba 1 operador';
      } else {
        texto = texto + 'bastaban ' + minimo + ' operadores';
      }
      // Si hay un clique del tamaño del mínimo, explica por qué no se puede usar menos.
      const clique = cliqueMaximo(this.nivel, usadas);
      if (clique.length === minimo && minimo > 1) {
        texto = texto + '; menos no, porque ' + clique.join(', ') + ' están todas peleadas entre sí';
      }
      comentarios.push(texto + '.');

      // Estaciones pintadas que la ruta no usa.
      const sobran = [];
      for (const id in this.coloracion) {
        if (!usadas.includes(id)) {
          sobran.push(id);
        }
      }
      if (sobran.length > 0) {
        comentarios.push('Pintaste estaciones que tu ruta no usa (' + sobran.join(', ') + '); si tienen un operador extra, también lo pagas.');
      }
    }

    for (let i = 0; i < mejoresParaSusColores.length; i++) {
      const mejor = mejoresParaSusColores[i];
      if (mejor.ruta !== null && jugador.porViaje[i].total > mejor.costo) {
        let etiqueta = '';
        if (varios) {
          etiqueta = 'Viaje ' + (i + 1) + ': ';
        }
        comentarios.push(etiqueta + 'con las estaciones que pintaste había una ruta más barata: ' + mejor.ruta.join(' → ') + ' (costo ' + mejor.costo + ').');
      }
    }

    if (!estrellas.totalOptimo && estrellas.minimoOperadores && estrellas.mejorRutaParaSusColores) {
      comentarios.push('Tu jugada es la mejor para esa ruta, pero otra ruta con otros colores sale más barata.');
    }

    return {
      valido: true,
      jugador: jugador,
      presupuesto: this.presupuesto,
      superado: jugador.total <= this.presupuesto,
      estrellas: estrellas,
      numeroEstrellas: numeroEstrellas,
      minimoOperadores: minimo,
      optimo: optimo,
      comentarios: comentarios,
    };
  }
}
