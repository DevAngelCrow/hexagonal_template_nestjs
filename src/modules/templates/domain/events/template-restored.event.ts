import { DomainEvent } from '@/shared/domain/events/domain-event';

export class TemplateRestoredEvent extends DomainEvent {
  constructor(
    public readonly templateId: string,
    public readonly code: string,
  ) {
    super(templateId);
  }

  get eventName(): string {
    return 'template.restored';
  }
}
