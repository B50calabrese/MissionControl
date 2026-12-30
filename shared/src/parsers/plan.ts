import {
  extractFrontmatter,
  serializeFrontmatter,
  splitKnownAndExtra,
} from '../frontmatter.js';
import {
  PLAN_STATUSES,
  type ParseResult,
  type PlanDocument,
} from '../types.js';
import {
  hasErrors,
  requireEnumField,
  requireNonEmptyString,
} from './validation.js';

const PLAN_FRONTMATTER_KEYS = ['id', 'title', 'status', 'updated'] as const;

export function parsePlan(content: string): ParseResult<PlanDocument> {
  const { data, body, meta, diagnostics } = extractFrontmatter(content);
  const { extra } = splitKnownAndExtra(data, PLAN_FRONTMATTER_KEYS);

  const frontmatter = {
    id: requireNonEmptyString(data, 'id', diagnostics),
    title: requireNonEmptyString(data, 'title', diagnostics),
    status: requireEnumField(data, 'status', PLAN_STATUSES, 'draft', diagnostics),
    updated: requireNonEmptyString(data, 'updated', diagnostics),
  };

  return {
    data: {
      kind: 'plan',
      frontmatter,
      extraFrontmatter: extra,
      body,
      _meta: meta,
    },
    diagnostics,
    valid: !hasErrors(diagnostics),
  };
}

export function serializePlan(doc: PlanDocument): string {
  const fm = serializeFrontmatter(
    {
      id: doc.frontmatter.id,
      title: doc.frontmatter.title,
      status: doc.frontmatter.status,
      updated: doc.frontmatter.updated,
    },
    doc.extraFrontmatter,
    doc._meta,
    PLAN_FRONTMATTER_KEYS,
  );

  return fm + doc.body;
}
