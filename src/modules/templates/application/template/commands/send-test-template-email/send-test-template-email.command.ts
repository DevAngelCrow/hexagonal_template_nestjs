export class SendTestTemplateEmailCommand {
  constructor(
    public readonly templateId: string,
    public readonly toEmail: string,
    public readonly draftSubject?: string | null,
    public readonly draftHtml?: string | null,
  ) {}
}
