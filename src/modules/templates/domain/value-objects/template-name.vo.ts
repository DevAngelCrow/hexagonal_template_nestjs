import { InvalidValueObjectException } from '@/shared/domain/exceptions/invalid-value-object.exception';
import { Validator } from '@/shared/domain/validator/validator-value-object';

export class TemplateName {
  private readonly _value: string;

  constructor(value: string) {
    const normalized = typeof value === 'string' ? value.trim() : value;
    this._value = Validator.of(
      normalized,
      (msg) => new InvalidValueObjectException('TemplateName', msg),
    )
      .required('El nombre de la plantilla es obligatorio')
      .string('El nombre de la plantilla debe ser una cadena')
      .minLength(2, 'El nombre de la plantilla debe tener al menos 2 caracteres')
      .maxLength(150, 'El nombre de la plantilla no puede exceder 150 caracteres')
      .getValue();
  }

  public value(): string {
    return this._value;
  }
}
