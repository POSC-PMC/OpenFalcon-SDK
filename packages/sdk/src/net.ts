// SPDX-License-Identifier: MIT
import type { HttpRequestOptions, HttpResponse } from "@openfalcon/types";
import { getNativeModule } from "./native.js";

export async function request<T = string>(opts: HttpRequestOptions): Promise<HttpResponse<T>> {
  const http = getNativeModule("http");
  if (!http?.request) {
    throw new Error("[OpenFalcon SDK] Native 'http' module unavailable");
  }
  const raw: any = await http.request({
    url: opts.url,
    method: opts.method ?? "GET",
    headers: opts.headers ?? {},
    data: opts.data,
    timeout: opts.timeout ?? 15000,
    responseType: opts.responseType ?? "text",
  });
  const status = Number(raw?.status ?? raw?.statusCode ?? 200);
  const rawData = raw?.data ?? raw?.body ?? "";
  let parsed: any = rawData;
  if (opts.responseType === "json" && typeof rawData === "string") {
    parsed = JSON.parse(rawData);
  }
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: (raw?.headers as Record<string, string>) ?? {},
    data: parsed as T,
    rawText: typeof rawData === "string" ? rawData : undefined,
  };
}

export async function fetchJson<T = unknown>(
  url: string,
  init?: Omit<HttpRequestOptions, "url" | "responseType">
): Promise<T> {
  const res = await request<T>({ ...init, url, responseType: "json" });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return res.data;
}
