// Turns selected text into the units that are read, saved and played one by one.

const SPEAKABLE = /[\p{L}\p{N}]/u;
export const hasWords = (text) => SPEAKABLE.test(text);

// Past about this many characters at once, the GPU reads gibberish.
export const GPU_MAX_CHARS = 100;
// A longer sentence is cut at clauses, so the first audio never waits on a run-on sentence.
export const MAX_UNIT = 250;

// Cut where the voice pauses anyway: after , ; : dashes or ")", and before "(".
const CLAUSE_BREAK = /(?<=[,;:—–)])\s+|\s+(?=\()/u;

// Joins units with spaces into runs no longer than `max` (a longer unit alone).
const packUnits = (units, max) => {
  const runs = [];
  for (const unit of units) {
    const last = runs.at(-1);
    if (last !== undefined && last.length + 1 + unit.length <= max) {
      runs[runs.length - 1] = `${last} ${unit}`;
    } else {
      runs.push(unit);
    }
  }
  return runs;
};

// Whole when short enough, else cut at clauses, and a clause still too long between words.
export const splitForModel = (text, max) => {
  if (text.length <= max) return [text];
  const units = text
    .split(CLAUSE_BREAK)
    .flatMap((clause) => (clause.length <= max ? [clause] : packUnits(clause.split(/\s+/), max)));
  return packUnits(units, max);
};

const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });

export const toUnits = (text) => {
  const clean = text
    .normalize('NFKC')
    // Soft hyphens and zero-width characters sit inside words.
    .replace(/[­​-‍⁠﻿]/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/[\p{Cc}\p{Cf}]/gu, (c) => (c === '\n' ? c : ' '))
    // A line that goes on in lowercase is a hard wrap (PDF, mail), not a new line.
    .replace(/\n(?=[ ]*\p{Ll})/gu, ' ');
  const units = [];
  for (const line of clean.split(/\n+/)) {
    for (const { segment } of segmenter.segment(line.trim())) {
      const sentence = segment.trim();
      if (hasWords(sentence)) units.push(...splitForModel(sentence, MAX_UNIT));
    }
  }
  return units;
};
