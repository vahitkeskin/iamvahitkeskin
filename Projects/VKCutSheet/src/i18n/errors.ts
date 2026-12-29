import type { Messages } from "./messages";

export type Message = (t: Messages) => string;

export class AppError extends Error {
  readonly text: Message;

  constructor(text: Message) {
    super("AppError");
    this.text = text;
  }
}

export function errorMessage(cause: unknown, fallback: Message): Message {
  return cause instanceof AppError ? cause.text : fallback;
}
