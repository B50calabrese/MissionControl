import {
  extractFrontmatter,
  serializeFrontmatter,
  splitKnownAndExtra,
} from '../frontmatter.js';
import { parseSections, syncAndSerializeSections } from '../sections.js';
import {
  PULSE_STATUSES,
  type ParseResult,
  type PulseDocument,
} from '../types.js';
import {
  hasErrors,
  readOptionalSection,
  requireEnumField,
  requireNonEmptyString,
} from './validation.js';

const PULSE_FRONTMATTER_KEYS = ['status', 'milestone', 'updated'] as const;

export function parsePulse(content: string): ParseResult<PulseDocument> {
  const { data, body, meta, diagnostics } = extractFrontmatter(content);
  const { extra } = splitKnownAndExtra(data, PULSE_FRONTMATTER_KEYS);

  const frontmatter = {
    status: requireEnumField(data, 'status', PULSE_STATUSES, 'active', diagnostics),
    milestone: requireNonEmptyString(data, 'milestone', diagnostics),
    updated: requireNonEmptyString(data, 'updated', diagnostics),
  };

  const { preamble, sections } = parseSections(body);

  const parsedBody = {
    currentFocus: readOptionalSection(sections, 'Current Focus', diagnostics),
    blockers: readOptionalSection(sections, 'Blockers', diagnostics),
    recentRuns: readOptionalSection(sections, 'Recent Runs', diagnostics),
  };

  return {
    data: {
      kind: 'pulse',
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

export function serializePulse(doc: PulseDocument): string {
  const fm = serializeFrontmatter(
    {
      status: doc.frontmatter.status,
      milestone: doc.frontmatter.milestone,
      updated: doc.frontmatter.updated,
    },
    doc.extraFrontmatter,
    doc._meta,
    PULSE_FRONTMATTER_KEYS,
  );

  const body = syncAndSerializeSections(
    doc.preamble,
    doc.sections,
    [
      { canonicalHeading: 'Current Focus', value: doc.body.currentFocus },
      { canonicalHeading: 'Blockers', value: doc.body.blockers },
      { canonicalHeading: 'Recent Runs', value: doc.body.recentRuns },
    ],
    doc._meta.eol,
  );

  return fm + body;
}
