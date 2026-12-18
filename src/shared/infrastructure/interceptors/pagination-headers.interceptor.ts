import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';
import { HttpPaginatedResponseDto } from '@/shared/infrastructure/http/dtos/http-paginated-response.dto';
import { HttpCursorPaginatedResponseDto } from '@/shared/infrastructure/http/dtos/http-cursor-paginated-response.dto';

const OFFSET_EXCLUDED_QUERY_KEYS: ReadonlySet<string> = new Set([
  'page',
  'per_page',
]);

const CURSOR_EXCLUDED_QUERY_KEYS: ReadonlySet<string> = new Set([
  'cursor',
  'limit',
]);

@Injectable()
export class PaginationHeadersInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();

    return next.handle().pipe(
      tap((body: unknown) => {
        if (body instanceof HttpPaginatedResponseDto) {
          this.applyOffsetHeaders(req, res, body);
          return;
        }
        if (body instanceof HttpCursorPaginatedResponseDto) {
          this.applyCursorHeaders(req, res, body);
        }
      }),
    );
  }

  private applyOffsetHeaders(
    req: Request,
    res: Response,
    body: HttpPaginatedResponseDto<unknown>,
  ): void {
    res.setHeader('X-Total-Count', String(body.meta.total_items));

    const baseUrl = this.buildBaseUrl(req, OFFSET_EXCLUDED_QUERY_KEYS);
    const { current_page, per_page, total_pages } = body.meta;

    const buildLink = (targetPage: number, rel: string): string => {
      const linkUrl = new URL(baseUrl.toString());
      linkUrl.searchParams.set('page', String(targetPage));
      linkUrl.searchParams.set('per_page', String(per_page));
      return `<${linkUrl.toString()}>; rel="${rel}"`;
    };

    const links: string[] = [buildLink(1, 'first')];

    if (total_pages > 0) {
      if (current_page > 1) {
        const prevPage = Math.min(current_page - 1, total_pages);
        links.push(buildLink(prevPage, 'prev'));
      }
      if (current_page < total_pages) {
        links.push(buildLink(current_page + 1, 'next'));
      }
      links.push(buildLink(total_pages, 'last'));
    }

    res.setHeader('Link', links.join(', '));
  }

  private applyCursorHeaders(
    req: Request,
    res: Response,
    body: HttpCursorPaginatedResponseDto<unknown>,
  ): void {
    const nextCursor = body.meta.next_cursor;
    if (nextCursor === null || nextCursor.length === 0) {
      return;
    }

    const linkUrl = this.buildBaseUrl(req, CURSOR_EXCLUDED_QUERY_KEYS);
    linkUrl.searchParams.set('cursor', nextCursor);
    linkUrl.searchParams.set('limit', String(body.meta.limit));

    res.setHeader('Link', `<${linkUrl.toString()}>; rel="next"`);
  }

  private buildBaseUrl(req: Request, excludedKeys: ReadonlySet<string>): URL {
    const protocol = this.resolveProtocol(req);
    const host = this.resolveHost(req);
    const pathname = this.resolvePathname(req);

    let url: URL;
    try {
      url = new URL(`${protocol}://${host}${pathname}`);
    } catch {
      url = new URL(`http://localhost${pathname.startsWith('/') ? pathname : '/'}`);
    }

    this.appendFilterQueryParams(url, req, excludedKeys);
    return url;
  }

  private resolveProtocol(req: Request): string {
    const forwardedProto = req.headers?.['x-forwarded-proto'];
    if (typeof forwardedProto === 'string' && forwardedProto.trim().length > 0) {
      return forwardedProto.split(',')[0].trim();
    }
    if (Array.isArray(forwardedProto) && forwardedProto.length > 0) {
      return forwardedProto[0].split(',')[0].trim() || 'http';
    }
    return req.protocol || 'http';
  }

  private resolveHost(req: Request): string {
    const forwardedHost = req.headers?.['x-forwarded-host'];
    if (typeof forwardedHost === 'string' && forwardedHost.trim().length > 0) {
      return forwardedHost.split(',')[0].trim();
    }
    if (Array.isArray(forwardedHost) && forwardedHost.length > 0) {
      return forwardedHost[0].split(',')[0].trim() || 'localhost';
    }
    if (typeof req.get === 'function') {
      const host = req.get('host');
      if (host && host.trim().length > 0) {
        return host.trim();
      }
    }
    const headerHost = req.headers?.host;
    if (typeof headerHost === 'string' && headerHost.trim().length > 0) {
      return headerHost.trim();
    }
    return 'localhost';
  }

  private resolvePathname(req: Request): string {
    if (typeof req.path === 'string' && req.path.length > 0) {
      return req.path;
    }
    if (typeof req.originalUrl === 'string' && req.originalUrl.length > 0) {
      const queryIndex = req.originalUrl.indexOf('?');
      return queryIndex >= 0
        ? req.originalUrl.slice(0, queryIndex)
        : req.originalUrl;
    }
    return '/';
  }

  private appendFilterQueryParams(
    url: URL,
    req: Request,
    excludedKeys: ReadonlySet<string>,
  ): void {
    const queryEntries =
      req.query && typeof req.query === 'object'
        ? Object.entries(req.query)
        : [];

    if (queryEntries.length > 0) {
      for (const [key, value] of queryEntries) {
        if (excludedKeys.has(key) || value === undefined || value === null) {
          continue;
        }
        if (Array.isArray(value)) {
          for (const item of value) {
            if (
              typeof item === 'string' ||
              typeof item === 'number' ||
              typeof item === 'boolean'
            ) {
              url.searchParams.append(key, String(item));
            }
          }
          continue;
        }
        if (
          typeof value === 'string' ||
          typeof value === 'number' ||
          typeof value === 'boolean'
        ) {
          url.searchParams.set(key, String(value));
        }
      }
      return;
    }

    if (typeof req.originalUrl === 'string') {
      const queryIndex = req.originalUrl.indexOf('?');
      if (queryIndex >= 0) {
        const rawParams = new URLSearchParams(
          req.originalUrl.slice(queryIndex + 1),
        );
        rawParams.forEach((value, key) => {
          if (!excludedKeys.has(key)) {
            url.searchParams.append(key, value);
          }
        });
      }
    }
  }
}
