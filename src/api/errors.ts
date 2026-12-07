export type ApiErrorType =
  | "network"
  | "auth"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "validation"
  | "server";

interface ValidationIssue {
  loc?: (string | number)[];
  msg?: string;
}

export class ApiError extends Error {
  type: ApiErrorType;
  status: number | null;
  /** The backend's `detail` when it is a string (every status except 422). */
  detail: string | null;
  /** 422 messages keyed by field name (last element of `loc`). */
  fieldErrors: Record<string, string>;

  constructor(
    type: ApiErrorType,
    message: string,
    status: number | null = null,
    detail: string | null = null,
    fieldErrors: Record<string, string> = {}
  ) {
    super(message);
    this.name = "ApiError";
    this.type = type;
    this.status = status;
    this.detail = detail;
    this.fieldErrors = fieldErrors;
  }
}

/** 403 detail for a deactivated account: any login step or signed-in request. */
export const DEACTIVATED_DETAIL = "This account has been deactivated";

/** Thrown after an error was already shown to the user, so callers stay quiet. */
export class HandledError extends Error {
  constructor() {
    super("Already handled");
    this.name = "HandledError";
  }
}

function statusToErrorType(status: number): ApiErrorType {
  if (status === 401) return "auth";
  if (status === 403) return "forbidden";
  if (status === 404) return "not_found";
  if (status === 409) return "conflict";
  if (status === 400 || status === 422) return "validation";
  return "server";
}

/** Pydantic prefixes custom validator messages with "Value error, ". */
function cleanMessage(msg: string): string {
  return msg.replace(/^Value error,\s*/i, "");
}

/** Build an ApiError from a failed response. Handles string and list `detail`. */
export async function errorFromResponse(
  res: Response,
  fallbackMessage: string
): Promise<ApiError> {
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    // Empty or non-JSON body.
  }
  const type = statusToErrorType(res.status);
  // Never show server-error text to users: it may carry internals.
  if (res.status >= 500) return new ApiError(type, USER_MESSAGES.server, res.status, null);
  const rawDetail = (body as { detail?: unknown } | null)?.detail;

  if (typeof rawDetail === "string") {
    return new ApiError(type, rawDetail, res.status, rawDetail);
  }

  if (Array.isArray(rawDetail)) {
    const fieldErrors: Record<string, string> = {};
    let first: string | null = null;
    for (const issue of rawDetail as ValidationIssue[]) {
      if (!issue?.msg) continue;
      const msg = cleanMessage(issue.msg);
      first ??= msg;
      const field = issue.loc?.[issue.loc.length - 1];
      if (typeof field === "string" && field !== "body" && !fieldErrors[field]) {
        fieldErrors[field] = msg;
      }
    }
    return new ApiError(type, first ?? fallbackMessage, res.status, null, fieldErrors);
  }

  return new ApiError(type, fallbackMessage, res.status, null);
}

const USER_MESSAGES: Record<ApiErrorType, string> = {
  network: "Unable to connect. Check your internet connection and try again.",
  auth: "Your session has expired. Please log in again.",
  forbidden: "You don't have access to this.",
  not_found: "We couldn't find what you were looking for.",
  conflict: "This has already been done.",
  validation: "Please check your input and try again.",
  server: "Something went wrong on our end. Please try again later.",
};

export function getUserMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message || USER_MESSAGES[error.type];
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return USER_MESSAGES.server;
}

export function isApiError(error: unknown, status?: number): error is ApiError {
  return error instanceof ApiError && (status === undefined || error.status === status);
}
