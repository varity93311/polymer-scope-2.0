export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
    request_id?: string;
  };
};

export class ApiRequestError extends Error {
  readonly code: string;
  readonly details: Record<string, unknown>;
  readonly requestId?: string;
  readonly status: number;

  constructor(input: {
    message: string;
    code: string;
    details?: Record<string, unknown>;
    requestId?: string;
    status: number;
  }) {
    super(input.message);
    this.name = "ApiRequestError";
    this.code = input.code;
    this.details = input.details ?? {};
    this.requestId = input.requestId;
    this.status = input.status;
  }
}

/**
 * Decode the target {data: ...} envelope and the legacy unwrapped response.
 * This is a frontend compatibility adapter; it does not change the API contract.
 */
export async function readApiData<T>(response: Response): Promise<T> {
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const candidate = body as Partial<ApiErrorBody> | null;
    const error = candidate && typeof candidate === "object" ? candidate.error : undefined;
    throw new ApiRequestError({
      message: error?.message ?? `Request failed (${response.status})`,
      code: error?.code ?? "HTTP_ERROR",
      details: error?.details ?? {},
      requestId: error?.request_id,
      status: response.status,
    });
  }

  if (body && typeof body === "object" && "data" in body) {
    return (body as { data: T }).data;
  }

  // Legacy adapter: existing backend currently returns raw arrays/objects.
  return body as T;
}
