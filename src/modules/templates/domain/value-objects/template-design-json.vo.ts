import { InvalidValueObjectException } from '@/shared/domain/exceptions/invalid-value-object.exception';

export class TemplateDesignJson {
  private readonly _value: Record<string, unknown> | null;

  constructor(value: unknown) {
    if (value === null || value === undefined) {
      this._value = null;
      return;
    }

    if (typeof value !== 'object' || Array.isArray(value)) {
      throw new InvalidValueObjectException(
        'TemplateDesignJson',
        'El JSON de diseño debe ser un objeto válido o null',
      );
    }

    const record: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      record[key] = entry;
    }
    this._value = record;
  }

  public value(): Record<string, unknown> | null {
    return this._value;
  }
}
