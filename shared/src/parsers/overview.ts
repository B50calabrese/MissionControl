import {
  extractFrontmatter,
  serializeFrontmatter,
  splitKnownAndExtra,
} from '../frontmatter.js';
import { parseSections, syncAndSerializeSections } from '../sections.js';
import type { OverviewDocument, ParseResult } from '../types.js';
import {
  hasErrors,
  readOptionalSection,
  requireNonEmptyString,
  requireStringArray,
} from './validation.js';

const OVERVIEW_FRONTMATTER_KEYS = [
  'name',
  'tagline',
  'stack',
  'updated',
] as const;

export function parseOverview(content: string): ParseResult<OverviewDocument> {
  const { data, body, meta, diagnostics } = extractFrontmatter(content);
  const { extra } = splitKnownAndExtra(data, OVERVIEW_FRONTMATTER_KEYS);

  const frontmatter = {
    name: requireNonEmptyString(data, 'name', diagnostics),
    tagline: requireNonEmptyString(data, 'tagline', diagnostics),
    stack: requireStringArray(data, 'stack', diagnostics),
    updated: requireNonEmptyString(data, 'updated', diagnostics),
  };

  const { preamble, sections } = parseSections(body);

  const parsedBody = {
    purpose: readOptionalSection(sections, 'Purpose', diagnostics),
    corePillars: readOptionalSection(sections, 'Core Pillars', diagnostics),
    keyEntryPoints: readOptionalSection(sections, 'Key Entry Points', diagnostics),
  };

  return {
    data: {
      kind: 'overview',
      frontmatter,
      extraFrontmatter: extra,
      body: parsedBody,
      preamble,
      sections,
      _meta: meta,
    },
    diagnostics,
    valid: !hasErrors(diagnostics),
  };
}

export function serializeOverview(doc: OverviewDocument): string {
  const fm = serializeFrontmatter(
    {
      name: doc.frontmatter.name,
      tagline: doc.frontmatter.tagline,
      stack: doc.frontmatter.stack,
      updated: doc.frontmatter.updated,
    },
    doc.extraFrontmatter,
    doc._meta,
    OVERVIEW_FRONTMATTER_KEYS,
  );

  const body = syncAndSerializeSections(
    doc.preamble,
    doc.sections,
    [
      { canonicalHeading: 'Purpose', value: doc.body.purpose },
      { canonicalHeading: 'Core Pillars', value: doc.body.corePillars },
      { canonicalHeading: 'Key Entry Points', value: doc.body.keyEntryPoints },
    ],
    doc._meta.eol,
  );

  return fm + body;
}
