export class UpdateTemplateCategoryCommand {
  constructor(
    public readonly id: string,
    public readonly payload: {
      name?: string;
      description?: string | null;
      active?: boolean;
    },
  ) {}
}
