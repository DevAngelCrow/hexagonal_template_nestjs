import { applyDecorators, Type } from '@nestjs/common';
import { ApiExtraModels, ApiOkResponse, getSchemaPath } from '@nestjs/swagger';
import {
  HttpPaginatedResponseDto,
  PaginationMetaDto,
} from '@/shared/infrastructure/http/dtos/http-paginated-response.dto';
import {
  CursorPaginationMetaDto,
  HttpCursorPaginatedResponseDto,
} from '@/shared/infrastructure/http/dtos/http-cursor-paginated-response.dto';

export function ApiPaginatedResponse<TModel extends Type<unknown>>(
  model: TModel,
  description: string = 'Paginated response',
): MethodDecorator {
  return applyDecorators(
    ApiExtraModels(HttpPaginatedResponseDto, PaginationMetaDto, model),
    ApiOkResponse({
      description,
      schema: {
        type: 'object',
        properties: {
          statusCode: { type: 'number', example: 200 },
          data: {
            type: 'array',
            items: { $ref: getSchemaPath(model) },
          },
          meta: { $ref: getSchemaPath(PaginationMetaDto) },
          message: { type: 'string' },
          timestamp: { type: 'string', format: 'date-time' },
        },
        required: ['statusCode', 'data', 'meta', 'timestamp'],
      },
    }),
  );
}

export function ApiCursorPaginatedResponse<TModel extends Type<unknown>>(
  model: TModel,
  description: string = 'Cursor-paginated response',
): MethodDecorator {
  return applyDecorators(
    ApiExtraModels(
      HttpCursorPaginatedResponseDto,
      CursorPaginationMetaDto,
      model,
    ),
    ApiOkResponse({
      description,
      schema: {
        type: 'object',
        properties: {
          statusCode: { type: 'number', example: 200 },
          data: {
            type: 'array',
            items: { $ref: getSchemaPath(model) },
          },
          meta: { $ref: getSchemaPath(CursorPaginationMetaDto) },
          message: { type: 'string' },
          timestamp: { type: 'string', format: 'date-time' },
        },
        required: ['statusCode', 'data', 'meta', 'timestamp'],
      },
    }),
  );
}
