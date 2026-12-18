export interface SendTestTemplateEmailParams {
  to: string;
  subject: string;
  html: string;
}

export abstract class TemplateTestEmailPort {
  abstract sendTestEmail(params: SendTestTemplateEmailParams): Promise<void>;
}
