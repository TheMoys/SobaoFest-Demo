export type RoundMode = 'replica' | 'creative';

export type GameStatus = 'lobby' | 'open' | 'closed' | 'results' | 'final';

export interface RoundDefinition {
  id: string;
  index: number;
  mode: RoundMode;
  title: string;
  promptBrief: string;
  targetImageUrl: string | null;
  durationSec: number;
  judgeCriteria: string;
}

export const ROUNDS: RoundDefinition[] = [
  {
    id: 'round-1',
    index: 0,
    mode: 'replica',
    title: 'Ronda 1 · Réplica Cántabra',
    promptBrief:
      'Observa la imagen objetivo en pantalla y describe la escena con el máximo detalle posible para que la IA la replique.',
    targetImageUrl: '/targets/round-1.jpg',
    durationSec: 120,
    judgeCriteria:
      'Evalúa fidelidad visual, composición, colores, estilo artístico y elementos clave respecto a la imagen objetivo.',
  },
  {
    id: 'round-2',
    index: 1,
    mode: 'creative',
    title: 'Ronda 2 · El Sobao Espacial',
    promptBrief:
      'Reto libre: diseña la portada épica de un festival de música electrónica donde la estrella principal es un sobao pasiego gigante en el espacio.',
    targetImageUrl: null,
    durationSec: 120,
    judgeCriteria:
      'Evalúa originalidad, humor, impacto visual festivalero y coherencia con la temática del sobao pasiego en el espacio.',
  },
  {
    id: 'round-3',
    index: 2,
    mode: 'replica',
    title: 'Ronda 3 · Réplica Cyberpunk',
    promptBrief:
      'Fíjate bien en la iluminación, los objetos y el encuadre de la imagen objetivo. ¿Puedes clonarla solo con palabras?',
    targetImageUrl: '/targets/round-3.jpg',
    durationSec: 120,
    judgeCriteria:
      'Evalúa parecido exacto con la imagen objetivo en ambiente, iluminación neón, sujeto principal y perspectiva.',
  },
  {
    id: 'round-4',
    index: 3,
    mode: 'creative',
    title: 'Ronda 4 · Mascota Oficial de SobaoFest',
    promptBrief:
      'Reto libre: inventa la mascota definitiva de SobaoFest mezclando gastronomía cántabra, tecnología futurista y espíritu de verbena.',
    targetImageUrl: null,
    durationSec: 120,
    judgeCriteria:
      'Evalúa carisma del personaje, creatividad en la mezcla de tradición cántabra + tech y calidad estética.',
  },
  {
    id: 'round-5',
    index: 4,
    mode: 'replica',
    title: 'Ronda 5 · Réplica Imposible',
    promptBrief:
      'Última ronda de réplica: afina el estilo artístico, la textura y los pequeños detalles del fondo para clavarla.',
    targetImageUrl: '/targets/round-5.jpg',
    durationSec: 120,
    judgeCriteria:
      'Evalúa precisión en estilo pictórico/fotográfico, detalles del entorno y fidelidad general a la referencia.',
  },
  {
    id: 'round-6',
    index: 5,
    mode: 'creative',
    title: 'Ronda 6 · Gran Final: Afterparty en Cantabria 3000',
    promptBrief:
      'Reto libre final: imagina cómo será el cierre de SobaoFest en el año 3000 entre vacas tudancas cibernéticas y láseres.',
    targetImageUrl: null,
    durationSec: 120,
    judgeCriteria:
      'Evalúa espectacularidad épica de cierre, guiños cántabros futuristas, composición y humor.',
  },
];
