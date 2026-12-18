export class GetTemplatesQuery {
  constructor(
    public readonly paginationParams?: { page: number; per_page: number },
    public readonly filter?: string,
    public readonly categoryCode?: string,
    public readonly isCustomized?: boolean,
    public readonly active?: boolean,
  ) {}
}
