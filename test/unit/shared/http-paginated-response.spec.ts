import { describe, it, expect } from 'vitest';
import { EntityList } from '@/shared/domain/value-object/entity-list';
import { Page } from '@/shared/domain/value-object/page';
import { PerPage } from '@/shared/domain/value-object/per-page';
import { Pagination } from '@/shared/domain/value-object/pagination';
import { TotalItems } from '@/shared/domain/value-object/total-items';
import { SuccessResponseDto } from '@/shared/infrastructure/http/dtos/http-success-response.dto';
import {
  HttpPaginatedResponseDto,
  PaginationMetaDto,
} from '@/shared/infrastructure/http/dtos/http-paginated-response.dto';
import {
  CursorPaginationMetaDto,
  HttpCursorPaginatedResponseDto,
} from '@/shared/infrastructure/http/dtos/http-cursor-paginated-response.dto';

interface SampleDomainItem {
  id: string;
  name: string;
}

interface SampleHttpItem {
  id: string;
  label: string;
}

const toHttp = (item: SampleDomainItem): SampleHttpItem => ({
  id: item.id,
  label: item.name.toUpperCase(),
});

function buildPagination(
  items: SampleDomainItem[],
  page: number,
  perPage: number,
  totalItems: number,
): Pagination<SampleDomainItem> {
  return new Pagination<SampleDomainItem>(
    new EntityList(items),
    new Page(page),
    new PerPage(perPage),
    new TotalItems(totalItems),
  );
}

describe('SuccessResponseDto & Pagination HTTP DTOs', () => {
  it('SuccessResponseDto omits meta property when undefined and includes it when provided', () => {
    const single = new SuccessResponseDto({ id: '1' }, 200, 'Single item');
    expect('meta' in single).toBe(false);
    expect(single.data).toEqual({ id: '1' });
    expect(single.statusCode).toBe(200);
    expect(single.message).toBe('Single item');

    const withMeta = new SuccessResponseDto(
      [{ id: '1' }],
      200,
      'With meta',
      { custom: true },
    );
    expect('meta' in withMeta).toBe(true);
    expect(withMeta.meta).toEqual({ custom: true });
  });

  it('Pagination domain VO computes hasNextPage and hasPreviousPage accurately', () => {
    const empty = buildPagination([], 1, 20, 0);
    expect(empty.getTotalPages()).toBe(0);
    expect(empty.hasNextPage()).toBe(false);
    expect(empty.hasPreviousPage()).toBe(false);

    const first = buildPagination([{ id: '1', name: 'a' }], 1, 20, 42);
    expect(first.getTotalPages()).toBe(3);
    expect(first.hasNextPage()).toBe(true);
    expect(first.hasPreviousPage()).toBe(false);

    const middle = buildPagination([{ id: '2', name: 'b' }], 2, 20, 42);
    expect(middle.hasNextPage()).toBe(true);
    expect(middle.hasPreviousPage()).toBe(true);

    const last = buildPagination([{ id: '3', name: 'c' }], 3, 20, 42);
    expect(last.hasNextPage()).toBe(false);
    expect(last.hasPreviousPage()).toBe(true);
  });

  it('HttpPaginatedResponseDto.fromPagination handles empty results (total_items === 0)', () => {
    const pagination = buildPagination([], 1, 20, 0);
    const dto = HttpPaginatedResponseDto.fromPagination(
      pagination,
      toHttp,
      'Empty list',
      { page: 1, per_page: 20 },
    );

    expect(dto).toBeInstanceOf(HttpPaginatedResponseDto);
    expect(dto).toBeInstanceOf(SuccessResponseDto);
    expect(dto.statusCode).toBe(200);
    expect(dto.message).toBe('Empty list');
    expect(dto.data).toEqual([]);
    expect(dto.meta).toBeInstanceOf(PaginationMetaDto);
    expect(dto.meta).toEqual({
      current_page: 1,
      per_page: 20,
      total_items: 0,
      total_pages: 0,
      has_next_page: false,
      has_previous_page: false,
    });
  });

  it('HttpPaginatedResponseDto.fromPagination builds REST envelope for first, middle, and last pages', () => {
    const firstDto = HttpPaginatedResponseDto.fromPagination(
      buildPagination([{ id: '1', name: 'alpha' }], 1, 20, 42),
      toHttp,
      'Page 1',
      { page: 1, per_page: 20 },
    );
    expect(firstDto.data).toEqual([{ id: '1', label: 'ALPHA' }]);
    expect(firstDto.meta).toEqual({
      current_page: 1,
      per_page: 20,
      total_items: 42,
      total_pages: 3,
      has_next_page: true,
      has_previous_page: false,
    });

    const middleDto = HttpPaginatedResponseDto.fromPagination(
      buildPagination([{ id: '2', name: 'beta' }], 2, 20, 42),
      toHttp,
      'Page 2',
      { page: 2, per_page: 20 },
    );
    expect(middleDto.meta).toEqual({
      current_page: 2,
      per_page: 20,
      total_items: 42,
      total_pages: 3,
      has_next_page: true,
      has_previous_page: true,
    });

    const lastDto = HttpPaginatedResponseDto.fromPagination(
      buildPagination([{ id: '3', name: 'gamma' }], 3, 20, 42),
      toHttp,
      'Page 3',
      { page: 3, per_page: 20 },
    );
    expect(lastDto.meta).toEqual({
      current_page: 3,
      per_page: 20,
      total_items: 42,
      total_pages: 3,
      has_next_page: false,
      has_previous_page: true,
    });
  });

  it('HttpPaginatedResponseDto.fromPagination supports raw array fallback', () => {
    const emptyArrayDto = HttpPaginatedResponseDto.fromPagination(
      [],
      toHttp,
      'Empty array',
      { page: 1, per_page: 10 },
    );
    expect(emptyArrayDto.data).toEqual([]);
    expect(emptyArrayDto.meta).toEqual({
      current_page: 1,
      per_page: 10,
      total_items: 0,
      total_pages: 0,
      has_next_page: false,
      has_previous_page: false,
    });

    const arrayDto = HttpPaginatedResponseDto.fromPagination(
      [{ id: '1', name: 'one' }],
      toHttp,
      'Array fallback',
      { page: 1, per_page: 10 },
      200,
    );
    expect(arrayDto.data).toEqual([{ id: '1', label: 'ONE' }]);
    expect(arrayDto.meta).toEqual({
      current_page: 1,
      per_page: 10,
      total_items: 1,
      total_pages: 1,
      has_next_page: false,
      has_previous_page: false,
    });
  });

  it('HttpCursorPaginatedResponseDto.fromCursorResult sets meta with next_cursor and has_next_page', () => {
    const withMore = HttpCursorPaginatedResponseDto.fromCursorResult(
      [{ id: '1', label: 'ONE' }],
      'cursor-abc',
      20,
      'Cursor page',
    );
    expect(withMore).toBeInstanceOf(HttpCursorPaginatedResponseDto);
    expect(withMore).toBeInstanceOf(SuccessResponseDto);
    expect(withMore.statusCode).toBe(200);
    expect(withMore.message).toBe('Cursor page');
    expect(withMore.data).toEqual([{ id: '1', label: 'ONE' }]);
    expect(withMore.meta).toBeInstanceOf(CursorPaginationMetaDto);
    expect(withMore.meta).toEqual({
      next_cursor: 'cursor-abc',
      limit: 20,
      has_next_page: true,
    });

    const lastPage = HttpCursorPaginatedResponseDto.fromCursorResult(
      [{ id: '2', label: 'TWO' }],
      null,
      20,
      'Cursor last',
    );
    expect(lastPage.meta).toEqual({
      next_cursor: null,
      limit: 20,
      has_next_page: false,
    });
  });
});
