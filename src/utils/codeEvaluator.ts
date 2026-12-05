/**
 * Client-Side Code Validation & Syntax Checks
 * -------------------------------------------
 * Note: Authoritative code evaluation is performed exclusively by the remote
 * Docker sandbox worker pipeline. The browser performs only pre-submission
 * sanity and syntax validation.
 */

import { Language } from '../types';

export function checkBasicSyntaxErrors(code: string, language: Language): string | null {
  if (!code || !code.trim()) {
    return 'ValidationError: Source code cannot be empty.';
  }

  // Check matching bracket pairs
  const stack: string[] = [];
  const pairs: Record<string, string> = { ')': '(', '}': '{', ']': '[' };
  let inString: string | null = null;

  for (let i = 0; i < code.length; i++) {
    const char = code[i];

    // Skip string literals
    if (char === '"' || char === "'" || char === '`') {
      if (inString === char) inString = null;
      else if (!inString) inString = char;
      continue;
    }

    if (inString) continue;

    if (char === '(' || char === '{' || char === '[') {
      stack.push(char);
    } else if (char === ')' || char === '}' || char === ']') {
      if (stack.length === 0 || stack.pop() !== pairs[char]) {
        return `SyntaxError: Unmatched closing bracket '${char}' at character ${i + 1}`;
      }
    }
  }

  if (stack.length > 0) {
    return `SyntaxError: Unclosed bracket '${stack.pop()}'`;
  }

  return null;
}
