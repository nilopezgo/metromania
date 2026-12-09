// =============================================================================
// dibujos.js
// Dibujos provisionales (SVG) de cada ícono del juego.
// Si en web/recursos/ hay una imagen con el mismo nombre (por ejemplo
// web/recursos/pista.png), el juego usa la imagen y no este dibujo
// (ver imagenes.js). Así el juego funciona aunque falte alguna imagen.
// Casi todos usan viewBox 0 0 64 64; las estaciones usan 0 0 100 90.
// =============================================================================

// Borde oscuro que comparten casi todos los dibujos.
const borde = 'stroke="#1f2937" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

export const DIBUJOS = {
  deshacer: `<svg viewBox="0 0 64 64"><path d="M26 14 12 27l14 13" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 27h22a15 15 0 0 1 0 30h-8" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/></svg>`,
  reiniciar: `<svg viewBox="0 0 64 64"><path d="M50 22A21 21 0 1 0 53 38" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M53 8v16H37" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  pista: `<svg viewBox="0 0 64 64"><path d="M32 6a19 19 0 0 0-11 34.5c2 1.6 3 3.8 3 6.5h16c0-2.7 1-4.9 3-6.5A19 19 0 0 0 32 6z" fill="#fde047" ${borde}/><path d="M24 47h16v5a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4z" fill="#9ca3af" ${borde}/><path d="M24 14a12 12 0 0 1 8-3" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`,
  solucion: `<svg viewBox="0 0 64 64"><path d="M6 14 22 8l20 6 16-6v42l-16 6-20-6-16 6z" fill="#fef3c7" ${borde}/><path d="M22 8v42M42 14v42" fill="none" stroke="#1f2937" stroke-width="2.5"/><circle cx="46" cy="44" r="13" fill="#22c55e" ${borde}/><path d="m40 44 4.5 4.5L52 40" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  operador: `<svg viewBox="0 0 64 64"><circle cx="32" cy="36" r="16" fill="#fcd9b6" ${borde}/><path d="M14 24c0-8 8-13 18-13s18 5 18 13z" fill="#1d4ed8" ${borde}/><path d="M12 25h40" stroke="#1f2937" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="18" r="3.5" fill="#facc15" stroke="#1f2937" stroke-width="1.5"/><circle cx="26" cy="36" r="2" fill="#1f2937"/><circle cx="38" cy="36" r="2" fill="#1f2937"/><path d="M27 43q5 4 10 0" fill="none" stroke="#1f2937" stroke-width="2.5" stroke-linecap="round"/><path d="M14 60c2-6 9-9 18-9s16 3 18 9" fill="#1d4ed8" ${borde}/></svg>`,
  ruta: `<svg viewBox="0 0 64 64"><path d="M10 56 28 22" stroke="#6b7280" stroke-width="5" stroke-linecap="round"/><path d="M24 58 40 24" stroke="#6b7280" stroke-width="5" stroke-linecap="round"/><path d="M13 49h14M17 41h13M21 33h13" stroke="#92400e" stroke-width="4" stroke-linecap="round"/><path d="M46 4a11 11 0 0 0-11 11c0 8 11 18 11 18s11-10 11-18A11 11 0 0 0 46 4z" fill="#ef4444" ${borde}/><circle cx="46" cy="15" r="4" fill="#fff"/></svg>`,
  gorra: `<svg viewBox="0 0 64 64"><path d="M10 36c0-14 10-24 22-24s22 10 22 24z" fill="currentColor" ${borde}/><path d="M6 37h52a4 4 0 0 1 0 8H22c-6 0-10-3-16-8z" fill="#1f2937" ${borde}/><circle cx="32" cy="25" r="6" fill="#fde047" stroke="#1f2937" stroke-width="2.5"/><path d="M18 26a14 14 0 0 1 8-9" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3.5" stroke-linecap="round"/></svg>`,
  borrador: `<svg viewBox="0 0 64 64"><path d="m8 40 22-26a5 5 0 0 1 7 0l16 14a5 5 0 0 1 0 7L35 56H18z" fill="#f9a8d4" ${borde}/><path d="M8 40l10 16h17l6-7-17-15z" fill="#fff" ${borde}/><path d="M10 58h44" stroke="#1f2937" stroke-width="3" stroke-linecap="round"/></svg>`,
  pin: `<svg viewBox="0 0 64 64"><path d="M32 4a18 18 0 0 0-18 18c0 14 18 36 18 36s18-22 18-36A18 18 0 0 0 32 4z" fill="#22c55e" ${borde}/><circle cx="32" cy="22" r="7" fill="#fff" stroke="#1f2937" stroke-width="2.5"/></svg>`,
  bandera: `<svg viewBox="0 0 64 64"><path d="M14 6v54" stroke="#1f2937" stroke-width="5" stroke-linecap="round"/><path d="M16 8h38l-6 12 6 12H16z" fill="#fff" ${borde}/><path d="M16 8h9.5v8H16zM35 8h9.5v8H35zM25.5 16H35v8h-9.5zM44.5 16H51l-3 4 1 4h-4.5zM16 24h9.5v8H16zM35 24h9.5v8H35z" fill="#1f2937"/></svg>`,
  ticket: `<svg viewBox="0 0 64 64"><path d="M6 20a4 4 0 0 1 4-4h44a4 4 0 0 1 4 4v6a6 6 0 0 0 0 12v6a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4v-6a6 6 0 0 0 0-12z" fill="#fbbf24" ${borde}/><path d="M42 18v28" stroke="#1f2937" stroke-width="2.5" stroke-dasharray="3 4"/><text x="24" y="39" font-family="Lilita One, sans-serif" font-size="20" text-anchor="middle" fill="#7c2d12">$</text></svg>`,
  candado: `<svg viewBox="0 0 64 64"><path d="M20 28v-8a12 12 0 0 1 24 0v8" fill="none" stroke="#6b7280" stroke-width="7"/><rect x="12" y="28" width="40" height="30" rx="6" fill="#9ca3af" ${borde}/><circle cx="32" cy="41" r="4" fill="#1f2937"/></svg>`,
  estrella: `<svg viewBox="0 0 64 64"><path d="m32 5 8.2 17 18.8 2.4-13.8 13 3.5 18.6L32 47l-16.7 9 3.5-18.6L5 24.4 23.8 22z" fill="#fbbf24" ${borde}/><path d="M24 24l5-10" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-opacity=".7"/></svg>`,
  'estrella-vacia': `<svg viewBox="0 0 64 64"><path d="m32 5 8.2 17 18.8 2.4-13.8 13 3.5 18.6L32 47l-16.7 9 3.5-18.6L5 24.4 23.8 22z" fill="#e5e7eb" ${borde}/></svg>`,
  tren: `<svg viewBox="0 0 64 64"><rect x="14" y="6" width="36" height="44" rx="10" fill="#facc15" ${borde}/><rect x="19" y="13" width="26" height="14" rx="3" fill="#bae6fd" stroke="#1f2937" stroke-width="2.5"/><circle cx="23" cy="38" r="3.5" fill="#fff" stroke="#1f2937" stroke-width="2"/><circle cx="41" cy="38" r="3.5" fill="#fff" stroke="#1f2937" stroke-width="2"/><path d="m20 50-6 9M44 50l6 9M14 59h36" stroke="#1f2937" stroke-width="3.5" stroke-linecap="round"/></svg>`,
  'borrar-ruta': `<svg viewBox="0 0 64 64"><path d="M10 56 26 14M30 58 44 16" stroke="#6b7280" stroke-width="5" stroke-linecap="round"/><path d="M13 47h18M17 36h18M21 25h18" stroke="#92400e" stroke-width="4" stroke-linecap="round"/><circle cx="46" cy="44" r="13" fill="#ef4444" ${borde}/><path d="m41 39 10 10M51 39 41 49" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`,
  pelea: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="20" fill="#fff" stroke="#e11d48" stroke-width="6"/><path d="M20 32h24" stroke="#e11d48" stroke-width="7" stroke-linecap="round"/></svg>`,
  // Piezas de las ventanas de inicio y de resultado.
  cinta: `<svg viewBox="0 0 280 72"><path d="M4 22h40v44H4l12-22z" fill="#1e3a6b" ${borde}/><path d="M276 22h-40v44h40l-12-22z" fill="#1e3a6b" ${borde}/><rect x="30" y="8" width="220" height="50" rx="8" fill="#1e3a6b" stroke="#f2c14e" stroke-width="5"/></svg>`,
  corona: `<svg viewBox="0 0 64 64"><path d="M8 22l12 12 12-20 12 20 12-12-4 28H12z" fill="#fbbf24" ${borde}/><circle cx="32" cy="40" r="5" fill="#e11d48"/></svg>`,
  check: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="#22c55e" ${borde}/><path d="m20 33 8 8 16-17" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  equis: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="#ef4444" ${borde}/><path d="M22 22l20 20M42 22 22 42" stroke="#fff" stroke-width="7" stroke-linecap="round"/></svg>`,
  cerrar: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" fill="#fff6dc" stroke="#d4a537" stroke-width="6"/><path d="M23 23l18 18M41 23 23 41" stroke="#1e3a6b" stroke-width="6" stroke-linecap="round"/></svg>`,
  'estacion-letrero': `<svg viewBox="0 0 100 90"><path d="M8 62 50 82l42-20-42-20z" fill="#9ca3af" ${borde}/><path d="M24 30h52v8H24z" fill="#2563eb" ${borde}/><rect x="36" y="18" width="28" height="10" fill="#fff" ${borde}/><path d="M30 38v26M70 38v26" ${borde}/></svg>`,
  transbordo: `<svg viewBox="0 0 64 64"><path d="M10 40c6-16 22-22 38-18l-4-8 12 12-14 8 3-7c-12-3-24 2-29 13z" fill="#3b82f6" ${borde}/><path d="M54 26c-6 16-22 22-38 18l4 8-12-12 14-8-3 7c12 3 24-2 29-13z" fill="#f97316" ${borde}/></svg>`,
  rayo: `<svg viewBox="0 0 200 40"><path d="M2 20h40l10-12 12 22 14-18 14 16 12-10h94" fill="none" stroke="#ec4899" stroke-width="5" stroke-linejoin="round"/></svg>`,
  destello: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#fde68a" opacity=".5"/></svg>`,
  brillito: `<svg viewBox="0 0 64 64"><path d="M32 4c3 18 10 25 28 28-18 3-25 10-28 28-3-18-10-25-28-28 18-3 25-10 28-28z" fill="#fde68a"/></svg>`,
  rieles: `<svg viewBox="0 0 64 64"><path d="M10 56 28 8M32 58 50 10" stroke="#6b7280" stroke-width="5" stroke-linecap="round"/><path d="M14 46h22M18 34h22M22 22h22" stroke="#92400e" stroke-width="5"/></svg>`,
  // La estación se dibuja sobre una plataforma del color del operador (esa la pone la interfaz).
  estacion: `<svg viewBox="0 0 100 90"><path d="M14 58 50 76l36-18-36-17z" fill="#d1d5db" ${borde}/><path d="M22 56V36l28 13v20z" fill="#7dd3fc" ${borde}/><path d="M50 69V49l28-13v20z" fill="#38bdf8" ${borde}/><path d="M30 42v20M38 46v20M58 46v20M66 42v20" stroke="#0c4a6e" stroke-width="2" stroke-opacity=".5"/><path d="M16 36c4-16 18-24 34-24s30 8 34 24L50 52z" fill="#f3f4f6" ${borde}/><path d="M16 36 50 52 84 36" fill="none" stroke="#1f2937" stroke-width="3" stroke-linejoin="round"/><path d="M28 24c6-6 14-8 22-8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`,
};

// Lista de nombres de imagen que la interfaz puede usar.
export const NOMBRES_IMAGENES = Object.keys(DIBUJOS);
