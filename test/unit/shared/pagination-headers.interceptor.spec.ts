import 'reflect-metadata';
import { describe, it, expect, vi } from 'vitest';
import {
  CallHandler,
  Controller,
  ExecutionContext,
  Get,
} from '@nestjs/common';
import { MODULE_METADATA } from '@nestjs/common/constants';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { lastValueFrom, of } from 'rxjs';
import { AppModule } from '@/app.module';
import { BigIntTransformInterceptor } from '@/shared/infrastructure/interceptors/bigint-transform.interceptor';
import { PaginationHeadersInterceptor } from '@/shared/infrastructure/interceptors/pagination-headers.interceptor';
import {
  HttpPaginatedResponseDto,
  PaginationMetaDto,
} from '@/shared/infrastructure/http/dtos/http-paginated-response.dto';
import {
  CursorPaginationMetaDto,
  HttpCursorPaginatedResponseDto,
} from '@/shared/infrastructure/http/dtos/http-cursor-paginated-response.dto';
import { SuccessResponseDto } from '@/shared/infrastructure/http/dtos/http-success-response.dto';

interface MockRequestInput {
  protocol?: string;
  host?: string;
  path?: string;
  originalUrl?: string;
  headers?: Record<string, string>;
  query?: Record<string, unknown>;
}

function createHttpContext(
  reqInput: MockRequestInput,
  contextType: 'http' | 'rpc' = 'http',
) {
  const responseHeaders: Record<string, string> = {};
  const req = {
    protocol: reqInput.protocol ?? 'http',
    path: reqInput.path ?? '/api/v1/catalogs/countries',
    originalUrl: reqInput.originalUrl ?? reqInput.path ?? '/api/v1/catalogs/countries',
    headers: reqInput.headers ?? {},
    query: reqInput.query ?? {},
    get: vi.fn((headerName: string) => {
      if (headerName.toLowerCase() === 'host') {
        return reqInput.host ?? 'api.example.com';
      }
      return reqInput.headers?.[headerName.toLowerCase()];
    }),
  };
  const res = {
    setHeader: vi.fn((name: string, value: string) => {
      responseHeaders[name] = value;
    }),
  };

  const context: ExecutionContext = {
    getType: () => contextType,
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => res,
      getNext: () => vi.fn(),
    }),
    getClass: () => Object,
    getHandler: () => vi.fn(),
    getArgs: () => [],
    getArgByIndex: () => undefined,
    switchToRpc: () => ({
      getData: () => undefined,
      getContext: () => undefined,
    }),
    switchToWs: () => ({
      getData: () => undefined,
      getClient: () => undefined,
      getPattern: () => '',
    }),
  };

  return { context, responseHeaders, res };
}

function parseLinkHeader(linkHeader: string): Record<string, string> {
  const map: Record<string, string> = {};
  for (const part of linkHeader.split(',')) {
    const match = /<([^>]+)>;\s*rel="([^"]+)"/.exec(part.trim());
    if (match && match[1] && match[2]) {
      map[match[2]] = match[1];
    }
  }
  return map;
}

describe('PaginationHeadersInterceptor', () => {
  const interceptor = new PaginationHeadersInterceptor();

  it('ignores non-HTTP contexts and non-paginated responses', async () => {
    const { context: rpcCtx, res: rpcRes } = createHttpContext({}, 'rpc');
    const rpcHandler: CallHandler = {
      handle: () =>
        of(
          new HttpPaginatedResponseDto(
            [],
            new PaginationMetaDto(1, 20, 0, 0, false, false),
          ),
        ),
    };
    await lastValueFrom(interceptor.intercept(rpcCtx, rpcHandler));
    expect(rpcRes.setHeader).not.toHaveBeenCalled();

    const { context: httpCtx, res: httpRes } = createHttpContext({});
    const singleHandler: CallHandler = {
      handle: () => of(new SuccessResponseDto({ id: '1' })),
    };
    await lastValueFrom(interceptor.intercept(httpCtx, singleHandler));
    expect(httpRes.setHeader).not.toHaveBeenCalled();
  });

  it('sets X-Total-Count and first/next/last Link headers on page 1 while preserving filters', async () => {
    const { context, responseHeaders } = createHttpContext({
      protocol: 'http',
      host: 'api.example.com',
      path: '/api/v1/catalogs/countries',
      headers: { 'x-forwarded-proto': 'https' },
      query: { page: '1', per_page: '20', filter_name: 'El', status: 'true' },
    });

    const payload = new HttpPaginatedResponseDto(
      [{ id: '1' }],
      new PaginationMetaDto(1, 20, 42, 3, true, false),
      200,
      'Countries retrieved successfully',
    );
    const handler: CallHandler = { handle: () => of(payload) };

    await lastValueFrom(interceptor.intercept(context, handler));

    expect(responseHeaders['X-Total-Count']).toBe('42');
    const links = parseLinkHeader(responseHeaders['Link'] ?? '');
    expect(Object.keys(links).sort()).toEqual(['first', 'last', 'next']);
    expect(links.first).toBe(
      'https://api.example.com/api/v1/catalogs/countries?filter_name=El&status=true&page=1&per_page=20',
    );
    expect(links.next).toBe(
      'https://api.example.com/api/v1/catalogs/countries?filter_name=El&status=true&page=2&per_page=20',
    );
    expect(links.last).toBe(
      'https://api.example.com/api/v1/catalogs/countries?filter_name=El&status=true&page=3&per_page=20',
    );
  });

  it('sets first/prev/next/last Link headers on middle page', async () => {
    const { context, responseHeaders } = createHttpContext({
      protocol: 'http',
      host: 'localhost:3000',
      path: '/api/v1/logs',
      query: { page: '2', per_page: '10', action: 'LOGIN' },
    });

    const payload = new HttpPaginatedResponseDto(
      [{ id: '2' }],
      new PaginationMetaDto(2, 10, 35, 4, true, true),
      200,
    );
    await lastValueFrom(
      interceptor.intercept(context, { handle: () => of(payload) }),
    );

    expect(responseHeaders['X-Total-Count']).toBe('35');
    const links = parseLinkHeader(responseHeaders['Link'] ?? '');
    expect(Object.keys(links).sort()).toEqual([
      'first',
      'last',
      'next',
      'prev',
    ]);
    expect(links.prev).toContain('page=1');
    expect(links.next).toContain('page=3');
    expect(links.last).toContain('page=4');
    expect(links.prev).toContain('action=LOGIN');
  });

  it('sets first/prev/last Link headers and omits next on last page', async () => {
    const { context, responseHeaders } = createHttpContext({
      protocol: 'http',
      host: 'localhost:3000',
      path: '/api/v1/logs',
      query: { page: '3', per_page: '20' },
    });

    const payload = new HttpPaginatedResponseDto(
      [{ id: '3' }],
      new PaginationMetaDto(3, 20, 42, 3, false, true),
      200,
    );
    await lastValueFrom(
      interceptor.intercept(context, { handle: () => of(payload) }),
    );

    const links = parseLinkHeader(responseHeaders['Link'] ?? '');
    expect(Object.keys(links).sort()).toEqual(['first', 'last', 'prev']);
    expect(links.prev).toContain('page=2');
    expect(links.last).toContain('page=3');
  });

  it('omits prev/next/last Link headers when total_pages === 0', async () => {
    const { context, responseHeaders } = createHttpContext({
      protocol: 'https',
      host: 'api.example.com',
      path: '/api/v1/catalogs/countries',
      query: { page: '1', per_page: '20', filter_name: 'zzz' },
    });

    const payload = new HttpPaginatedResponseDto(
      [],
      new PaginationMetaDto(1, 20, 0, 0, false, false),
      200,
    );
    await lastValueFrom(
      interceptor.intercept(context, { handle: () => of(payload) }),
    );

    expect(responseHeaders['X-Total-Count']).toBe('0');
    const links = parseLinkHeader(responseHeaders['Link'] ?? '');
    expect(Object.keys(links)).toEqual(['first']);
    expect(links.first).toBe(
      'https://api.example.com/api/v1/catalogs/countries?filter_name=zzz&page=1&per_page=20',
    );
  });

  it('sets Link rel="next" without X-Total-Count for cursor pagination when next_cursor is present', async () => {
    const { context, responseHeaders } = createHttpContext({
      protocol: 'https',
      host: 'api.example.com',
      path: '/api/v1/catalogs/geographic-divisions/cursor',
      query: { cursor: 'prev-cursor', limit: '20', id_country: 'sv', active: 'true' },
    });

    const payload = new HttpCursorPaginatedResponseDto(
      [{ id: 'div-1' }],
      new CursorPaginationMetaDto('abc123', 20, true),
      200,
    );
    await lastValueFrom(
      interceptor.intercept(context, { handle: () => of(payload) }),
    );

    expect(responseHeaders['X-Total-Count']).toBeUndefined();
    const links = parseLinkHeader(responseHeaders['Link'] ?? '');
    expect(Object.keys(links)).toEqual(['next']);
    expect(links.next).toBe(
      'https://api.example.com/api/v1/catalogs/geographic-divisions/cursor?id_country=sv&active=true&cursor=abc123&limit=20',
    );
  });

  it('omits Link header for cursor pagination when next_cursor is null', async () => {
    const { context, responseHeaders } = createHttpContext({
      path: '/api/v1/catalogs/geographic-divisions/cursor',
      query: { limit: '20' },
    });

    const payload = new HttpCursorPaginatedResponseDto(
      [],
      new CursorPaginationMetaDto(null, 20, false),
      200,
    );
    await lastValueFrom(
      interceptor.intercept(context, { handle: () => of(payload) }),
    );

    expect(responseHeaders['X-Total-Count']).toBeUndefined();
    expect(responseHeaders['Link']).toBeUndefined();
  });

  it('registers BigIntTransformInterceptor before PaginationHeadersInterceptor in AppModule APP_INTERCEPTOR providers', () => {
    const providers: unknown[] =
      Reflect.getMetadata(MODULE_METADATA.PROVIDERS, AppModule) ?? [];
    const interceptorClasses = providers
      .filter(
        (p): p is { provide: unknown; useClass: unknown } =>
          typeof p === 'object' &&
          p !== null &&
          'provide' in p &&
          p.provide === APP_INTERCEPTOR &&
          'useClass' in p,
      )
      .map((p) => p.useClass);

    const bigIntIdx = interceptorClasses.indexOf(BigIntTransformInterceptor);
    const paginationIdx = interceptorClasses.indexOf(
      PaginationHeadersInterceptor,
    );
    expect(bigIntIdx).toBeGreaterThanOrEqual(0);
    expect(paginationIdx).toBeGreaterThan(bigIntIdx);
  });

  it('emits X-Total-Count and Link headers alongside BigIntTransformInterceptor in real Nest HTTP pipeline', async () => {
    class TestPaginatedController {
      list() {
        return new HttpPaginatedResponseDto(
          [{ id: 'item-1', seq: BigInt('9007199254740993') }],
          new PaginationMetaDto(1, 20, 42, 3, true, false),
          200,
          'Items retrieved',
        );
      }

      listCursor() {
        return new HttpCursorPaginatedResponseDto(
          [{ id: 'item-2', seq: BigInt(42) }],
          new CursorPaginationMetaDto('cursor-next', 20, true),
          200,
          'Cursor items retrieved',
        );
      }
    }

    Controller('test-items')(TestPaginatedController);
    const listDesc = Object.getOwnPropertyDescriptor(
      TestPaginatedController.prototype,
      'list',
    );
    if (listDesc) {
      Get()(TestPaginatedController.prototype, 'list', listDesc);
    }
    const cursorDesc = Object.getOwnPropertyDescriptor(
      TestPaginatedController.prototype,
      'listCursor',
    );
    if (cursorDesc) {
      Get('cursor')(TestPaginatedController.prototype, 'listCursor', cursorDesc);
    }

    const moduleRef = await Test.createTestingModule({
      controllers: [TestPaginatedController],
      providers: [
        {
          provide: APP_INTERCEPTOR,
          useClass: BigIntTransformInterceptor,
        },
        {
          provide: APP_INTERCEPTOR,
          useClass: PaginationHeadersInterceptor,
        },
      ],
    }).compile();

    const app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();

    try {
      const offsetRes = await request(app.getHttpServer())
        .get('/api/v1/test-items?page=1&per_page=20&filter=abc')
        .expect(200);

      expect(offsetRes.headers['x-total-count']).toBe('42');
      const offsetLinks = parseLinkHeader(offsetRes.headers['link'] ?? '');
      expect(Object.keys(offsetLinks).sort()).toEqual(['first', 'last', 'next']);
      expect(offsetLinks.next).toContain(
        '/api/v1/test-items?filter=abc&page=2&per_page=20',
      );
      expect(offsetRes.body.data).toEqual([
        { id: 'item-1', seq: '9007199254740993' },
      ]);
      expect(offsetRes.body.meta.total_pages).toBe(3);

      const cursorRes = await request(app.getHttpServer())
        .get('/api/v1/test-items/cursor?limit=20&active=true')
        .expect(200);

      expect(cursorRes.headers['x-total-count']).toBeUndefined();
      const cursorLinks = parseLinkHeader(cursorRes.headers['link'] ?? '');
      expect(Object.keys(cursorLinks)).toEqual(['next']);
      expect(cursorLinks.next).toContain(
        '/api/v1/test-items/cursor?active=true&cursor=cursor-next&limit=20',
      );
      expect(cursorRes.body.data).toEqual([{ id: 'item-2', seq: '42' }]);
    } finally {
      await app.close();
    }
  });
});
