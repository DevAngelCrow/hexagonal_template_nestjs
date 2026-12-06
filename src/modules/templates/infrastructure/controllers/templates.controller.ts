import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Request } from 'express';
import { Pagination } from '@/shared/domain/value-object/pagination';
import { Permissions } from '@/shared/infrastructure/decorators/permissions.decorator';
import { Transactional } from '@/shared/infrastructure/decorators/transactional.decorator';
import { HttpPaginatedResponseDto } from '@/shared/infrastructure/http/dtos/http-paginated-response.dto';
import { SuccessResponseDto } from '@/shared/infrastructure/http/dtos/http-success-response.dto';
import { extractRequestAuthUser } from '@/shared/infrastructure/http/utils/request-user.util';
import { TemplateVersionDto } from '../../application/dtos/template-version.dto';
import { TemplateDto } from '../../application/dtos/template.dto';
import { CreateTemplateCommand } from '../../application/template/commands/create-template/create-template.command';
import { RestoreTemplateDefaultCommand } from '../../application/template/commands/restore-template-default/restore-template-default.command';
import { RollbackTemplateVersionCommand } from '../../application/template/commands/rollback-template-version/rollback-template-version.command';
import { SendTestTemplateEmailCommand } from '../../application/template/commands/send-test-template-email/send-test-template-email.command';
import { ToggleTemplateStatusCommand } from '../../application/template/commands/toggle-template-status/toggle-template-status.command';
import { UpdateTemplateCommand } from '../../application/template/commands/update-template/update-template.command';
import { GetTemplateByIdQuery } from '../../application/template/queries/get-template-by-id/get-template-by-id.query';
import { GetTemplateVersionsQuery } from '../../application/template/queries/get-template-versions/get-template-versions.query';
import { GetTemplatesQuery } from '../../application/template/queries/get-templates/get-templates.query';
import { TemplateHttpDto } from '../dtos/http/template-http.dto';
import { TemplateVersionHttpDto } from '../dtos/http/template-version-http.dto';
import { GetTemplateVersionsQueryDto } from '../dtos/query/get-template-versions-query.dto';
import { GetTemplatesQueryDto } from '../dtos/query/get-templates-query.dto';
import { CreateTemplateDto } from '../dtos/validators/create-template.dto';
import { RollbackTemplateVersionDto } from '../dtos/validators/rollback-template-version.dto';
import { TestTemplateEmailDto } from '../dtos/validators/test-template-email.dto';
import { UpdateTemplateDto } from '../dtos/validators/update-template.dto';

@ApiTags('Plantillas')
@ApiBearerAuth('JWT-auth')
@Controller('templates')
export class TemplatesController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Permissions('listar-plantillas')
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Listar plantillas con paginación y filtros' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'per_page', required: false, type: Number })
  @ApiQuery({ name: 'filter_name', required: false, type: String })
  @ApiQuery({ name: 'category_code', required: false, type: String })
  @ApiQuery({ name: 'is_customized', required: false, type: Boolean })
  @ApiQuery({ name: 'status', required: false, type: Boolean })
  async getAll(
    @Query() query: GetTemplatesQueryDto,
  ): Promise<SuccessResponseDto<HttpPaginatedResponseDto<TemplateHttpDto>>> {
    const result = await this.queryBus.execute<
      GetTemplatesQuery,
      Pagination<TemplateDto> | TemplateDto[]
    >(
      new GetTemplatesQuery(
        { page: query.page, per_page: query.per_page },
        query.filter_name,
        query.category_code,
        query.is_customized,
        query.status ?? query.status_boolean,
      ),
    );

    const items =
      result instanceof Pagination
        ? result.getEntityList()
        : Array.isArray(result)
          ? result
          : [];
    const totalItems =
      result instanceof Pagination ? result.getTotalItems() : items.length;
    const totalPages =
      result instanceof Pagination ? result.getTotalPages() : 1;

    const httpItems = items.map((item) => TemplateHttpDto.fromDto(item));
    const response = new HttpPaginatedResponseDto<TemplateHttpDto>(
      httpItems,
      totalItems,
      totalPages,
      query.page,
      query.per_page,
    );

    return new SuccessResponseDto<HttpPaginatedResponseDto<TemplateHttpDto>>(
      response,
      HttpStatus.OK,
      'Plantillas obtenidas exitosamente',
    );
  }

  @Permissions('ver-plantilla')
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Obtener detalle de plantilla incluyendo default_html base',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: TemplateHttpDto })
  async getOneById(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SuccessResponseDto<TemplateHttpDto>> {
    const dto = await this.queryBus.execute<GetTemplateByIdQuery, TemplateDto>(
      new GetTemplateByIdQuery(id),
    );

    return new SuccessResponseDto<TemplateHttpDto>(
      TemplateHttpDto.fromDto(dto),
      HttpStatus.OK,
      'Plantilla obtenida exitosamente',
    );
  }

  @Permissions('crear-plantilla')
  @Post()
  @Transactional()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Crear una nueva plantilla personalizada' })
  @ApiResponse({ status: 201, type: TemplateHttpDto })
  async create(
    @Body() dto: CreateTemplateDto,
    @Req() req: Request,
  ): Promise<SuccessResponseDto<TemplateHttpDto>> {
    const authUser = extractRequestAuthUser(req);
    const created = await this.commandBus.execute<
      CreateTemplateCommand,
      TemplateDto
    >(
      new CreateTemplateCommand({
        ...dto,
        created_by: authUser?.id ?? null,
      }),
    );

    return new SuccessResponseDto<TemplateHttpDto>(
      TemplateHttpDto.fromDto(created),
      HttpStatus.CREATED,
      'Plantilla creada exitosamente',
    );
  }

  @Permissions('editar-plantilla')
  @Put(':id')
  @Transactional()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Actualizar plantilla y registrar una nueva versión en historial',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: TemplateHttpDto })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTemplateDto,
    @Req() req: Request,
  ): Promise<SuccessResponseDto<TemplateHttpDto>> {
    const authUser = extractRequestAuthUser(req);
    const updated = await this.commandBus.execute<
      UpdateTemplateCommand,
      TemplateDto
    >(
      new UpdateTemplateCommand(id, {
        ...dto,
        created_by: authUser?.id ?? null,
      }),
    );

    return new SuccessResponseDto<TemplateHttpDto>(
      TemplateHttpDto.fromDto(updated),
      HttpStatus.OK,
      'Plantilla actualizada exitosamente',
    );
  }

  @Permissions('restaurar-plantilla')
  @Post(':id/restore-default')
  @Transactional()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Restaurar una plantilla del sistema al archivo HTML default del backend',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: TemplateHttpDto })
  async restoreDefault(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SuccessResponseDto<TemplateHttpDto>> {
    const restored = await this.commandBus.execute<
      RestoreTemplateDefaultCommand,
      TemplateDto
    >(new RestoreTemplateDefaultCommand(id));

    return new SuccessResponseDto<TemplateHttpDto>(
      TemplateHttpDto.fromDto(restored),
      HttpStatus.OK,
      'Plantilla restaurada a la versión por defecto exitosamente',
    );
  }

  @Permissions('ver-plantilla')
  @Get(':id/versions')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Listar historial de versiones de una plantilla' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'per_page', required: false, type: Number })
  async getVersions(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: GetTemplateVersionsQueryDto,
  ): Promise<
    SuccessResponseDto<HttpPaginatedResponseDto<TemplateVersionHttpDto>>
  > {
    const result = await this.queryBus.execute<
      GetTemplateVersionsQuery,
      Pagination<TemplateVersionDto> | TemplateVersionDto[]
    >(
      new GetTemplateVersionsQuery(id, {
        page: query.page,
        per_page: query.per_page,
      }),
    );

    const items =
      result instanceof Pagination
        ? result.getEntityList()
        : Array.isArray(result)
          ? result
          : [];
    const totalItems =
      result instanceof Pagination ? result.getTotalItems() : items.length;
    const totalPages =
      result instanceof Pagination ? result.getTotalPages() : 1;

    const httpItems = items.map((item) => TemplateVersionHttpDto.fromDto(item));
    const response = new HttpPaginatedResponseDto<TemplateVersionHttpDto>(
      httpItems,
      totalItems,
      totalPages,
      query.page,
      query.per_page,
    );

    return new SuccessResponseDto<
      HttpPaginatedResponseDto<TemplateVersionHttpDto>
    >(response, HttpStatus.OK, 'Versiones de plantilla obtenidas exitosamente');
  }

  @Permissions('restaurar-plantilla')
  @Post(':id/rollback/:versionId')
  @Transactional()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Revertir plantilla a una versión histórica creando una nueva versión activa',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiParam({ name: 'versionId', format: 'uuid' })
  @ApiResponse({ status: 200, type: TemplateHttpDto })
  async rollbackVersion(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('versionId', ParseUUIDPipe) versionId: string,
    @Body() dto: RollbackTemplateVersionDto,
    @Req() req: Request,
  ): Promise<SuccessResponseDto<TemplateHttpDto>> {
    const authUser = extractRequestAuthUser(req);
    const updated = await this.commandBus.execute<
      RollbackTemplateVersionCommand,
      TemplateDto
    >(
      new RollbackTemplateVersionCommand(
        id,
        versionId,
        dto.change_note ?? null,
        authUser?.id ?? null,
      ),
    );

    return new SuccessResponseDto<TemplateHttpDto>(
      TemplateHttpDto.fromDto(updated),
      HttpStatus.OK,
      'Rollback de plantilla aplicado exitosamente',
    );
  }

  @Permissions('eliminar-plantilla')
  @Patch(':id/toggle')
  @Transactional()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Activar o desactivar una plantilla no-sistema',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: TemplateHttpDto })
  async toggleStatus(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SuccessResponseDto<TemplateHttpDto>> {
    const updated = await this.commandBus.execute<
      ToggleTemplateStatusCommand,
      TemplateDto
    >(new ToggleTemplateStatusCommand(id));

    return new SuccessResponseDto<TemplateHttpDto>(
      TemplateHttpDto.fromDto(updated),
      HttpStatus.OK,
      `Plantilla ${updated.active ? 'activada' : 'desactivada'} exitosamente`,
    );
  }

  @Permissions('probar-plantilla')
  @Post(':id/test-email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Enviar un correo de prueba con datos simulados vía Resend',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  async sendTestEmail(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: TestTemplateEmailDto,
  ): Promise<SuccessResponseDto<null>> {
    await this.commandBus.execute(
      new SendTestTemplateEmailCommand(
        id,
        dto.to_email,
        dto.subject ?? null,
        dto.html_content ?? null,
      ),
    );

    return new SuccessResponseDto<null>(
      null,
      HttpStatus.OK,
      'Correo de prueba enviado exitosamente',
    );
  }
}
