import { InvalidValueObjectException } from '@/shared/domain/exceptions/invalid-value-object.exception';
import { Validator } from '@/shared/domain/validator/validator-value-object';

const UPPER_SNAKE_CASE_REGEX = /^[A-Z][A-Z0-9_]{1,79}$/;

export class TemplateCode {
  private readonly _value: string;

  constructor(value: string) {
    const normalized = typeof value === 'string' ? value.trim().toUpperCase() : value;
    this._value = Validator.of(
      normalized,
      (msg) => new InvalidValueObjectException('TemplateCode', msg),
    )
      .required('El código de la plantilla es obligatorio')
      .string('El código de la plantilla debe ser una cadena')
      .minLength(2, 'El código de la plantilla debe tener al menos 2 caracteres')
      .maxLength(80, 'El código de la plantilla no puede exceder 80 caracteres')
      .pattern(
        UPPER_SNAKE_CASE_REGEX,
        'El código de la plantilla debe usar formato UPPER_SNAKE_CASE (letras mayúsculas, números y guion bajo)',
      )
      .getValue();
  }

  public value(): string {
    return this._value;
  }

  public equals(other: TemplateCode): boolean {
    return this._value === other._value;
  }
}
