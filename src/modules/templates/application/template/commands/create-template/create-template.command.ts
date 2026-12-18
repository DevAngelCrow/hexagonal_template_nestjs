export class CreateTemplateCommand {
  constructor(
    public readonly payload: {
      id_category: string;
      code: string;
      name: string;
      description?: string | null;
      subject?: string | null;
      html_content: string;
      design_json?: Record<string, unknown> | null;
      required_variables?: string[];
      optional_variables?: string[];
      change_note?: string | null;
      created_by?: string | null;
    },
  ) {}
}
