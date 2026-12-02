import { InlineNote, RichText, Style, StyledSpan } from './model';

const styleOrder: Style[] = ['bold', 'italic', 'underline'];

export function parseRichText(source: string): RichText {
  let plain = '';
  let segment = '';
  let spans: StyledSpan[] = [];
  const notes: InlineNote[] = [];
  const stack: { marker: string; styles: Style[] }[] = [];

  const styles = (): Style[] => styleOrder.filter((style) => stack.some((entry) => entry.styles.includes(style)));
  const flush = (): void => {
    if (!segment) return;
    plain += segment;
    const active = styles();
    const previous = spans[spans.length - 1];
    if (previous && previous.styles.join('+') === active.join('+')) {
      previous.text += segment;
    } else {
      spans.push({ text: segment, styles: active });
    }
    segment = '';
  };

  for (let index = 0; index < source.length;) {
    if (source[index] === '\\' && index + 1 < source.length) {
      segment += source[index + 1];
      index += 2;
      continue;
    }

    if (source.startsWith('[[', index)) {
      const close = source.indexOf(']]', index + 2);
      if (close >= 0) {
        flush();
        notes.push({ text: source.slice(index + 2, close), offset: plain.length });
        index = close + 2;
        continue;
      }
    }

    const top = stack[stack.length - 1];
    let matched = false;
    const opensBoldInsideItalic = top?.marker === '*' && source.startsWith('**', index) && source.indexOf('**', index + 2) >= 0;
    if (top && !opensBoldInsideItalic && source.startsWith(top.marker, index)) {
      flush();
      stack.pop();
      index += top.marker.length;
      matched = true;
      continue;
    }

    if (!matched) {
      const candidates = source.startsWith('***', index)
        ? [{ marker: '***', styles: ['bold', 'italic'] as Style[] }]
        : source.startsWith('**', index)
          ? [{ marker: '**', styles: ['bold'] as Style[] }]
          : source.startsWith('*', index)
            ? [{ marker: '*', styles: ['italic'] as Style[] }]
            : source.startsWith('_', index)
              ? [{ marker: '_', styles: ['underline'] as Style[] }]
              : [];
      if (candidates.length > 0) {
        const candidate = candidates[0];
        if (source.indexOf(candidate.marker, index + candidate.marker.length) >= 0) {
          flush();
          stack.push(candidate);
          index += candidate.marker.length;
          matched = true;
          continue;
        }
      }
    }

    segment += source[index];
    index += 1;
  }

  flush();
  return { text: plain, spans, notes };
}

export function styleName(styles: Style[]): string {
  return styleOrder
    .filter((style) => styles.includes(style))
    .map((style) => style[0].toUpperCase() + style.slice(1))
    .join('+');
}
