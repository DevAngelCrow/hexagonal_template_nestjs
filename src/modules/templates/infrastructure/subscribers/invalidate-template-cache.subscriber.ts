import { Logger } from '@nestjs/common';
import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { CatalogCachePort } from '@/shared/application/ports/catalog-cache.port';
import { TEMPLATES_CACHE_KEYS } from '../../application/constants/template-cache.constants';
import { TemplateRestoredEvent } from '../../domain/events/template-restored.event';
import { TemplateUpdatedEvent } from '../../domain/events/template-updated.event';

type TemplateLifecycleEvent = TemplateUpdatedEvent | TemplateRestoredEvent;

@EventsHandler(TemplateUpdatedEvent, TemplateRestoredEvent)
export class InvalidateTemplateCacheSubscriber
  implements IEventHandler<TemplateLifecycleEvent>
{
  private readonly logger = new Logger(InvalidateTemplateCacheSubscriber.name);

  constructor(private readonly cache: CatalogCachePort) {}

  async handle(event: TemplateLifecycleEvent): Promise<void> {
    try {
      await Promise.all([
        this.cache.invalidate(TEMPLATES_CACHE_KEYS.ALL),
        this.cache.invalidate(TEMPLATES_CACHE_KEYS.resolvedByCode(event.code)),
      ]);
    } catch (error: unknown) {
      this.logger.warn(
        `Error invalidando caché de plantilla ${event.code}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
