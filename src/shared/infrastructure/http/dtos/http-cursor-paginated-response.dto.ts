import { ApiProperty } from '@nestjs/swagger';
import { SuccessResponseDto } from '@/shared/infrastructure/http/dtos/http-success-response.dto';

export class CursorPaginationMetaDto {
  @ApiProperty({ type: String, nullable: true, example: 'abc123' })
  next_cursor: string | null;

  @ApiProperty({ example: 20 })
  limit: number;

  @ApiProperty({ example: true })
  has_next_page: boolean;

  constructor(
    next_cursor: string | null,
    limit: number,
    has_next_page: boolean,
  ) {
    this.next_cursor = next_cursor;
    this.limit = limit;
    this.has_next_page = has_next_page;
  }
}

export class HttpCursorPaginatedResponseDto<T> extends SuccessResponseDto<
  T[],
  CursorPaginationMetaDto
> {
  declare meta: CursorPaginationMetaDto;

  constructor(
    data: T[],
    meta: CursorPaginationMetaDto,
    statusCode: number = 200,
    message?: string,
  ) {
    super(data, statusCode, message, meta);
  }

  static fromCursorResult<T>(
    data: T[],
    next_cursor: string | null,
    limit: number,
    message: string,
    statusCode: number = 200,
  ): HttpCursorPaginatedResponseDto<T> {
    const hasNextPage = next_cursor !== null && next_cursor.length > 0;
    const meta = new CursorPaginationMetaDto(next_cursor, limit, hasNextPage);
    return new HttpCursorPaginatedResponseDto<T>(
      data,
      meta,
      statusCode,
      message,
    );
  }
}
