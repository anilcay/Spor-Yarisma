// Skorbord rakamları: 5x7 ışık noktasıyla çizilen SVG.
const GLYPHS: Record<string, string[]> = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  '.': ['0', '0', '0', '0', '0', '0', '1'],
};

export function drawLed(el: HTMLElement, text: string): void {
  if (el.dataset.value === text) return;
  el.dataset.value = text;
  let x = 0;
  let on = '';
  let off = '';
  for (const ch of text) {
    const glyph = GLYPHS[ch];
    if (!glyph) continue;
    glyph.forEach((row, y) => {
      [...row].forEach((dot, dx) => {
        const circle = `M${x + dx + 0.1} ${y + 0.5}a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0`;
        if (dot === '1') on += circle;
        else off += circle;
      });
    });
    x += glyph[0]!.length + 1;
  }
  el.innerHTML =
    `<svg viewBox="0 0 ${x - 1} 7" aria-hidden="true"><path class="led-off" d="${off}"/><path class="led-on" d="${on}"/></svg>` +
    `<span class="sr">${text}</span>`;
}
