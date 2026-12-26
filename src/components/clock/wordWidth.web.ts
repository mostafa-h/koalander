let brush: CanvasRenderingContext2D | null = null;

/** How wide a line of text is. */
export function wordWidth(text: string, size: number, font: string): number {
  brush ??= document.createElement('canvas').getContext('2d');
  if (!brush) return 0;
  // Large, because browsers round small letters.
  brush.font = `100px "${font}"`;
  return (brush.measureText(text).width * size) / 100;
}
