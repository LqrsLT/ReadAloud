import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_UNIT, splitForModel, toUnits } from '../text.js';

test('splits text into sentences', () => {
  assert.deepEqual(toUnits('First one. Second one? Third!'), ['First one.', 'Second one?', 'Third!']);
});

test('keeps headings apart from the next sentence', () => {
  assert.deepEqual(toUnits('Introduction\nThe study began in May.'), [
    'Introduction',
    'The study began in May.',
  ]);
});

test('joins hard-wrapped lines', () => {
  assert.deepEqual(toUnits('The quick brown fox\njumps over the lazy dog.'), [
    'The quick brown fox jumps over the lazy dog.',
  ]);
});

test('drops text with nothing to say and invisible characters', () => {
  assert.deepEqual(toUnits('* * *\n\nexam­ple​ text.'), ['example text.']);
});

test('cuts a long sentence at clauses', () => {
  const clause = 'a clause that goes on for quite a while, ';
  const units = toUnits(`${clause.repeat(12)}and ends.`);
  assert.ok(units.length > 1);
  for (const unit of units) assert.ok(unit.length <= MAX_UNIT, unit);
  assert.equal(units.join(' '), `${clause.repeat(12)}and ends.`);
});

test('splitForModel leaves short text whole and cuts long text between words', () => {
  assert.deepEqual(splitForModel('Short.', 100), ['Short.']);
  const pieces = splitForModel('word '.repeat(60).trim(), 100);
  for (const piece of pieces) assert.ok(piece.length <= 100);
  assert.equal(pieces.join(' '), 'word '.repeat(60).trim());
});
