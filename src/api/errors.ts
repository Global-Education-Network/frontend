export type ApiErrorType =
  | "network"
  | "auth"
  | "conflict"
  | "validation"
  | "server";

export class ApiError extends Error {
  type: ApiErrorType;
  status: number | null;
  detail: string | null;

  constructor(
    type: ApiErrorType,
    message: string,
    status: number | null = null,
    detail: string | null = null
  ) {
    super(message);
    this.name = "ApiError";
    this.type = type;
    this.status = status;
    this.detail = detail;
  }
}

const USER_MESSAGES: Record<ApiErrorType, string> = {
  network: "Unable to connect. Check your internet connection and try again.",
  auth: "Your session has expired. Please log in again.",
  conflict: "This action has already been completed.",
  validation: "Please check your input and try again.",
  server: "Something went wrong on our end. Please try again later.",
};

export function getUserMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.detail || USER_MESSAGES[error.type];
  }
  if (error instanceof Error) {
    return error.message;
  }
  return USER_MESSAGES.server;
}
