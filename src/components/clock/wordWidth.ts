/** The usual width of a letter, for its size. */
const LETTER = 0.56;

/** How wide a line of text is. Only a guess on phones, where the widgets are drawn by Android itself. */
export const wordWidth = (text: string, size: number, _font: string): number => text.length * size * LETTER;
