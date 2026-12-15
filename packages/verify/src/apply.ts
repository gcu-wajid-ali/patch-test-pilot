/**
 * Apply a single-file unified diff to a source string.
 * Supports the simple hunks used by Patch Test Pilot fixtures / Groq output.
 */
export function applyUnifiedDiff(original: string, diffText: string): string {
  const originalLines = original.replace(/\r\n/g, '\n').split('\n');
  // Keep trailing empty line behaviour consistent with split
  if (original.endsWith('\n') && originalLines[originalLines.length - 1] === '') {
    originalLines.pop();
  }

  const diffLines = diffText.replace(/\r\n/g, '\n').split('\n');
  const hunkHeader = /^@@\s+-(\d+)(?:,(\d+))?\s+\+(\d+)(?:,(\d+))?\s+@@/;

  const result: string[] = [];
  let sourceIndex = 0; // 0-based index into originalLines

  let i = 0;
  while (i < diffLines.length) {
    const line = diffLines[i] ?? '';
    if (!line.startsWith('@@')) {
      i += 1;
      continue;
    }

    const match = line.match(hunkHeader);
    if (!match) {
      throw new Error(`Invalid hunk header: ${line}`);
    }

    const oldStart = Number(match[1]) - 1; // 0-based
    // Copy unchanged lines before this hunk
    while (sourceIndex < oldStart) {
      result.push(originalLines[sourceIndex] ?? '');
      sourceIndex += 1;
    }

    i += 1;
    while (i < diffLines.length) {
      const hunkLine = diffLines[i] ?? '';
      if (hunkLine.startsWith('@@')) break;
      if (hunkLine.startsWith('\\')) {
        i += 1;
        continue;
      }

      const tag = hunkLine[0];
      const content = hunkLine.slice(1);

      if (tag === ' ' || tag === undefined) {
        const expected = originalLines[sourceIndex] ?? '';
        if (tag === ' ' && expected !== content) {
          // tolerate whitespace-only drift on context lines by preferring original
          result.push(expected);
        } else {
          result.push(tag === ' ' ? content : expected);
        }
        sourceIndex += 1;
      } else if (tag === '-') {
        sourceIndex += 1;
      } else if (tag === '+') {
        result.push(content);
      } else if (hunkLine === '') {
        // ignore trailing empty
      } else {
        throw new Error(`Unsupported diff line: ${hunkLine}`);
      }
      i += 1;
    }
  }

  while (sourceIndex < originalLines.length) {
    result.push(originalLines[sourceIndex] ?? '');
    sourceIndex += 1;
  }

  return result.join('\n') + (original.endsWith('\n') ? '\n' : '');
}
