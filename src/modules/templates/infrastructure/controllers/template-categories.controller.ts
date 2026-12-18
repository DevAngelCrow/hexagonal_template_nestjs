import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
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
import { Permissions } from '@/shared/infrastructure/decorators/permissions.decorator';
import { Transactional } from '@/shared/infrastructure/decorators/transactional.decorator';
import { SuccessResponseDto } from '@/shared/infrastructure/http/dtos/http-success-response.dto';
import { CreateTemplateCategoryCommand } from '../../application/category/commands/create-template-category/create-template-category.command';
import { UpdateTemplateCategoryCommand } from '../../application/category/commands/update-template-category/update-template-category.command';
import { GetTemplateCategoriesQuery } from '../../application/category/queries/get-template-categories/get-template-categories.query';
import { TemplateCategoryDto } from '../../application/dtos/template-category.dto';
import { TemplateCategoryHttpDto } from '../dtos/http/template-category-http.dto';
import { GetTemplateCategoriesQueryDto } from '../dtos/query/get-template-categories-query.dto';
import { CreateTemplateCategoryDto } from '../dtos/validators/create-template-category.dto';
import { UpdateTemplateCategoryDto } from '../dtos/validators/update-template-category.dto';

@ApiTags('Categorías de Plantillas')
@ApiBearerAuth('JWT-auth')
@Controller('template-categories')
export class TemplateCategoriesController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Permissions('listar-categorias-plantillas', 'listar-plantillas')
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Listar categorías de plantillas' })
  @ApiQuery({ name: 'status', required: false, type: Boolean })
  @ApiResponse({ status: 200, type: [TemplateCategoryHttpDto] })
  async getAll(
    @Query() query: GetTemplateCategoriesQueryDto,
  ): Promise<SuccessResponseDto<TemplateCategoryHttpDto[]>> {
    const items = await this.queryBus.execute<
      GetTemplateCategoriesQuery,
      TemplateCategoryDto[]
    >(new GetTemplateCategoriesQuery(query.status ?? query.status_boolean));

    return new SuccessResponseDto<TemplateCategoryHttpDto[]>(
      items.map((item) => TemplateCategoryHttpDto.fromDto(item)),
      HttpStatus.OK,
      'Categorías de plantillas obtenidas exitosamente',
    );
  }

  @Permissions('gestionar-categorias-plantillas')
  @Post()
  @Transactional()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Crear una nueva categoría de plantillas' })
  @ApiResponse({ status: 201, type: TemplateCategoryHttpDto })
  async create(
    @Body() dto: CreateTemplateCategoryDto,
  ): Promise<SuccessResponseDto<TemplateCategoryHttpDto>> {
    const created = await this.commandBus.execute<
      CreateTemplateCategoryCommand,
      TemplateCategoryDto
    >(new CreateTemplateCategoryCommand(dto));

    return new SuccessResponseDto<TemplateCategoryHttpDto>(
      TemplateCategoryHttpDto.fromDto(created),
      HttpStatus.CREATED,
      'Categoría de plantilla creada exitosamente',
    );
  }

  @Permissions('gestionar-categorias-plantillas')
  @Put(':id')
  @Transactional()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Actualizar una categoría de plantillas' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: TemplateCategoryHttpDto })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTemplateCategoryDto,
  ): Promise<SuccessResponseDto<TemplateCategoryHttpDto>> {
    const updated = await this.commandBus.execute<
      UpdateTemplateCategoryCommand,
      TemplateCategoryDto
    >(new UpdateTemplateCategoryCommand(id, dto));

    return new SuccessResponseDto<TemplateCategoryHttpDto>(
      TemplateCategoryHttpDto.fromDto(updated),
      HttpStatus.OK,
      'Categoría de plantilla actualizada exitosamente',
    );
  }
}
