/**
 * Full Cut & Fill figure asset resolution, readiness, and upload (Checkpoint 2I).
 *
 * - Deterministic, side-effect-free reference resolution (no fetching).
 * - Bounded image-settle helper for the A4 measurement readiness gate.
 * - Narrow Supabase upload adapter for figure data URLs. Never routes through
 *   the Pre-Analysis `uploadReportAssets` merge/enrich contract.
 *
 * Uses the existing `FigureContent` schema unchanged.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { REPORT_ASSETS_BUCKET } from "@/lib/supabase/config";
import type {
  FigureContent,
  FullCutFillComponent,
  FullCutFillReportData,
} from "./types";

/* ------------------------------------------------------------- resolution */

export type ResolvedFigureAsset =
  | {
      status: "ready";
      src: string;
      alt: string;
      sourceKind: "url" | "storagePath" | "dataUrl";
    }
  | { status: "missing"; reason: string }
  | { status: "invalid"; reason: string };

export interface FigureAssetResolverOptions {
  /**
   * Origin treated as same-origin for http(s) URLs.
   * Defaults to `window.location.origin` on the client, otherwise null.
   */
  currentOrigin?: string | null;
  /**
   * Public URL prefix of the `report-assets` bucket. Defaults to the prefix
   * derived from NEXT_PUBLIC_SUPABASE_URL (same shape `getPublicUrl` returns).
   */
  supabasePublicPrefix?: string | null;
  /** Maps a safe storage path to a durable public URL; null when unavailable. */
  publicUrlForPath?: (storagePath: string) => string | null;
}

/** Accepted raster image MIME types (matches the existing upload validator). */
const ALLOWED_FIGURE_DATA_URL = /^data:image\/(png|jpeg|webp);base64,/i;

/** Accepted image file extensions for URL / storage-path references. */
const ALLOWED_IMAGE_EXTENSION = /\.(png|jpe?g|webp)$/i;

/**
 * Public prefix for the report-assets bucket, matching the URL shape produced
 * by `supabase.storage.from(bucket).getPublicUrl(path)`.
 */
export function supabaseReportAssetsPublicPrefix(): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  return `${base.replace(/\/+$/, "")}/storage/v1/object/public/${REPORT_ASSETS_BUCKET}/`;
}

export function publicUrlForReportAssetPath(storagePath: string): string | null {
  const prefix = supabaseReportAssetsPublicPrefix();
  if (!prefix) return null;
  return (
    prefix + storagePath.split("/").map(encodeURIComponent).join("/")
  );
}

/**
 * Safe relative Storage path following the established user/report-owned
 * convention: at least `userId/reportId/...`, no traversal, no scheme, and an
 * allowed raster-image extension.
 */
export function isSafeFigureStoragePath(path: string): boolean {
  if (!path) return false;
  if (path.startsWith("/") || path.startsWith("data:")) return false;
  if (path.includes("..") || path.includes("\\") || path.includes("://")) {
    return false;
  }
  const segments = path.split("/");
  if (segments.length < 2) return false;
  if (segments.some((segment) => segment.trim().length === 0)) return false;
  return ALLOWED_IMAGE_EXTENSION.test(path);
}

function resolveHttpUrl(
  raw: string,
  currentOrigin: string | null,
  supabasePublicPrefix: string | null,
): { ok: true; src: string } | { ok: false; reason: string } {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return { ok: false, reason: "Malformed URL." };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, reason: `Unsupported URL scheme "${parsed.protocol}".` };
  }
  if (!ALLOWED_IMAGE_EXTENSION.test(parsed.pathname)) {
    return {
      ok: false,
      reason: "URL does not reference a supported PNG, JPEG, or WebP image.",
    };
  }
  const sameOrigin = Boolean(currentOrigin) && parsed.origin === currentOrigin;
  const allowedStorageHost =
    Boolean(supabasePublicPrefix) &&
    parsed.href.startsWith(supabasePublicPrefix as string);
  if (!sameOrigin && !allowedStorageHost) {
    return {
      ok: false,
      reason: "Image host is not the configured report-assets storage.",
    };
  }
  return { ok: true, src: parsed.href };
}

/**
 * Deterministic figure reference resolution. Never fetches. Never mutates.
 *
 * Priority: usable `url` (data URL or allowed http(s)) → safe `storagePath`
 * via the public bucket prefix → `invalid` when references exist but none is
 * usable (including `assetId`-only figures) → `missing` when no reference.
 */
export function resolveFigureAsset(
  content: FigureContent,
  options?: FigureAssetResolverOptions,
): ResolvedFigureAsset {
  const url = content.url.trim();
  const storagePath = content.storagePath.trim();
  const assetId = content.assetId.trim();
  const alt = content.alt;

  const currentOrigin =
    options?.currentOrigin !== undefined
      ? options.currentOrigin
      : typeof window !== "undefined"
        ? window.location.origin
        : null;
  const supabasePublicPrefix =
    options?.supabasePublicPrefix !== undefined
      ? options.supabasePublicPrefix
      : supabaseReportAssetsPublicPrefix();
  const publicUrlForPath =
    options?.publicUrlForPath ??
    ((path: string) =>
      supabasePublicPrefix
        ? supabasePublicPrefix +
          path.split("/").map(encodeURIComponent).join("/")
        : null);

  let firstFailure: string | null = null;

  if (url) {
    if (url.startsWith("data:")) {
      if (ALLOWED_FIGURE_DATA_URL.test(url)) {
        return { status: "ready", src: url, alt, sourceKind: "dataUrl" };
      }
      firstFailure = "Data URL is not a supported PNG, JPEG, or WebP image.";
    } else {
      const resolved = resolveHttpUrl(url, currentOrigin, supabasePublicPrefix);
      if (resolved.ok) {
        return { status: "ready", src: resolved.src, alt, sourceKind: "url" };
      }
      firstFailure = resolved.reason;
    }
  }

  if (storagePath) {
    if (isSafeFigureStoragePath(storagePath)) {
      const src = publicUrlForPath(storagePath);
      if (src) {
        return { status: "ready", src, alt, sourceKind: "storagePath" };
      }
      firstFailure ??= "Storage is not configured for public asset URLs.";
    } else {
      firstFailure ??= "Storage path is not a safe report-assets path.";
    }
  }

  if (assetId) {
    // No media-library lookup exists in this version (by design).
    firstFailure ??=
      "Asset ID references cannot be resolved without a URL or storage path.";
  }

  if (firstFailure) {
    return { status: "invalid", reason: firstFailure };
  }
  return { status: "missing", reason: "No image attached." };
}

/* -------------------------------------------------------------- readiness */

/** Per-image settle timeout for the A4 measurement readiness gate. */
export const FIGURE_SETTLE_TIMEOUT_MS = 10_000;

export type FigureImageOutcome = "ready" | "failed";

/**
 * Structural image surface so the settle logic is unit-testable without DOM.
 * `HTMLImageElement` satisfies this shape.
 */
export interface SettleableImage {
  complete: boolean;
  naturalWidth: number;
  decode?: () => Promise<void>;
  addEventListener(type: "load" | "error", listener: () => void): void;
  removeEventListener(type: "load" | "error", listener: () => void): void;
}

export interface FigureSettleHandle {
  promise: Promise<FigureImageOutcome>;
  /** Removes listeners/timers; the promise then resolves as "failed". */
  cancel: () => void;
}

/**
 * Waits for one image to settle: loaded/decoded with real dimensions →
 * "ready"; error, decode rejection without recovery, zero intrinsic width, or
 * timeout → "failed". Always settles; removes its own listeners and timer.
 */
export function waitForFigureImageSettle(
  image: SettleableImage,
  timeoutMs: number = FIGURE_SETTLE_TIMEOUT_MS,
): FigureSettleHandle {
  let settled = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  let resolvePromise: (outcome: FigureImageOutcome) => void;
  const promise = new Promise<FigureImageOutcome>((resolve) => {
    resolvePromise = resolve;
  });

  const evaluate = (): FigureImageOutcome =>
    image.naturalWidth > 0 ? "ready" : "failed";

  const cleanup = () => {
    image.removeEventListener("load", onLoad);
    image.removeEventListener("error", onError);
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const finish = (outcome: FigureImageOutcome) => {
    if (settled) return;
    settled = true;
    cleanup();
    resolvePromise(outcome);
  };

  const onLoad = () => finish(evaluate());
  const onError = () => finish("failed");

  image.addEventListener("load", onLoad);
  image.addEventListener("error", onError);
  timer = setTimeout(() => {
    finish(image.complete ? evaluate() : "failed");
  }, timeoutMs);

  if (image.complete) {
    // Cached (or already-failed) image: evaluate immediately.
    finish(evaluate());
  } else if (typeof image.decode === "function") {
    image.decode().then(
      () => finish(evaluate()),
      () => {
        // Decode rejection: if loading already ended, judge dimensions now;
        // otherwise the load/error events or the timeout settle it.
        if (image.complete) finish(evaluate());
      },
    );
  }

  return {
    promise,
    cancel: () => finish("failed"),
  };
}

/* ----------------------------------------------------------------- upload */

const DATA_URL_MIME = /^data:([a-z0-9/+.-]+);base64,/i;

const MIME_EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

/** True when `value` is a data URL the figure uploader accepts. */
export function isUploadableFigureDataUrl(value: string): boolean {
  return ALLOWED_FIGURE_DATA_URL.test(value.trim());
}

/** Stable report_assets field key for one figure component. */
export function figureAssetFieldKey(componentId: string): string {
  return `figures.${componentId}`;
}

function figureDataUrlToBlob(dataUrl: string): {
  blob: Blob;
  mimeType: string;
  extension: string;
} {
  const match = dataUrl.match(DATA_URL_MIME);
  const mimeType = match?.[1]?.toLowerCase() ?? "";
  const extension = MIME_EXTENSIONS[mimeType];
  if (!extension) {
    throw new Error("Only PNG, JPEG, and WebP figure images can be uploaded.");
  }
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { blob: new Blob([bytes], { type: mimeType }), mimeType, extension };
}

/**
 * Uploads one figure data URL to the established report-assets layout
 * (`userId/reportId/figures.<componentId>.<ext>`), upserts the existing
 * report_assets metadata row, and returns the durable references.
 */
export async function uploadFullCutFillFigureDataUrl(
  supabase: SupabaseClient,
  userId: string,
  reportId: string,
  componentId: string,
  dataUrl: string,
): Promise<{ url: string; storagePath: string }> {
  const { blob, mimeType, extension } = figureDataUrlToBlob(dataUrl);
  const fieldKey = figureAssetFieldKey(componentId);
  const storagePath = `${userId}/${reportId}/${fieldKey}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from(REPORT_ASSETS_BUCKET)
    .upload(storagePath, blob, { contentType: mimeType, upsert: true });
  if (uploadError) {
    throw new Error(uploadError.message);
  }

  const { error: metaError } = await supabase.from("report_assets").upsert(
    {
      report_id: reportId,
      user_id: userId,
      field_key: fieldKey,
      storage_path: storagePath,
      mime_type: mimeType,
    },
    { onConflict: "report_id,field_key" },
  );
  if (metaError) {
    throw new Error(metaError.message);
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(REPORT_ASSETS_BUCKET).getPublicUrl(storagePath);

  return { url: publicUrl, storagePath };
}

/**
 * Converts transient figure data URLs into durable Storage references before
 * a Supabase save. Durable (non-data-URL) references pass through unchanged
 * and are never re-uploaded. Returns a new object; never mutates the input.
 */
export async function uploadFullCutFillFigureAssets(
  supabase: SupabaseClient,
  userId: string,
  reportId: string,
  data: FullCutFillReportData,
): Promise<FullCutFillReportData> {
  let changed = false;
  let facts = data.facts;
  const coverImageUrl = facts.project.coverImageUrl.trim();

  if (isUploadableFigureDataUrl(coverImageUrl)) {
    const uploaded = await uploadFullCutFillFigureDataUrl(
      supabase,
      userId,
      reportId,
      "cover",
      coverImageUrl,
    );
    facts = {
      ...facts,
      project: {
        ...facts.project,
        coverImageUrl: uploaded.url,
        coverImageStoragePath: uploaded.storagePath,
      },
    };
    changed = true;
  }

  const components: FullCutFillComponent[] = await Promise.all(
    data.components.map(async (component) => {
      if (component.type === "figure") {
        const url = component.content.url.trim();
        if (!isUploadableFigureDataUrl(url)) return component;
        const uploaded = await uploadFullCutFillFigureDataUrl(
          supabase,
          userId,
          reportId,
          component.id,
          url,
        );
        changed = true;
        return {
          ...component,
          content: {
            ...component.content,
            url: uploaded.url,
            storagePath: uploaded.storagePath,
          },
        };
      }

      if (component.type === "image_pair") {
        let images = component.content.images;
        const uploadedImages = await Promise.all(
          images.map(async (image, index) => {
            if (!isUploadableFigureDataUrl(image.url)) return image;
            const uploaded = await uploadFullCutFillFigureDataUrl(
              supabase,
              userId,
              reportId,
              `${component.id}-${index + 1}`,
              image.url,
            );
            changed = true;
            return { ...image, url: uploaded.url, storagePath: uploaded.storagePath };
          }),
        );
        images = uploadedImages;
        return images === component.content.images
          ? component
          : { ...component, content: { ...component.content, images } };
      }

      if (component.type === "project_summary") {
        let figures = component.content.figures;
        const uploadedFigures = await Promise.all(
          figures.map(async (item) => {
            if (!isUploadableFigureDataUrl(item.figure.url)) return item;
            const uploaded = await uploadFullCutFillFigureDataUrl(
              supabase,
              userId,
              reportId,
              `${component.id}-${item.id}`,
              item.figure.url,
            );
            changed = true;
            return {
              ...item,
              figure: {
                ...item.figure,
                url: uploaded.url,
                storagePath: uploaded.storagePath,
              },
            };
          }),
        );
        if (
          uploadedFigures.some((item, index) => item !== figures[index])
        ) {
          figures = uploadedFigures;
        }
        return figures === component.content.figures
          ? component
          : { ...component, content: { ...component.content, figures } };
      }

      if (
        component.type === "deliverable_item" &&
        isUploadableFigureDataUrl(component.content.thumbnailUrl)
      ) {
        const uploaded = await uploadFullCutFillFigureDataUrl(
          supabase,
          userId,
          reportId,
          `${component.id}-thumbnail`,
          component.content.thumbnailUrl,
        );
        changed = true;
        return {
          ...component,
          content: {
            ...component.content,
            thumbnailUrl: uploaded.url,
          },
        };
      }

      return component;
    }),
  );

  return changed ? { ...data, facts, components } : data;
}
