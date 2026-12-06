import { DomainEvent } from '@/shared/domain/events/domain-event';

export class TemplateUpdatedEvent extends DomainEvent {
  constructor(
    public readonly templateId: string,
    public readonly code: string,
    public readonly version: number,
  ) {
    super(templateId);
  }

  get eventName(): string {
    return 'template.updated';
  }
}
