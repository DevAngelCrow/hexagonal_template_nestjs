import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CatalogCachePort } from '@/shared/application/ports/catalog-cache.port';
import { EventPublisherPort } from '@/shared/application/ports/event-publisher.port';
import { NotFoundException } from '@/shared/domain/exceptions/not-found.exception';
import { TemplateRepository } from '../../../../domain/repositories/template.repository';
import { TEMPLATES_CACHE_KEYS } from '../../../constants/template-cache.constants';
import { TemplateDto } from '../../../dtos/template.dto';
import { TemplateReadRepository } from '../../../repositories/template-read.repository';
import { ToggleTemplateStatusCommand } from './toggle-template-status.command';

@CommandHandler(ToggleTemplateStatusCommand)
export class ToggleTemplateStatusHandler
  implements ICommandHandler<ToggleTemplateStatusCommand>
{
  constructor(
    private readonly templateRepository: TemplateRepository,
    private readonly templateReadRepository: TemplateReadRepository,
    private readonly eventPublisher: EventPublisherPort,
    private readonly cache: CatalogCachePort,
  ) {}

  async execute(command: ToggleTemplateStatusCommand): Promise<TemplateDto> {
    const template = await this.templateRepository.findById(command.id);
    if (!template) {
      throw new NotFoundException('Template', command.id);
    }

    template.toggleActive();

    await this.templateRepository.save(template);
    await this.eventPublisher.publish(template.pullDomainEvents());

    await Promise.all([
      this.cache.invalidate(TEMPLATES_CACHE_KEYS.ALL),
      this.cache.invalidate(
        TEMPLATES_CACHE_KEYS.resolvedByCode(template.getCode().value()),
      ),
    ]);

    const updated = await this.templateReadRepository.getById(command.id);
    if (!updated) {
      throw new NotFoundException('Template', command.id);
    }
    return updated;
  }
}
