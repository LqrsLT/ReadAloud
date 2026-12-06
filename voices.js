// The voices kokoro-js 1.2.1 ships, with the model card's overall grade.
export const DEFAULT_VOICE = 'af_sky';

const GRADES = ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F+', 'F'];

export const VOICES = [
  ['af_heart', 'Heart', 'A'],
  ['af_alloy', 'Alloy', 'C'],
  ['af_aoede', 'Aoede', 'C+'],
  ['af_bella', 'Bella', 'A-'],
  ['af_jessica', 'Jessica', 'D'],
  ['af_kore', 'Kore', 'C+'],
  ['af_nicole', 'Nicole', 'B-'],
  ['af_nova', 'Nova', 'C'],
  ['af_river', 'River', 'D'],
  ['af_sarah', 'Sarah', 'C+'],
  ['af_sky', 'Sky', 'C-'],
  ['am_adam', 'Adam', 'F+'],
  ['am_echo', 'Echo', 'D'],
  ['am_eric', 'Eric', 'D'],
  ['am_fenrir', 'Fenrir', 'C+'],
  ['am_liam', 'Liam', 'D'],
  ['am_michael', 'Michael', 'C+'],
  ['am_onyx', 'Onyx', 'D'],
  ['am_puck', 'Puck', 'C+'],
  ['am_santa', 'Santa', 'D-'],
  ['bf_emma', 'Emma', 'B-'],
  ['bf_isabella', 'Isabella', 'C'],
  ['bm_george', 'George', 'C'],
  ['bm_lewis', 'Lewis', 'D+'],
  ['bf_alice', 'Alice', 'D'],
  ['bf_lily', 'Lily', 'D'],
  ['bm_daniel', 'Daniel', 'D'],
  ['bm_fable', 'Fable', 'C'],
]
  .map(([key, name, grade]) => ({
    key,
    name,
    grade,
    accent: key.startsWith('b') ? 'British' : 'American',
    gender: key[1] === 'f' ? 'female' : 'male',
  }))
  .sort((a, b) => GRADES.indexOf(a.grade) - GRADES.indexOf(b.grade) || a.name.localeCompare(b.name));
