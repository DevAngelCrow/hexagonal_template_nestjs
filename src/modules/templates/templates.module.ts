import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TemplateResolverPort } from '@/shared/application/ports/template-resolver.port';
import { TemplatesApplicationService } from './application/services/templates-application.service';
import { templateCommandHandlerProviders } from './infrastructure/config/commands-handlers.config';
import { templateQueryHandlerProviders } from './infrastructure/config/queries-handlers.config';
import { templateRepositories } from './infrastructure/config/repositories.config';
import { templateServiceProviders } from './infrastructure/config/services.config';
import { TemplateCategoriesController } from './infrastructure/controllers/template-categories.controller';
import { TemplatesController } from './infrastructure/controllers/templates.controller';
import { InvalidateTemplateCacheSubscriber } from './infrastructure/subscribers/invalidate-template-cache.subscriber';

@Module({
  imports: [CqrsModule],
  controllers: [TemplatesController, TemplateCategoriesController],
  providers: [
    ...templateRepositories,
    ...templateCommandHandlerProviders,
    ...templateQueryHandlerProviders,
    ...templateServiceProviders,
    InvalidateTemplateCacheSubscriber,
  ],
  exports: [TemplateResolverPort, TemplatesApplicationService],
})
export class TemplatesModule {}
