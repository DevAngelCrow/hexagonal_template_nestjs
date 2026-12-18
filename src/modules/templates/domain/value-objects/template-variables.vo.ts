import { InvalidValueObjectException } from '@/shared/domain/exceptions/invalid-value-object.exception';
import { Validator } from '@/shared/domain/validator/validator-value-object';

const VAR_NAME_REGEX = /^[A-Z][A-Z0-9_]{0,79}$/;

export class TemplateVariables {
  private readonly _value: string[];

  constructor(value: unknown) {
    const rawValue = value ?? [];
    Validator.of(
      rawValue,
      (msg) => new InvalidValueObjectException('TemplateVariables', msg),
    ).array('Las variables de plantilla deben ser un arreglo');

    if (!Array.isArray(rawValue)) {
      throw new InvalidValueObjectException(
        'TemplateVariables',
        'Las variables de plantilla deben ser un arreglo',
      );
    }

    const normalizedSet = new Set<string>();
    for (const item of rawValue) {
      const str = Validator.of(
        item,
        (msg) => new InvalidValueObjectException('TemplateVariables', msg),
      )
        .required('Cada variable debe ser una cadena no vacía')
        .string('Cada variable debe ser una cadena')
        .getValue()
        .trim()
        .toUpperCase();

      if (!VAR_NAME_REGEX.test(str)) {
        throw new InvalidValueObjectException(
          'TemplateVariables',
          `La variable "${str}" debe usar formato UPPER_SNAKE_CASE`,
        );
      }
      normalizedSet.add(str);
    }

    this._value = Array.from(normalizedSet);
  }

  public value(): string[] {
    return [...this._value];
  }
}
