export type Background = {
  id: string;
  name: string;
  /** Colours at the top, just below the middle, and at the bottom of the back glass. */
  colours: [top: string, middle: string, bottom: string];
};

/** Never change an `id`: saved designs refer to it. The first is used when none has been chosen. */
export const backgrounds: Background[] = [
  { id: 'mist', name: 'Misty green', colours: ['#dfeae0', '#a9c5bb', '#5d8178'] },
  { id: 'white', name: 'Frosted white', colours: ['#ffffff', '#f1f4f4', '#d5dcdc'] },
  { id: 'grey', name: 'Soft grey', colours: ['#d3d6d8', '#9da3a7', '#62686d'] },
  { id: 'black', name: 'Black', colours: ['#1b1d1f', '#101213', '#060707'] },
  { id: 'sky', name: 'Sky blue', colours: ['#e4f3fb', '#a4d0ea', '#5b9cc6'] },
  { id: 'ocean', name: 'Deep blue', colours: ['#4b93cc', '#1d568f', '#0a2347'] },
  { id: 'lagoon', name: 'Turquoise', colours: ['#c6f1ea', '#5fc4bb', '#1c7c7e'] },
  { id: 'forest', name: 'Forest green', colours: ['#8fae7c', '#446a45', '#16301f'] },
  { id: 'sunrise', name: 'Sunrise', colours: ['#fbe3c4', '#efb296', '#a56a77'] },
  { id: 'dusk', name: 'Violet dusk', colours: ['#c9bfe6', '#7d74b0', '#342f5e'] },
];

const byId = new Map(backgrounds.map((b) => [b.id, b]));
/** Falls back to the first for designs without one, and for ids this version doesn't know. */
export const getBackground = (id?: string) => byId.get(id ?? '') ?? backgrounds[0];

/** How a background runs down the glass, as shares of its height. */
export const backgroundStops = [0, 0.55, 1] as const;
