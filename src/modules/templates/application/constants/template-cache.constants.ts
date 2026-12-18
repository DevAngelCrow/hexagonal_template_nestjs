export const TEMPLATES_CACHE_TTL_SECONDS = 3600;

export const TEMPLATES_CACHE_KEYS = {
  ALL: 'catalogs:templates:all',
  CATEGORIES_ALL: 'catalogs:template-categories:all',
  resolvedByCode: (code: string): string =>
    `template:resolved:${code.trim().toUpperCase()}`,
} as const;
