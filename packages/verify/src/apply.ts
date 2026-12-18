/**
 * Apply a single-file unified diff to a source string.
 * Supports the simple hunks used by Patch Test Pilot fixtures / Groq output,
 * including bare `@@` headers (no line numbers) that models often emit.
 */
export function applyUnifiedDiff(original: string, diffText: string): string {
  const originalLines = original.replace(/\r\n/g, '\n').split('\n');
  // Keep trailing empty line behaviour consistent with split
  if (original.endsWith('\n') && originalLines[originalLines.length - 1] === '') {
    originalLines.pop();
  }

  const diffLines = diffText.replace(/\r\n/g, '\n').split('\n');
  // Full: @@ -1,3 +1,3 @@  |  Bare (Groq): @@
  const hunkHeader = /^@@(?:\s+-(\d+)(?:,(\d+))?\s+\+(\d+)(?:,(\d+))?\s+@@)?\s*$/;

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

    const hasLineNumbers = match[1] !== undefined;
    const oldStart = hasLineNumbers ? Number(match[1]) - 1 : -1;

    // Collect hunk body first so bare `@@` can locate context in the file.
    i += 1;
    const body: string[] = [];
    while (i < diffLines.length) {
      const hunkLine = diffLines[i] ?? '';
      if (hunkLine.startsWith('@@')) break;
      body.push(hunkLine);
      i += 1;
    }

    let hunkStart = oldStart;
    if (!hasLineNumbers) {
      hunkStart = locateBareHunk(originalLines, body, sourceIndex);
      if (hunkStart < 0) {
        throw new Error('Could not locate bare @@ hunk in source');
      }
    }

    while (sourceIndex < hunkStart) {
      result.push(originalLines[sourceIndex] ?? '');
      sourceIndex += 1;
    }

    for (const hunkLine of body) {
      if (hunkLine.startsWith('\\')) {
        continue;
      }

      const tag = hunkLine[0];
      const content = hunkLine.slice(1);

      if (tag === ' ' || tag === undefined) {
        const expected = originalLines[sourceIndex] ?? '';
        if (tag === ' ' && expected !== content) {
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
    }
  }

  while (sourceIndex < originalLines.length) {
    result.push(originalLines[sourceIndex] ?? '');
    sourceIndex += 1;
  }

  return result.join('\n') + (original.endsWith('\n') ? '\n' : '');
}

/** Find where a bare @@ hunk's context/deletes start in the original source. */
function locateBareHunk(originalLines: string[], body: string[], fromIndex: number): number {
  const anchors = body
    .filter((line) => line.startsWith(' ') || line.startsWith('-'))
    .map((line) => line.slice(1));

  if (anchors.length === 0) {
    return fromIndex;
  }

  for (let start = fromIndex; start <= originalLines.length - anchors.length; start += 1) {
    let ok = true;
    for (let j = 0; j < anchors.length; j += 1) {
      if ((originalLines[start + j] ?? '') !== anchors[j]) {
        ok = false;
        break;
      }
    }
    if (ok) return start;
  }

  // Fallback: match on the first delete/context line alone.
  const first = anchors[0] ?? '';
  const idx = originalLines.indexOf(first, fromIndex);
  return idx;
}
