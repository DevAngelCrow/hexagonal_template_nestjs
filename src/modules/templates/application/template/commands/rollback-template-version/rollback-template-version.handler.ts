import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CatalogCachePort } from '@/shared/application/ports/catalog-cache.port';
import { EventPublisherPort } from '@/shared/application/ports/event-publisher.port';
import { NotFoundException } from '@/shared/domain/exceptions/not-found.exception';
import { TemplateRepository } from '../../../../domain/repositories/template.repository';
import { TEMPLATES_CACHE_KEYS } from '../../../constants/template-cache.constants';
import { TemplateDto } from '../../../dtos/template.dto';
import { TemplateReadRepository } from '../../../repositories/template-read.repository';
import { RollbackTemplateVersionCommand } from './rollback-template-version.command';

@CommandHandler(RollbackTemplateVersionCommand)
export class RollbackTemplateVersionHandler
  implements ICommandHandler<RollbackTemplateVersionCommand>
{
  constructor(
    private readonly templateRepository: TemplateRepository,
    private readonly templateReadRepository: TemplateReadRepository,
    private readonly eventPublisher: EventPublisherPort,
    private readonly cache: CatalogCachePort,
  ) {}

  async execute(command: RollbackTemplateVersionCommand): Promise<TemplateDto> {
    const template = await this.templateRepository.findById(command.templateId);
    if (!template) {
      throw new NotFoundException('Template', command.templateId);
    }

    const targetVersion = await this.templateRepository.findVersionById(
      command.templateId,
      command.versionId,
    );
    if (!targetVersion) {
      throw new NotFoundException('TemplateVersion', command.versionId);
    }

    const newVersion = template.rollbackToVersion(
      targetVersion,
      command.changeNote,
      command.createdBy,
    );

    await this.templateRepository.save(template, newVersion);
    await this.eventPublisher.publish(template.pullDomainEvents());

    await Promise.all([
      this.cache.invalidate(TEMPLATES_CACHE_KEYS.ALL),
      this.cache.invalidate(
        TEMPLATES_CACHE_KEYS.resolvedByCode(template.getCode().value()),
      ),
    ]);

    const updated = await this.templateReadRepository.getById(command.templateId);
    if (!updated) {
      throw new NotFoundException('Template', command.templateId);
    }
    return updated;
  }
}
