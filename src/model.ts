export const FOUNTAIN_VERSION = '1.1';
export const AST_VERSION = '1.0';

export type Style = 'bold' | 'italic' | 'underline';

export interface InlineNote {
  text: string;
  offset: number;
}

export interface StyledSpan {
  text: string;
  styles: Style[];
}

export interface RichText {
  text: string;
  spans: StyledSpan[];
  notes: InlineNote[];
}

export interface TitleField {
  key: string;
  values: RichText[];
}

interface ElementBase {
  line?: number;
}

export interface ActionElement extends ElementBase {
  type: 'action';
  content: RichText;
  forced?: boolean;
}

export interface SceneHeadingElement extends ElementBase {
  type: 'scene_heading';
  content: RichText;
  number?: string;
  forced?: boolean;
}

export interface CharacterElement extends ElementBase {
  type: 'character';
  content: RichText;
  forced?: boolean;
}

export interface DialogueElement extends ElementBase {
  type: 'dialogue';
  content: RichText;
}

export interface ParentheticalElement extends ElementBase {
  type: 'parenthetical';
  content: RichText;
}

export interface LyricsElement extends ElementBase {
  type: 'lyrics';
  content: RichText;
}

export interface TransitionElement extends ElementBase {
  type: 'transition';
  content: RichText;
  forced?: boolean;
}

export interface CenteredElement extends ElementBase {
  type: 'centered';
  content: RichText;
}

export interface PageBreakElement extends ElementBase {
  type: 'page_break';
}

export interface NoteElement extends ElementBase {
  type: 'note';
  content: RichText;
  standalone: boolean;
}

export interface SectionElement extends ElementBase {
  type: 'section';
  content: RichText;
  depth: number;
}

export interface SynopsisElement extends ElementBase {
  type: 'synopsis';
  content: RichText;
}

export interface BoneyardElement extends ElementBase {
  type: 'boneyard';
  content: RichText;
  label?: string;
}

export interface UnknownElement extends ElementBase {
  type: 'unknown';
  content: RichText;
  sourceType: string;
}

export type SpeechPart =
  | CharacterElement
  | DialogueElement
  | ParentheticalElement
  | LyricsElement
  | NoteElement;

export interface DualDialogueElement extends ElementBase {
  type: 'dual_dialogue';
  left: SpeechPart[];
  right: SpeechPart[];
}

export type ScriptElement =
  | ActionElement
  | SceneHeadingElement
  | CharacterElement
  | DialogueElement
  | ParentheticalElement
  | LyricsElement
  | TransitionElement
  | CenteredElement
  | PageBreakElement
  | NoteElement
  | SectionElement
  | SynopsisElement
  | BoneyardElement
  | UnknownElement
  | DualDialogueElement;

export interface ValidationIssue {
  code: string;
  message: string;
  severity: 'warning' | 'error';
  line?: number;
}

export interface FountainDocument {
  astVersion: typeof AST_VERSION;
  fountainVersion: typeof FOUNTAIN_VERSION;
  profile: string;
  titlePage: TitleField[];
  elements: ScriptElement[];
  warnings: ValidationIssue[];
}

export interface ExpectedElement {
  type: string;
  text?: string;
  number?: string;
  depth?: number;
  label?: string;
  sourceType?: string;
  left?: ExpectedElement[];
  right?: ExpectedElement[];
}

export interface ExpectedIssue {
  code: string;
  severity?: 'warning' | 'error';
}

export interface Fixture {
  id: string;
  title: string;
  profile: string;
  fountainVersion: typeof FOUNTAIN_VERSION;
  tags: string[];
  source?: string;
  sourceFile?: string;
  expect: {
    titlePage?: { key: string; values: string[] }[];
    elements?: ExpectedElement[];
    issues?: ExpectedIssue[];
  };
}

export interface FixtureManifest {
  profile: string;
  fixtures: Fixture[];
}

export interface ParserAdapter {
  name: string;
  version: string;
  parse(source: string, sourceName?: string): Promise<FountainDocument>;
}

export function richText(text: string, styles: Style[] = []): RichText {
  return {
    text,
    spans: text.length > 0 ? [{ text, styles: [...styles] }] : [],
    notes: [],
  };
}

export function projectElement(element: ScriptElement): ExpectedElement {
  const projected: ExpectedElement = { type: element.type };
  if ('content' in element) projected.text = element.content.text;
  if (element.type === 'scene_heading' && element.number !== undefined) projected.number = element.number;
  if (element.type === 'section') projected.depth = element.depth;
  if (element.type === 'boneyard' && element.label !== undefined) projected.label = element.label;
  if (element.type === 'unknown') projected.sourceType = element.sourceType;
  if (element.type === 'dual_dialogue') {
    projected.left = element.left.map(projectElement);
    projected.right = element.right.map(projectElement);
  }
  return projected;
}

export function documentTitle(document: FountainDocument): string {
  const title = document.titlePage.find((field) => field.key.toLowerCase() === 'title');
  return title?.values.map((value) => value.text).join(' ') ?? '';
}
