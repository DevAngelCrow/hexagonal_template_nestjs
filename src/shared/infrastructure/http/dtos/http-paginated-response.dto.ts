import { ApiProperty } from '@nestjs/swagger';
import { Pagination } from '@/shared/domain/value-object/pagination';
import { SuccessResponseDto } from '@/shared/infrastructure/http/dtos/http-success-response.dto';

export class PaginationMetaDto {
  @ApiProperty({ example: 1 })
  current_page: number;

  @ApiProperty({ example: 20 })
  per_page: number;

  @ApiProperty({ example: 42 })
  total_items: number;

  @ApiProperty({ example: 3 })
  total_pages: number;

  @ApiProperty({ example: true })
  has_next_page: boolean;

  @ApiProperty({ example: false })
  has_previous_page: boolean;

  constructor(
    current_page: number,
    per_page: number,
    total_items: number,
    total_pages: number,
    has_next_page: boolean,
    has_previous_page: boolean,
  ) {
    this.current_page = current_page;
    this.per_page = per_page;
    this.total_items = total_items;
    this.total_pages = total_pages;
    this.has_next_page = has_next_page;
    this.has_previous_page = has_previous_page;
  }
}

export class HttpPaginatedResponseDto<T> extends SuccessResponseDto<
  T[],
  PaginationMetaDto
> {
  declare meta: PaginationMetaDto;

  constructor(
    data: T[],
    meta: PaginationMetaDto,
    statusCode: number = 200,
    message?: string,
  ) {
    super(data, statusCode, message, meta);
  }

  static fromPagination<TDomain, THttp>(
    result: Pagination<TDomain> | TDomain[],
    mapper: (item: TDomain) => THttp,
    message: string,
    fallbackParams: { page: number; per_page: number },
    statusCode: number = 200,
  ): HttpPaginatedResponseDto<THttp> {
    const isPagination = result instanceof Pagination;
    const rawItems: TDomain[] = isPagination
      ? result.getEntityList()
      : Array.isArray(result)
        ? result
        : [];
    const items = rawItems.map(mapper);

    const currentPage = isPagination
      ? result.getPage()
      : fallbackParams.page;
    const perPage = isPagination
      ? result.getPerPage()
      : fallbackParams.per_page;
    const totalItems = isPagination ? result.getTotalItems() : items.length;
    const totalPages =
      totalItems === 0 || perPage <= 0
        ? 0
        : isPagination
          ? result.getTotalPages()
          : Math.ceil(totalItems / perPage);
    const hasNextPage = currentPage < totalPages;
    const hasPreviousPage = totalPages > 0 && currentPage > 1;

    const meta = new PaginationMetaDto(
      currentPage,
      perPage,
      totalItems,
      totalPages,
      hasNextPage,
      hasPreviousPage,
    );

    return new HttpPaginatedResponseDto<THttp>(
      items,
      meta,
      statusCode,
      message,
    );
  }
}
