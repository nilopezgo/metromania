// =============================================================================
// imagenes.js
// Decide qué imagen mostrar para cada ícono del juego.
//
// Si existe una imagen PNG o JPG (por ejemplo web/recursos/pista.png), se usa
// esa. Si no, se usa el dibujo provisional del mismo nombre que está en
// dibujos.js. Así el juego funciona aunque falte alguna imagen.
// =============================================================================

import { colorDeOperador } from './utilidades.js';

// Se llenan una sola vez al iniciar el juego (con configurarImagenes).
let recursosDisponibles = {};   // nombre -> dirección de la imagen
let dibujosProvisionales = {};  // nombre -> código SVG del dibujo


// Guarda las imágenes y los dibujos que se van a usar.
export function configurarImagenes(recursos, dibujos) {
  recursosDisponibles = recursos;
  dibujosProvisionales = dibujos;
}

// Dice si hay una imagen propia con ese nombre.
export function hayImagen(nombre) {
  return recursosDisponibles[nombre] !== undefined;
}

// Dirección de la imagen propia con ese nombre (o undefined si no hay).
export function direccionImagen(nombre) {
  return recursosDisponibles[nombre];
}

// Devuelve el dibujo provisional (SVG) con ese nombre.
export function dibujoProvisional(nombre) {
  return dibujosProvisionales[nombre];
}

// HTML de un ícono: la imagen si existe, o el dibujo provisional.
// clase: clase de CSS que se le pone (por defecto "img").
export function imagen(nombre, clase) {
  if (clase === undefined) {
    clase = 'img';
  }
  if (hayImagen(nombre)) {
    return '<img class="' + clase + '" src="' + direccionImagen(nombre) + '" alt="" draggable="false">';
  }
  return '<span class="' + clase + '" aria-hidden="true">' + dibujoProvisional(nombre) + '</span>';
}

// HTML de la gorra del operador número op (1 a 6), con su color.
export function gorra(op) {
  const nombre = 'gorra-' + op;
  if (hayImagen(nombre)) {
    return '<img class="img" src="' + direccionImagen(nombre) + '" alt="" draggable="false">';
  }
  // Sin imagen: el dibujo de la gorra toma el color del operador.
  return '<span class="img" style="color:' + colorDeOperador(op) + '" aria-hidden="true">' + dibujoProvisional('gorra') + '</span>';
}

// Los botones redondos cuya imagen ya trae su propio círculo llevan la clase
// "con-imagen" para que el CSS no les dibuje otro círculo encima.
export function claseConImagen(nombre) {
  if (hayImagen(nombre)) {
    return ' con-imagen';
  }
  return '';
}

// Una imagen dentro del SVG del mapa, en la posición (x, y) y del tamaño (ancho, alto).
// La imagen se apoya abajo y al centro del rectángulo (xMidYMax).
export function imagenEnMapa(nombre, x, y, ancho, alto) {
  if (hayImagen(nombre)) {
    return '<image href="' + direccionImagen(nombre) + '" x="' + x + '" y="' + y + '" width="' + ancho + '" height="' + alto + '" preserveAspectRatio="xMidYMax meet"/>';
  }
  // El dibujo provisional es un <svg>: se le agregan la posición y el tamaño.
  const atributos = '<svg x="' + x + '" y="' + y + '" width="' + ancho + '" height="' + alto + '" preserveAspectRatio="xMidYMax meet" ';
  return dibujoProvisional(nombre).replace('<svg ', atributos);
}

// Nombre de la imagen de una estación según su precio.
// Hay dos dibujos por precio (estacion-1a, estacion-1b, ..., estacion-8b):
// mientras más cara, más grande. La letra a o b sale de las letras del código
// de la estación, así la misma estación siempre se ve igual.
export function imagenDeEstacion(costo, id) {
  let precio = costo;
  if (precio < 1) {
    precio = 1;
  }
  if (precio > 8) {
    precio = 8;
  }

  let suma = 0;
  const texto = String(id);
  for (let i = 0; i < texto.length; i++) {
    suma = suma + texto.charCodeAt(i);
  }
  let variante = 'a';
  if (suma % 2 === 1) {
    variante = 'b';
  }

  const nombre = 'estacion-' + precio + variante;
  if (hayImagen(nombre)) {
    return nombre;
  }
  return 'estacion';
}
