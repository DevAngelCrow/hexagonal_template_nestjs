import { Controller, Get, HttpCode, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { QueryBus } from '@nestjs/cqrs';
import { Permissions } from '@/shared/infrastructure/decorators/permissions.decorator';
import { HttpPaginatedResponseDto } from '@/shared/infrastructure/http/dtos/http-paginated-response.dto';
import { ApiPaginatedResponse } from '@/shared/infrastructure/http/decorators/api-paginated-response.decorator';
import { Pagination } from '@/shared/domain/value-object/pagination';
import { GetAuditLogsQuery } from '@/modules/audit/application/queries/get-audit-logs/get-audit-logs.query';
import { AuditLogDto } from '@/modules/audit/application/dtos/audit-log.dto';
import { AuditLogHttpDto } from '@/modules/audit/infrastructure/dtos/audit-log-http.dto';
import { AuditLogsQueryDto } from '@/modules/audit/infrastructure/dtos/audit-logs-query.dto';

@Controller('logs')
@ApiBearerAuth('JWT-auth')
export class AuditController {
  constructor(private readonly queryBus: QueryBus) {}

  @Permissions('listar-audit-logs')
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'List audit logs with optional filters and pagination',
  })
  @ApiPaginatedResponse(AuditLogHttpDto, 'Paginated audit log list')
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async getLogs(
    @Query() params: AuditLogsQueryDto,
  ): Promise<HttpPaginatedResponseDto<AuditLogHttpDto>> {
    const result = await this.queryBus.execute<
      GetAuditLogsQuery,
      Pagination<AuditLogDto>
    >(
      new GetAuditLogsQuery(
        params,
        params.action,
        params.user_id,
        params.entity_type,
        params.from,
        params.to,
        params.request_id,
      ),
    );

    return HttpPaginatedResponseDto.fromPagination(
      result,
      (item) => AuditLogHttpDto.fromDto(item),
      'Audit logs retrieved successfully',
      params,
    );
  }
}
