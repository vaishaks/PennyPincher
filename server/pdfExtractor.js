import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

export async function extractText(buffer) {
  try {
    const uint8 = new Uint8Array(buffer);
    const doc = await getDocument({ data: uint8, useSystemFonts: true }).promise;
    const pages = [];

    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();

      // Group text items by y-coordinate to preserve line structure
      const lines = new Map();
      for (const item of content.items) {
        if (!item.str.trim() && !item.str.includes(' ')) continue;
        const y = Math.round(item.transform[5]);
        const x = item.transform[4];
        if (!lines.has(y)) lines.set(y, []);
        lines.get(y).push({ x, str: item.str });
      }

      // Sort lines by y descending (PDF coords: top = higher y)
      const sortedLines = [...lines.entries()]
        .sort((a, b) => b[0] - a[0])
        .map(([, items]) =>
          items.sort((a, b) => a.x - b.x).map((i) => i.str).join(' ')
        );

      pages.push(sortedLines.join('\n'));
    }

    return pages.join('\n');
  } catch {
    return '';
  }
}
