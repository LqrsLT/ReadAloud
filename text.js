// The extension supplies selected text; Voice owns its spoken form and splitting.
import { narrateText, toUnits as prepareUnits } from './shared/voice/index.js';

export { hasWords, MAX_UNIT, splitForModel } from './shared/voice/index.js';

// Past about this many characters at once, the GPU reads gibberish.
export const GPU_MAX_CHARS = 100;

export const toUnits = (text) => prepareUnits(narrateText(text));
