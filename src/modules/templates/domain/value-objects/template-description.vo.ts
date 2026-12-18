import { InvalidValueObjectException } from '@/shared/domain/exceptions/invalid-value-object.exception';
import { Validator } from '@/shared/domain/validator/validator-value-object';

export class TemplateDescription {
  private readonly _value: string | null;

  constructor(value: string | null | undefined) {
    if (value === null || value === undefined || value.trim() === '') {
      this._value = null;
      return;
    }

    this._value = Validator.of(
      value.trim(),
      (msg) => new InvalidValueObjectException('TemplateDescription', msg),
    )
      .string('La descripción de la plantilla debe ser una cadena')
      .maxLength(255, 'La descripción de la plantilla no puede exceder 255 caracteres')
      .getValue();
  }

  public value(): string | null {
    return this._value;
  }
}
