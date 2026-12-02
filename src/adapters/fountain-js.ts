import { createRequire } from 'node:module';
import path from 'node:path';
import {
  AST_VERSION,
  FOUNTAIN_VERSION,
  FountainDocument,
  ParserAdapter,
  ScriptElement,
  SpeechPart,
  TitleField,
  ValidationIssue,
} from '../model';
import { parseRichText } from '../richtext';

interface FountainToken {
  type: string;
  text?: string;
  is_title?: boolean;
  scene_number?: string;
  depth?: number;
  dual?: 'left' | 'right';
}

interface BoneyardBlock {
  label?: string;
  text: string;
}

function maskBoneyards(source: string): { masked: string; blocks: BoneyardBlock[] } {
  const blocks: BoneyardBlock[] = [];
  const masked = source.replace(/\/\*([\s\S]*?)\*\//g, (_match, content: string) => {
    const index = blocks.length;
    const text = content.trim();
    const firstLine = text.split('\n').find((line) => line.trim().length > 0)?.trim();
    blocks.push({ text, label: firstLine?.replace(/:$/, '') });
    return `\n\n!__FC_BONEYARD_${index}__\n\n`;
  });
  return { masked, blocks };
}

function maskStandaloneNotes(source: string): { masked: string; blocks: string[] } {
  const blocks: string[] = [];
  const masked = source.replace(/^[ \t]*\[\[([\s\S]*?)\]\][ \t]*$/gm, (match: string, content: string, offset: number) => {
    const hasBlankBoundary = offset === 0 || /\n[ \t]*\n[ \t]*$/.test(source.slice(0, offset));
    if (!hasBlankBoundary) return match;
    const index = blocks.length;
    blocks.push(content);
    return `\n\n!__FC_NOTE_${index}__\n\n`;
  });
  return { masked, blocks };
}

function normalizeTransitionWhitespace(source: string): { masked: string; blocks: string[] } {
  const blocks: string[] = [];
  const masked = source.split('\n').map((line) => {
    if (!/^.*TO:[^\S\n]+$/.test(line)) return line;
    const index = blocks.length;
    blocks.push(line);
    return `!__FC_ACTION_${index}__`;
  }).join('\n');
  return { masked, blocks };
}

function textual(type: string, text: string): ScriptElement {
  const content = parseRichText(text);
  switch (type) {
    case 'action': return { type, content };
    case 'character': return { type, content };
    case 'dialogue': return { type, content };
    case 'parenthetical': return { type, content };
    case 'lyrics': return { type, content };
    case 'transition': return { type, content };
    case 'centered': return { type, content };
    case 'note': return { type, content, standalone: true };
    case 'synopsis': return { type, content };
    case 'section': return { type, content, depth: 1 };
    default: return { type: 'unknown', content, sourceType: type };
  }
}

function mapSpeechToken(token: FountainToken): SpeechPart | undefined {
  const text = token.text ?? '';
  switch (token.type) {
    case 'character': return { type: 'character', content: parseRichText(text) };
    case 'dialogue': return { type: 'dialogue', content: parseRichText(text) };
    case 'parenthetical': return { type: 'parenthetical', content: parseRichText(text) };
    case 'lyrics': return { type: 'lyrics', content: parseRichText(text) };
    case 'note': return { type: 'note', content: parseRichText(text), standalone: true };
    default: return undefined;
  }
}

export function createFountainJsAdapter(modulePath = 'fountain-js', profile = 'fountain-1.1'): ParserAdapter {
  const require = createRequire(path.resolve(process.cwd(), 'package.json'));
  const { Fountain } = require(modulePath);
  let version = 'unknown';
  if (modulePath === 'fountain-js') {
    version = require('fountain-js/package.json').version;
  } else {
    let directory = path.dirname(modulePath);
    for (let depth = 0; depth < 5; depth += 1) {
      try {
        version = require(path.join(directory, 'package.json')).version;
        break;
      } catch {
        directory = path.dirname(directory);
      }
    }
  }

  return {
    name: modulePath === 'fountain-js' ? 'fountain-js' : modulePath,
    version,
    async parse(source: string): Promise<FountainDocument> {
      const warnings: ValidationIssue[] = [];
      const count = (pattern: RegExp): number => (source.match(pattern) ?? []).length;
      if (count(/\/\*/g) !== count(/\*\//g)) {
        warnings.push({ code: 'unclosed_boneyard', severity: 'error', message: 'Boneyard delimiters are unbalanced.' });
      }
      if (count(/\[\[/g) !== count(/\]\]/g)) {
        warnings.push({ code: 'unclosed_note', severity: 'error', message: 'Note delimiters are unbalanced.' });
      }
      if (/^(?:INT|EXT|EST|SCENE|I\/E)\b[^\n]*##\s*$/im.test(source)) {
        warnings.push({ code: 'invalid_scene_number', severity: 'error', message: 'A scene-number marker cannot be empty.' });
      }
      const { masked, blocks } = maskBoneyards(source);
      const { masked: transitionReady, blocks: actionBlocks } = normalizeTransitionWhitespace(masked);
      const { masked: prepared, blocks: noteBlocks } = maskStandaloneNotes(transitionReady);
      const parsed = new Fountain().parse(prepared, true) as { tokens: FountainToken[] };
      const titlePage: TitleField[] = parsed.tokens.filter((token) => token.is_title).map((token) => ({
        key: token.type.replace(/_/g, ' '),
        values: [parseRichText(token.text ?? '')],
      }));
      const elements: ScriptElement[] = [];
      const tokens = parsed.tokens.filter((token) => !token.is_title);

      for (let index = 0; index < tokens.length; index += 1) {
        const token = tokens[index];
        const text = token.text ?? '';

        const marker = text.match(/^__FC_BONEYARD_(\d+)__$/);
        if (token.type === 'action' && marker) {
          const block = blocks[Number(marker[1])];
          elements.push({ type: 'boneyard', content: parseRichText(block.text), label: block.label });
          continue;
        }

        const actionMarker = text.match(/^__FC_ACTION_(\d+)__$/);
        if (token.type === 'action' && actionMarker) {
          elements.push({ type: 'action', content: parseRichText(actionBlocks[Number(actionMarker[1])]) });
          continue;
        }

        const noteMarker = text.match(/^__FC_NOTE_(\d+)__$/);
        if (token.type === 'action' && noteMarker) {
          elements.push({ type: 'note', content: parseRichText(noteBlocks[Number(noteMarker[1])]), standalone: true });
          continue;
        }

        if (token.type === 'dual_dialogue_begin') {
          const left: SpeechPart[] = [];
          const right: SpeechPart[] = [];
          let target = left;
          while (index + 1 < tokens.length) {
            index += 1;
            const inner = tokens[index];
            if (inner.type === 'dual_dialogue_end') break;
            if (inner.type === 'dialogue_begin') {
              target = inner.dual === 'right' ? right : left;
              continue;
            }
            const part = mapSpeechToken(inner);
            if (part) target.push(part);
          }
          for (const [side, parts] of [['left', left], ['right', right]] as const) {
            const characters = parts.filter((part) => part.type === 'character').length;
            const dialogue = parts.some((part) => part.type === 'dialogue' || part.type === 'lyrics');
            if (characters !== 1 || !dialogue) {
              warnings.push({ code: 'invalid_dual_dialogue', severity: 'error', message: `The ${side} side of dual dialogue must have one character cue and dialogue.` });
            }
          }
          elements.push({ type: 'dual_dialogue', left, right });
          continue;
        }

        if (['dialogue_begin', 'dialogue_end', 'dual_dialogue_end'].includes(token.type)) continue;
        if (token.type === 'page_break') {
          elements.push({ type: 'page_break' });
          continue;
        }
        if (token.type === 'scene_heading') {
          const numbered = text.match(/^(.*?)\s*#([^#]+)#\s*$/);
          elements.push({
            type: 'scene_heading',
            content: parseRichText(numbered ? numbered[1].trimEnd() : text),
            number: token.scene_number ?? numbered?.[2],
          });
          continue;
        }
        if (token.type === 'section') {
          elements.push({ type: 'section', content: parseRichText(text), depth: token.depth ?? 1 });
          continue;
        }
        if (token.type === 'unknown') {
          warnings.push({ code: 'unknown_token', severity: 'warning', message: `Unknown parser token: ${text}` });
        }
        if (token.type === 'dialogue' && text.trim() === '~') {
          warnings.push({ code: 'lone_tilde_stanza_separator', severity: 'warning', message: 'A lone tilde is not a Fountain 1.1 stanza separator.' });
        }
        const mapped = textual(token.type, text);
        if (mapped.type === 'unknown') {
          warnings.push({ code: 'unknown_token', severity: 'warning', message: `Unmapped parser token type: ${token.type}` });
        }
        elements.push(mapped);
      }

      if (/\^[^\S\n]*$/m.test(source) && !elements.some((element) => element.type === 'dual_dialogue')) {
        warnings.push({ code: 'invalid_dual_dialogue', severity: 'error', message: 'A dual-dialogue caret did not produce two complete speeches.' });
      }

      return {
        astVersion: AST_VERSION,
        fountainVersion: FOUNTAIN_VERSION,
        profile,
        titlePage,
        elements,
        warnings,
      };
    },
  };
}
