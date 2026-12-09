// =============================================================================
// utilidades.js
// Constantes y funciones pequeñas que usan los demás archivos de la página.
// No dibujan nada por sí solas.
// =============================================================================

// Color de cada operador: el operador 1 es azul, el 2 naranja, y así.
export const COLORES_OPERADOR = ['#3b82f6', '#f97316', '#10b981', '#a855f7', '#eab308', '#ec4899'];

// Color de la línea de cada viaje (cuando un nivel tiene varios viajes).
export const COLORES_VIAJE = ['#0ea5e9', '#84cc16', '#f59e0b'];

// Nombre con el que se guarda en el navegador qué niveles se han superado.
export const CLAVE_PROGRESO = 'juego-metro-superados';


// Devuelve el color de un operador, o null si la estación no tiene operador.
export function colorDeOperador(operador) {
  if (!operador) {
    return null;
  }
  const posicion = (operador - 1) % COLORES_OPERADOR.length;
  return COLORES_OPERADOR[posicion];
}

// Devuelve el color del viaje número i (0, 1, 2, ...).
export function colorDeViaje(i) {
  return COLORES_VIAJE[i % COLORES_VIAJE.length];
}

// Cambia los caracteres especiales de HTML (< > & " ') por su código.
// Así un nombre de estación nunca se confunde con código de la página.
export function escaparTexto(texto) {
  if (texto === undefined || texto === null) {
    return '';
  }
  let resultado = String(texto);
  resultado = resultado.split('&').join('&amp;');
  resultado = resultado.split('<').join('&lt;');
  resultado = resultado.split('>').join('&gt;');
  resultado = resultado.split('"').join('&quot;');
  resultado = resultado.split("'").join('&#39;');
  return resultado;
}

// Distancia entre dos puntos {x, y} (teorema de Pitágoras).
export function distanciaEntre(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.sqrt(dx * dx + dy * dy);
}

// Crea un generador de números "al azar" que siempre da la misma secuencia
// para la misma semilla. Se usa para que la ciudad de fondo de cada nivel
// se vea siempre igual. Devuelve una función: cada vez que se llama,
// entrega un número entre 0 y 1.
export function crearAzar(semilla) {
  let estado = semilla >>> 0;   // >>> 0 lo convierte en entero positivo de 32 bits
  if (estado === 0) {
    estado = 1;
  }
  return function () {
    estado = (estado * 1664525 + 1013904223) >>> 0;
    return estado / 4294967296;
  };
}

// Devuelve el nombre visible de una estación (o su código si no tiene nombre).
export function nombreEstacion(nivel, id) {
  const estacion = nivel.estacion.get(id);
  if (estacion !== undefined && estacion.nombre !== undefined) {
    return estacion.nombre;
  }
  return id;
}
