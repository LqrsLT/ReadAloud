const symbols = {
  '===': 'strictly equals',
  '!==': 'not strictly equal to',
  '==': 'equals equals',
  '!=': 'not equal to',
  '<=': 'less than or equal to',
  '>=': 'greater than or equal to',
  '=>': 'arrow',
  '->': 'arrow',
  '&&': 'and and',
  '||': 'or or',
  '=': 'equals',
  '+': 'plus',
  '-': 'minus',
  '*': 'asterisk',
  '/': 'slash',
  '<': 'less than',
  '>': 'greater than',
  '&': 'ampersand',
  '|': 'pipe',
  '(': 'open parenthesis',
  ')': 'close parenthesis',
  '[': 'open bracket',
  ']': 'close bracket',
  '{': 'open brace',
  '}': 'close brace',
  '.': 'dot',
  ',': 'comma',
  ':': 'colon',
  ';': 'semicolon',
  _: 'underscore',
  '!': 'exclamation mark',
  '?': 'question mark',
  '%': 'percent',
  '#': 'hash',
  '"': 'double quote',
  "'": 'single quote',
  '`': 'backtick',
  '\\': 'backslash',
  $: 'dollar',
  '@': 'at',
  '^': 'caret',
  '~': 'tilde',
};
const codeSymbol = /===|!==|==|!=|<=|>=|=>|->|&&|\|\||[=+*/<>&|()[\]{}.,:;_!?%#"'`\\$@^~\-]/g;

// Literal readings avoid guessing a program's meaning from isolated selections.
export const narrateCode = (text) =>
  text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) =>
      line
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(codeSymbol, (symbol) => ` ${symbols[symbol]} `)
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter(Boolean)
    .join('. ');

// Fences must close on their own line; unmatched Markdown stays unchanged.
const markdownCode = /^ {0,3}```[^\n`]*\r?\n([\s\S]*?)^ {0,3}```[ \t]*(?=\r?$)|(?<!`)`([^`\r\n]+)`(?!`)/gm;

export const narrateText = (text) =>
  text.replace(markdownCode, (_match, block, inline) =>
    block !== undefined
      ? `Code block. ${narrateCode(block)}. End code block.`
      : `code, ${narrateCode(inline)}`,
  );

export const prepareSpeech = (content) =>
  content.map(({ text: sourceText, ...source }) => {
    const text = source.kind === 'code' ? narrateCode(sourceText) : narrateText(sourceText);
    return { ...source, sourceText, text, rewritten: text !== sourceText };
  });
