import type { JsonTransformResult } from "./utils";

export interface JsonFormattingWorkerRequest {
  requestId: number;
  value: string;
}

export interface JsonFormattingWorkerResponse extends JsonFormattingWorkerRequest {
  result:
    | Extract<JsonTransformResult, { ok: true }>
    | { ok: false; code: string; position?: number };
}
