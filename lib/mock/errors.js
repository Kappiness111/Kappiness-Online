export class HttpError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.name = "HttpError";
    Object.assign(this, { status, code, fields });
  }
}
