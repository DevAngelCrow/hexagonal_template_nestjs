import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CatalogCachePort } from '@/shared/application/ports/catalog-cache.port';
import { EventPublisherPort } from '@/shared/application/ports/event-publisher.port';
import { NotFoundException } from '@/shared/domain/exceptions/not-found.exception';
import { TemplateRepository } from '../../../../domain/repositories/template.repository';
import { TEMPLATES_CACHE_KEYS } from '../../../constants/template-cache.constants';
import { TemplateDto } from '../../../dtos/template.dto';
import { TemplateReadRepository } from '../../../repositories/template-read.repository';
import { UpdateTemplateCommand } from './update-template.command';

@CommandHandler(UpdateTemplateCommand)
export class UpdateTemplateHandler implements ICommandHandler<UpdateTemplateCommand> {
  constructor(
    private readonly templateRepository: TemplateRepository,
    private readonly templateReadRepository: TemplateReadRepository,
    private readonly eventPublisher: EventPublisherPort,
    private readonly cache: CatalogCachePort,
  ) {}

  async execute(command: UpdateTemplateCommand): Promise<TemplateDto> {
    const template = await this.templateRepository.findById(command.id);
    if (!template) {
      throw new NotFoundException('Template', command.id);
    }

    const newVersion = template.customize({
      name: command.payload.name,
      description: command.payload.description,
      subject: command.payload.subject,
      htmlContent: command.payload.html_content,
      designJson: command.payload.design_json ?? null,
      changeNote: command.payload.change_note ?? null,
      createdBy: command.payload.created_by ?? null,
    });

    await this.templateRepository.save(template, newVersion);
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
