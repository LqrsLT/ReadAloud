export const MAX_UNIT: number;
export function hasWords(text: string): boolean;
export function splitForModel(text: string, max: number): string[];
export function toUnits(text: string, maxUnit?: number): string[];
export function narrateCode(text: string): string;
export function narrateText(text: string): string;

export interface SpeechContent {
  id: string;
  kind: 'prose' | 'code';
  text: string;
  language?: string;
}

export interface PreparedSpeech extends SpeechContent {
  sourceText: string;
  /** Rewritten speech must use source-level rather than word-offset highlighting. */
  rewritten: boolean;
}

export function prepareSpeech(content: readonly SpeechContent[]): PreparedSpeech[];
