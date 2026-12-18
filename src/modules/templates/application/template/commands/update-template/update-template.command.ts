export class UpdateTemplateCommand {
  constructor(
    public readonly id: string,
    public readonly payload: {
      name?: string;
      description?: string | null;
      subject?: string | null;
      html_content: string;
      design_json?: Record<string, unknown> | null;
      change_note?: string | null;
      created_by?: string | null;
    },
  ) {}
}
