export type GeoFieldErrorCode = "required" | "invalid" | "duplicate";

export interface GeoActionState {
  ok: boolean;
  formError?: "forbidden" | "invalid" | "duplicate";
  fieldErrors?: Record<string, GeoFieldErrorCode>;
  savedId?: string;
  savedIsoCode?: string;
}

export const INITIAL_GEO_ACTION_STATE: GeoActionState = { ok: false };
