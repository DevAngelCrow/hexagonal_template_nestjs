export interface ResolvedTemplate {
  code: string;
  subject: string | null;
  html: string;
  isCustomized: boolean;
  version: number;
}

export abstract class TemplateResolverPort {
  /**
   * Resolves a template by its unique code (e.g. 'VERIFY_EMAIL', 'DOCS_LOGIN'),
   * reading from shared cache / database when customized or falling back to the
   * default backend HTML template.
   *
   * @param code Unique uppercase template code
   * @returns Resolved template payload including active HTML and optional subject
   */
  abstract resolveByCode(code: string): Promise<ResolvedTemplate>;
}
