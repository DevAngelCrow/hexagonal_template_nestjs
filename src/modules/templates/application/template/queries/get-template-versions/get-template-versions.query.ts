export class GetTemplateVersionsQuery {
  constructor(
    public readonly templateId: string,
    public readonly paginationParams?: { page: number; per_page: number },
  ) {}
}
