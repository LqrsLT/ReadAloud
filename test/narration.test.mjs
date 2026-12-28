import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toUnits } from '../text.js';

test('selected Markdown code uses shared narration before sentence splitting', () => {
  assert.deepEqual(toUnits('Use `x = 1` here.'), ['Use code, x equals 1 here.']);
});

test('fenced code keeps separate source lines when narrating', () => {
  assert.equal(
    toUnits('```js\nx = 1\ny = 2\n```').join(' '),
    'Code block. x equals 1. y equals 2. End code block.',
  );
});
