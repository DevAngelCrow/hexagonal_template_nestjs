import { InvalidValueObjectException } from '@/shared/domain/exceptions/invalid-value-object.exception';
import { Validator } from '@/shared/domain/validator/validator-value-object';

export class TemplateId {
  private readonly _value: string;

  constructor(value: string) {
    this._value = Validator.of(
      value,
      (msg) => new InvalidValueObjectException('TemplateId', msg),
    )
      .required('El ID de la plantilla es obligatorio')
      .string('El ID de la plantilla debe ser una cadena')
      .uuid('El ID de la plantilla debe tener formato UUID válido')
      .getValue();
  }

  public value(): string {
    return this._value;
  }

  public equals(other: TemplateId): boolean {
    return this._value === other._value;
  }
}
