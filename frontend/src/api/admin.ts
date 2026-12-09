import { queryOptions } from "@tanstack/react-query";

import { api } from "./client";
import type { Me } from "./types";

export const meQuery = queryOptions({
  queryKey: ["auth", "me"],
  queryFn: () => api<Me>("/auth/me/"),
  staleTime: 30_000,
});

export const login = (username: string, password: string) =>
  api<Me & { otp_required: boolean; has_device: boolean }>("/auth/login/", {
    method: "POST",
    body: { username, password },
  });
export const verifyOtp = (token: string) =>
  api<Me>("/auth/2fa/verify/", { method: "POST", body: { token } });
export const logout = () => api<{ ok: true }>("/auth/logout/", { method: "POST" });

export type Row = Record<string, unknown> & { id: number };
export interface Paged<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export const adminListQuery = (resource: string, params = "") =>
  queryOptions({
    queryKey: ["admin", resource, params],
    queryFn: () => api<Row[]>(`/admin-api/${resource}/${params ? `?${params}` : ""}`),
  });

/** Serializes a form payload: multipart when a File is present, JSON otherwise. */
export function toBody(values: Record<string, unknown>): FormData | Record<string, unknown> {
  const hasFile = Object.values(values).some((v) => v instanceof File);
  if (!hasFile) return values;
  const fd = new FormData();
  for (const [k, v] of Object.entries(values)) {
    if (v === undefined) continue;
    if (v instanceof File) fd.append(k, v);
    else if (Array.isArray(v)) {
      // M2M ids repeat the key; JSON lists (taglines) are sent as JSON text.
      if (v.every((x) => typeof x === "number")) v.forEach((x) => fd.append(k, String(x)));
      else fd.append(k, JSON.stringify(v));
    } else if (v === null) fd.append(k, "");
    else fd.append(k, String(v));
  }
  return fd;
}

export const saveRow = (resource: string, values: Record<string, unknown>, id?: number) =>
  api<Row>(`/admin-api/${resource}/${id ? `${id}/` : ""}`, {
    method: id ? "PATCH" : "POST",
    body: toBody(values),
  });
export const deleteRow = (resource: string, id: number) =>
  api<void>(`/admin-api/${resource}/${id}/`, { method: "DELETE" });
export const reorderRows = (resource: string, ids: number[]) =>
  api<{ ok: true }>(`/admin-api/${resource}/reorder/`, { method: "POST", body: { ids } });
