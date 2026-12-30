import type { MarkdownSection } from './types.js';

export interface SectionUpdate {
  canonicalHeading: string;
  value: string;
}

export interface ParsedSections {
  preamble: string;
  sections: MarkdownSection[];
}

function splitLinesWithEol(text: string): string[] {
  const lines: string[] = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '\n') {
      lines.push(text.slice(start, i + 1));
      start = i + 1;
    }
  }
  if (start < text.length) {
    lines.push(text.slice(start));
  }
  return lines;
}

function updateFenceState(
  line: string,
  fence: { char: string; length: number } | null,
): { char: string; length: number } | null {
  const bare = line.replace(/\r?\n$/, '');
  if (fence === null) {
    const openMatch = bare.match(/^ {0,3}(`{3,}|~{3,})/);
    if (openMatch && openMatch[1]) {
      const marker = openMatch[1];
      return { char: marker[0] ?? '`', length: marker.length };
    }
    return null;
  }

  const closeRegex = new RegExp(`^ {0,3}${fence.char}{${fence.length},}[ \\t]*$`);
  if (closeRegex.test(bare)) {
    return null;
  }
  return fence;
}

export function parseSections(body: string): ParsedSections {
  const lines = splitLinesWithEol(body);
  let preamble = '';
  const sections: MarkdownSection[] = [];
  let current: { heading: string; level: number; rawHeading: string; contentLines: string[] } | null =
    null;
  let fence: { char: string; length: number } | null = null;

  for (const line of lines) {
    const wasInFence = fence !== null;
    const nextFence = updateFenceState(line, fence);
    const isFenceLine = wasInFence || nextFence !== null;
    fence = nextFence;

    if (!isFenceLine) {
      const headingMatch = line.match(/^(##)[ \t]+(.+?)[ \t]*(\r?\n|$)/);
      if (headingMatch && headingMatch[2]) {
        if (current) {
          sections.push({
            heading: current.heading,
            level: current.level,
            rawHeading: current.rawHeading,
            content: current.contentLines.join(''),
          });
        }
        current = {
          heading: headingMatch[2].trim(),
          level: 2,
          rawHeading: line,
          contentLines: [],
        };
        continue;
      }
    }

    if (current) {
      current.contentLines.push(line);
    } else {
      preamble += line;
    }
  }

  if (current) {
    sections.push({
      heading: current.heading,
      level: current.level,
      rawHeading: current.rawHeading,
      content: current.contentLines.join(''),
    });
  }

  return { preamble, sections };
}

export function findSection(
  sections: readonly MarkdownSection[],
  canonicalName: string,
): MarkdownSection | undefined {
  const target = canonicalName.trim().toLowerCase();
  return sections.find((section) => section.heading.trim().toLowerCase() === target);
}

export function serializeSections(preamble: string, sections: readonly MarkdownSection[]): string {
  return preamble + sections.map((section) => section.rawHeading + section.content).join('');
}

export function syncAndSerializeSections(
  preamble: string,
  sections: readonly MarkdownSection[],
  updates: readonly SectionUpdate[],
  eol: '\n' | '\r\n',
): string {
  const matchedHeadings = new Set<string>();
  const updateMap = new Map<string, SectionUpdate>();
  for (const update of updates) {
    updateMap.set(update.canonicalHeading.trim().toLowerCase(), update);
  }

  let output = preamble;

  for (let i = 0; i < sections.length; i++) {
    const section = sections[i];
    if (!section) continue;
    const key = section.heading.trim().toLowerCase();
    const update = updateMap.get(key);

    if (update) {
      matchedHeadings.add(key);
      if (update.value.trim() !== section.content.trim()) {
        const leadingMatch = section.content.match(/^(?:[ \t]*\r?\n)*/);
        const trailingMatch = section.content.match(/(?:\r?\n[ \t]*)+$/);
        const leading = leadingMatch?.[0] ?? '';
        const hasNextSection = i < sections.length - 1;
        const trailing = trailingMatch?.[0] ?? (hasNextSection ? `${eol}${eol}` : eol);
        const normalizedValue = update.value.trim().replace(/\r?\n/g, eol);

        if (normalizedValue.length === 0) {
          output += section.rawHeading + (hasNextSection ? eol : '');
        } else {
          output += section.rawHeading + leading + normalizedValue + trailing;
        }
        continue;
      }
    }

    output += section.rawHeading + section.content;
  }

  for (const update of updates) {
    const key = update.canonicalHeading.trim().toLowerCase();
    if (matchedHeadings.has(key)) continue;
    const trimmedValue = update.value.trim();
    if (trimmedValue.length === 0) continue;

    if (output.length > 0) {
      if (output.endsWith(`${eol}${eol}`)) {
        // Already separated by a blank line.
      } else if (output.endsWith(eol)) {
        output += eol;
      } else {
        output += `${eol}${eol}`;
      }
    }

    const normalizedValue = trimmedValue.replace(/\r?\n/g, eol);
    output += `## ${update.canonicalHeading}${eol}${eol}${normalizedValue}${eol}`;
  }

  return output;
}
