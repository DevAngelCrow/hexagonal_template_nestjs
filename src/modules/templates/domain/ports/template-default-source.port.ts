export interface DefaultTemplateSource {
  code: string;
  subject: string | null;
  html: string;
}

export abstract class TemplateDefaultSourcePort {
  abstract getDefaultByCode(code: string): Promise<DefaultTemplateSource | null>;
  abstract getEmailPreviewVariables(): Record<string, string>;
}
