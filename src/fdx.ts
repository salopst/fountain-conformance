import {
  FountainDocument,
  RichText,
  ScriptElement,
  SpeechPart,
  Style,
  ValidationIssue,
} from './model';
import { styleName } from './richtext';

export interface FdxExportResult {
  xml: string;
  issues: ValidationIssue[];
}

function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeAttribute(value: string): string {
  return escapeXml(value).replace(/"/g, '&quot;');
}

function indent(value: string, spaces: number): string {
  const prefix = ' '.repeat(spaces);
  return value.split('\n').map((line) => `${prefix}${line}`).join('\n');
}

function textRuns(content: RichText, extraStyles: Style[] = []): string {
  return content.spans.map((span) => {
    const styles = [...new Set([...span.styles, ...extraStyles])];
    const style = styleName(styles);
    const styleAttribute = style ? ` Style="${style}"` : '';
    return `<Text${styleAttribute}>${escapeXml(span.text)}</Text>`;
  }).join('\n');
}

export function exportFdx(document: FountainDocument): FdxExportResult {
  const issues: ValidationIssue[] = [];
  let noteId = 1;
  let startsNewPage = false;

  const warn = (code: string, message: string): void => {
    issues.push({ code, message, severity: 'warning' });
  };

  const notesXml = (content: RichText): string[] => content.notes.map((note) => {
    const xml = `<ScriptNote ID="${noteId++}">\n${indent(`<Paragraph>\n${textRuns({ ...noteRichText(note.text), spans: [{ text: note.text, styles: [] }], notes: [] })}\n</Paragraph>`, 2)}\n</ScriptNote>`;
    if (note.offset > 0) warn('note_anchor_approximate', 'An inline note was attached to its paragraph; its exact character offset is not represented in FDX.');
    return xml;
  });

  const noteRichText = (text: string): RichText => ({ text, spans: [{ text, styles: [] }], notes: [] });

  const paragraph = (
    type: string | undefined,
    content: RichText | undefined,
    options: { alignment?: 'Left' | 'Center' | 'Right' | 'Full'; number?: string; extra?: string; forceItalic?: boolean } = {},
  ): string => {
    const attributes: string[] = [];
    if (type) attributes.push(`Type="${type}"`);
    if (options.alignment) attributes.push(`Alignment="${options.alignment}"`);
    if (options.number !== undefined) attributes.push(`Number="${escapeAttribute(options.number)}"`);
    if (startsNewPage) {
      attributes.push('StartsNewPage="Yes"');
      startsNewPage = false;
    }
    const opening = `<Paragraph${attributes.length ? ` ${attributes.join(' ')}` : ''}>`;
    const children: string[] = [];
    if (options.extra) children.push(options.extra);
    if (content) children.push(...notesXml(content));
    if (content) children.push(textRuns(content, options.forceItalic ? ['italic'] : []));
    if (children.length === 0) children.push('<Text/>');
    return `${opening}\n${indent(children.join('\n'), 2)}\n</Paragraph>`;
  };

  const speechParts = (parts: SpeechPart[]): string[] => parts.map((part) => {
    switch (part.type) {
      case 'character': return paragraph('Character', part.content);
      case 'parenthetical': return paragraph('Parenthetical', part.content);
      case 'dialogue': return paragraph('Dialogue', part.content);
      case 'lyrics':
        warn('lyrics_semantics_loss', 'Lyrics inside dual dialogue were exported as italic Dialogue; the lyric marker is not preserved.');
        return paragraph('Dialogue', part.content, { forceItalic: true });
      case 'note': return paragraph('General', part.content);
    }
  });

  const body: string[] = [];
  for (let index = 0; index < document.elements.length; index += 1) {
    const element = document.elements[index];
    const next = document.elements[index + 1];
    switch (element.type) {
      case 'scene_heading': {
        let extra: string | undefined;
        if (next?.type === 'synopsis') {
          extra = `<SceneProperties>\n  <Summary>\n    <Paragraph>\n${indent(textRuns(next.content), 6)}\n    </Paragraph>\n  </Summary>\n</SceneProperties>`;
        }
        body.push(paragraph('Scene Heading', element.content, { number: element.number, extra }));
        break;
      }
      case 'action': body.push(paragraph('Action', element.content)); break;
      case 'character': body.push(paragraph('Character', element.content)); break;
      case 'dialogue': body.push(paragraph('Dialogue', element.content)); break;
      case 'parenthetical': body.push(paragraph('Parenthetical', element.content)); break;
      case 'lyrics': {
        const previous = document.elements[index - 1];
        const inSpeech = previous && ['character', 'dialogue', 'parenthetical', 'lyrics'].includes(previous.type);
        warn('lyrics_semantics_loss', `Lyrics were exported as italic ${inSpeech ? 'Dialogue' : 'Action'}; the lyric marker is not preserved.`);
        body.push(paragraph(inSpeech ? 'Dialogue' : 'Action', element.content, { forceItalic: true }));
        break;
      }
      case 'transition': body.push(paragraph('Transition', element.content)); break;
      case 'centered': body.push(paragraph('Action', element.content, { alignment: 'Center' })); break;
      case 'page_break': startsNewPage = true; break;
      case 'note': body.push(paragraph('General', element.content)); break;
      case 'synopsis': {
        const previous = document.elements[index - 1];
        if (previous?.type !== 'scene_heading') {
          warn('synopsis_mapping_loss', 'A standalone or section-level synopsis was omitted because its FDX association is not portable.');
        }
        break;
      }
      case 'section': warn('section_mapping_loss', `Section "${element.content.text}" was omitted because arbitrary Fountain section nesting has no portable FDX mapping.`); break;
      case 'boneyard': warn('boneyard_omitted', `Boneyard ${element.label ? `"${element.label}" ` : ''}was omitted from visible FDX content (${element.content.text.length} characters).`); break;
      case 'dual_dialogue': {
        startsNewPage = false;
        const inner = [...speechParts(element.left), ...speechParts(element.right)].join('\n');
        body.push(`<Paragraph>\n  <DualDialogue>\n${indent(inner, 4)}\n  </DualDialogue>\n</Paragraph>`);
        break;
      }
      case 'unknown': throw new Error(`Cannot export unknown parser element "${element.sourceType}" to FDX without a loss policy.`);
    }
  }

  const titleParagraphs: string[] = [];
  for (const field of document.titlePage) {
    const key = field.key.toLowerCase().replace(/_/g, ' ');
    const centered = ['title', 'credit', 'author', 'authors', 'source'].includes(key);
    const supported = centered || ['draft date', 'contact', 'copyright', 'notes'].includes(key);
    if (!supported) {
      warn('custom_title_field_omitted', `Custom title field "${field.key}" was omitted from FDX TitlePage; no keyed lossless mapping exists.`);
      continue;
    }
    for (const value of field.values) {
      titleParagraphs.push(paragraph(undefined, value, { alignment: centered ? 'Center' : 'Left' }));
    }
  }

  const content = `<Content>\n${indent(body.join('\n'), 2)}\n</Content>`;
  const titlePage = titleParagraphs.length > 0
    ? `<TitlePage>\n  <Content>\n${indent(titleParagraphs.join('\n'), 4)}\n  </Content>\n</TitlePage>`
    : '';
  const xml = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n<FinalDraft DocumentType="Script" Template="No" Version="1">\n${indent([content, titlePage].filter(Boolean).join('\n'), 2)}\n</FinalDraft>\n`;
  return { xml, issues: [...document.warnings, ...issues] };
}
