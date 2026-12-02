import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRichText, styleName } from '../src/richtext';

test('plain and combined emphasis becomes styled spans', () => {
  const rich = parseRichText('*italic* **bold** _underline_ ***both***');
  assert.equal(rich.text, 'italic bold underline both');
  assert.deepEqual(rich.spans, [
    { text: 'italic', styles: ['italic'] },
    { text: ' ', styles: [] },
    { text: 'bold', styles: ['bold'] },
    { text: ' ', styles: [] },
    { text: 'underline', styles: ['underline'] },
    { text: ' ', styles: [] },
    { text: 'both', styles: ['bold', 'italic'] },
  ]);
});

test('nested emphasis closes in the correct order', () => {
  const rich = parseRichText('*italic **both***');
  assert.equal(rich.text, 'italic both');
  assert.deepEqual(rich.spans, [
    { text: 'italic ', styles: ['italic'] },
    { text: 'both', styles: ['bold', 'italic'] },
  ]);
});

test('escapes and unmatched delimiters remain literal', () => {
  const rich = parseRichText('\\*literal\\* and *unmatched');
  assert.equal(rich.text, '*literal* and *unmatched');
  assert.deepEqual(rich.spans, [{ text: '*literal* and *unmatched', styles: [] }]);
});

test('inline notes retain their plain-text offset', () => {
  const rich = parseRichText('Hello[[editor note]] world.');
  assert.equal(rich.text, 'Hello world.');
  assert.deepEqual(rich.notes, [{ text: 'editor note', offset: 5 }]);
});

test('UTF-8 text and style names are preserved', () => {
  assert.equal(parseRichText('José, por favor.').text, 'José, por favor.');
  assert.equal(styleName(['italic', 'bold', 'underline']), 'Bold+Italic+Underline');
});
