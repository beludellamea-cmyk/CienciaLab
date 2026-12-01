// Lista de actividades. Cada una se crea al entrar (make) y se libera al salir.
import {createEnergia} from './electro/energia.js';
import {createCircuitos} from './electro/circuitos.js';
import {createTermico} from './electro/termico.js';
import {createSonido} from './electro/sonido.js';
import {createMovimiento} from './electro/movimiento.js';
import {createHidro} from './electro/hidro.js';
import {createSolar} from './electro/solar.js';
import {createMision} from './electro/mision.js';
import {createExplorador} from './micro/explorador.js';
import {createDentro} from './micro/dentro.js';
import {createMicroscopio} from './micro/microscopio.js';
import {createUnipluri} from './micro/unipluri.js';
import {createConstrui} from './micro/construi.js';
import {createRescate} from './micro/rescate.js';
import {createViaje} from './micro/viaje.js';

export const WORLD_INFO = {
  electro: {name: 'ELECTROLAB'},
  micro: {name: 'MICROVERSO'},
};

export const ACTIVITIES = [
  {id: 'e-energia', world: 'electro', mode: 'aprender', title: '¿QUÉ ES LA ENERGÍA?', sub: 'LOS 6 TIPOS DE ENERGÍA EN 3D', make: () => createEnergia()},
  {id: 'e-circuitos', world: 'electro', mode: 'experimentar', title: 'CONSTRUIR CIRCUITOS', sub: 'PILA, CABLES, INTERRUPTOR Y LÁMPARAS', make: () => createCircuitos()},
  {id: 'e-termico', world: 'electro', mode: 'experimentar', title: 'LABORATORIO TÉRMICO', sub: 'CALOR, TEMPERATURA Y CAMBIOS DE ESTADO', make: () => createTermico()},
  {id: 'e-sonido', world: 'electro', mode: 'experimentar', title: 'LABORATORIO DEL SONIDO', sub: 'GUITARRA, TAMBOR Y PARLANTE', make: () => createSonido()},
  {id: 'e-movimiento', world: 'electro', mode: 'experimentar', title: 'MOVIMIENTO Y ENERGÍA', sub: 'RAMPA: POTENCIAL ↔ CINÉTICA', make: () => createMovimiento()},
  {id: 'e-hidro', world: 'electro', mode: 'experimentar', title: 'CENTRAL HIDROELÉCTRICA', sub: 'AGUA, TURBINA Y GENERADOR (EXPLOSIONADO Y CORTE)', make: () => createHidro()},
  {id: 'e-solar', world: 'electro', mode: 'experimentar', title: 'ENERGÍA SOLAR', sub: 'SOL, ORIENTACIÓN Y PANELES', make: () => createSolar()},
  {id: 'e-mision', world: 'electro', mode: 'desafios', title: 'UNA CIUDAD SIN ENERGÍA', sub: 'MISIÓN FINAL: 4 SITUACIONES', make: () => createMision()},
  {id: 'm-explorador', world: 'micro', mode: 'aprender', title: 'EXPLORADOR CELULAR 3D', sub: 'CÉLULA ANIMAL Y VEGETAL: GIRAR, CORTAR, ABRIR', make: () => createExplorador()},
  {id: 'm-dentro', world: 'micro', mode: 'experimentar', title: 'DENTRO DE LA CÉLULA', sub: 'RECORRIDO POR LOS ORGÁNULOS EN ACCIÓN', make: () => createDentro()},
  {id: 'm-microscopio', world: 'micro', mode: 'experimentar', title: 'MICROSCOPIO VIRTUAL', sub: 'CEBOLLA, MUCOSA, BACTERIAS, AMEBA Y LEVADURA', make: () => createMicroscopio()},
  {id: 'm-unipluri', world: 'micro', mode: 'experimentar', title: 'UNICELULARES Y PLURICELULARES', sub: 'MODELOS 3D Y CLASIFICACIÓN', make: () => createUnipluri()},
  {id: 'm-viaje', world: 'micro', mode: 'aprender', title: 'VIAJE MICROSCÓPICO', sub: 'DEL SER VIVO A LA CÉLULA', make: () => createViaje()},
  {id: 'm-construi', world: 'micro', mode: 'experimentar', title: 'CONSTRUÍ TU CÉLULA', sub: 'ENCASTRÁ LOS ORGÁNULOS EN SU LUGAR', make: () => createConstrui()},
  {id: 'm-rescate', world: 'micro', mode: 'desafios', title: 'RESCATÁ LA CÉLULA', sub: 'MISIÓN FINAL: 5 PROBLEMAS', make: () => createRescate()},
];
