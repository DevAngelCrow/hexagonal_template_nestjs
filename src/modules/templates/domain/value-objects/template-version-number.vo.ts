import { InvalidValueObjectException } from '@/shared/domain/exceptions/invalid-value-object.exception';
import { Validator } from '@/shared/domain/validator/validator-value-object';

export class TemplateVersionNumber {
  private readonly _value: number;

  constructor(value: number) {
    this._value = Validator.of(
      value,
      (msg) => new InvalidValueObjectException('TemplateVersionNumber', msg),
    )
      .number('El número de versión debe ser un número')
      .positiveInteger('El número de versión debe ser un entero positivo')
      .getValue();
  }

  public value(): number {
    return this._value;
  }
}
