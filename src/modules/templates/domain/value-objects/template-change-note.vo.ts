import { InvalidValueObjectException } from '@/shared/domain/exceptions/invalid-value-object.exception';
import { Validator } from '@/shared/domain/validator/validator-value-object';

export class TemplateChangeNote {
  private readonly _value: string | null;

  constructor(value: string | null | undefined) {
    if (value === null || value === undefined || value.trim() === '') {
      this._value = null;
      return;
    }

    this._value = Validator.of(
      value.trim(),
      (msg) => new InvalidValueObjectException('TemplateChangeNote', msg),
    )
      .string('La nota de cambio debe ser una cadena')
      .maxLength(255, 'La nota de cambio no puede exceder 255 caracteres')
      .getValue();
  }

  public value(): string | null {
    return this._value;
  }
}
