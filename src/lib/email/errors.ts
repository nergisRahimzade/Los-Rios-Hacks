export class EmailError extends Error {
  /** Resend's HTTP status, or 0 when Resend never answered or the settings are wrong. 429 means try again later. */
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "EmailError";
  }
}
