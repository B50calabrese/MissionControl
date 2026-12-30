import {
  extractFrontmatter,
  serializeFrontmatter,
  splitKnownAndExtra,
} from '../frontmatter.js';
import { parseSections, syncAndSerializeSections } from '../sections.js';
import {
  BRIEF_STATUSES,
  type BriefDocument,
  type ParseResult,
} from '../types.js';
import {
  hasErrors,
  readOptionalSection,
  requireEnumField,
  requireNonEmptyString,
} from './validation.js';

const BRIEF_FRONTMATTER_KEYS = ['id', 'title', 'status', 'created'] as const;

export function parseBrief(content: string): ParseResult<BriefDocument> {
  const { data, body, meta, diagnostics } = extractFrontmatter(content);
  const { extra } = splitKnownAndExtra(data, BRIEF_FRONTMATTER_KEYS);

  const frontmatter = {
    id: requireNonEmptyString(data, 'id', diagnostics),
    title: requireNonEmptyString(data, 'title', diagnostics),
    status: requireEnumField(data, 'status', BRIEF_STATUSES, 'draft', diagnostics),
    created: requireNonEmptyString(data, 'created', diagnostics),
  };

  const { preamble, sections } = parseSections(body);

  const parsedBody = {
    goal: readOptionalSection(sections, 'Goal', diagnostics),
    constraints: readOptionalSection(sections, 'Constraints', diagnostics),
    filesContext: readOptionalSection(sections, 'Files/Context', diagnostics),
    doneCriteria: readOptionalSection(sections, 'Done Criteria', diagnostics),
  };

  return {
    data: {
      kind: 'brief',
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

export function serializeBrief(doc: BriefDocument): string {
  const fm = serializeFrontmatter(
    {
      id: doc.frontmatter.id,
      title: doc.frontmatter.title,
      status: doc.frontmatter.status,
      created: doc.frontmatter.created,
    },
    doc.extraFrontmatter,
    doc._meta,
    BRIEF_FRONTMATTER_KEYS,
  );

  const body = syncAndSerializeSections(
    doc.preamble,
    doc.sections,
    [
      { canonicalHeading: 'Goal', value: doc.body.goal },
      { canonicalHeading: 'Constraints', value: doc.body.constraints },
      { canonicalHeading: 'Files/Context', value: doc.body.filesContext },
      { canonicalHeading: 'Done Criteria', value: doc.body.doneCriteria },
    ],
    doc._meta.eol,
  );

  return fm + body;
}
