import { findSection } from '../sections.js';
import type { MarkdownSection, ValidationDiagnostic } from '../types.js';

export function hasErrors(diagnostics: readonly ValidationDiagnostic[]): boolean {
  return diagnostics.some((d) => d.severity === 'error');
}

export function requireNonEmptyString(
  data: Record<string, unknown>,
  field: string,
  diagnostics: ValidationDiagnostic[],
): string {
  const value = data[field];
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }
  if (value === undefined || value === null || value === '') {
    diagnostics.push({
      severity: 'error',
      code: 'MISSING_REQUIRED_FIELD',
      field,
      message: `Missing required frontmatter field "${field}".`,
    });
    return '';
  }
  diagnostics.push({
    severity: 'error',
    code: 'INVALID_FIELD_TYPE',
    field,
    message: `Frontmatter field "${field}" must be a non-empty string.`,
  });
  return String(value).trim();
}

export function requireEnumField<T extends string>(
  data: Record<string, unknown>,
  field: string,
  allowed: readonly T[],
  fallback: T,
  diagnostics: ValidationDiagnostic[],
): T {
  const value = data[field];
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if ((allowed as readonly string[]).includes(trimmed)) {
      return trimmed as T;
    }
    diagnostics.push({
      severity: 'error',
      code: 'INVALID_ENUM_VALUE',
      field,
      message: `Frontmatter field "${field}" must be one of: ${allowed.join(', ')} (got "${trimmed}").`,
    });
    return fallback;
  }
  if (value === undefined || value === null || value === '') {
    diagnostics.push({
      severity: 'error',
      code: 'MISSING_REQUIRED_FIELD',
      field,
      message: `Missing required frontmatter field "${field}". Expected one of: ${allowed.join(', ')}.`,
    });
    return fallback;
  }
  diagnostics.push({
    severity: 'error',
    code: 'INVALID_FIELD_TYPE',
    field,
    message: `Frontmatter field "${field}" must be one of: ${allowed.join(', ')}.`,
  });
  return fallback;
}

export function requireStringArray(
  data: Record<string, unknown>,
  field: string,
  diagnostics: ValidationDiagnostic[],
): string[] {
  const value = data[field];
  if (Array.isArray(value)) {
    const result: string[] = [];
    for (const item of value) {
      if (typeof item === 'string') {
        const trimmed = item.trim();
        if (trimmed) result.push(trimmed);
      } else {
        diagnostics.push({
          severity: 'warning',
          code: 'INVALID_ARRAY_ITEM',
          field,
          message: `Coerced non-string entry in "${field}" to string.`,
        });
        result.push(String(item));
      }
    }
    return result;
  }
  if (typeof value === 'string') {
    const parts = value
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    diagnostics.push({
      severity: 'warning',
      code: 'FIELD_COERCED',
      field,
      message: `Frontmatter field "${field}" should be a YAML list; coerced comma-separated string into array.`,
    });
    return parts;
  }
  if (value === undefined || value === null) {
    diagnostics.push({
      severity: 'error',
      code: 'MISSING_REQUIRED_FIELD',
      field,
      message: `Missing required frontmatter field "${field}".`,
    });
    return [];
  }
  diagnostics.push({
    severity: 'error',
    code: 'INVALID_FIELD_TYPE',
    field,
    message: `Frontmatter field "${field}" must be an array of strings.`,
  });
  return [];
}

export function readOptionalSection(
  sections: readonly MarkdownSection[],
  canonicalName: string,
  diagnostics: ValidationDiagnostic[],
): string {
  const section = findSection(sections, canonicalName);
  if (!section) {
    diagnostics.push({
      severity: 'warning',
      code: 'MISSING_SECTION',
      field: canonicalName,
      message: `Missing recommended section "## ${canonicalName}".`,
    });
    return '';
  }
  return section.content.trim();
}
