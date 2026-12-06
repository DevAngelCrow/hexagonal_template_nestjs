export class CreateTemplateCategoryCommand {
  constructor(
    public readonly payload: {
      code: string;
      name: string;
      description?: string | null;
      editor_type: string;
    },
  ) {}
}
