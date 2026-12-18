export class SuccessResponseDto<T, TMeta = undefined> {
  statusCode: number;
  data: T;
  declare meta?: TMeta;
  message?: string;
  timestamp: string;

  constructor(
    data: T,
    statusCode: number = 200,
    message?: string,
    meta?: TMeta,
  ) {
    this.statusCode = statusCode;
    this.data = data;
    if (meta !== undefined) {
      this.meta = meta;
    }
    this.message = message;
    this.timestamp = new Date().toISOString();
  }
}
