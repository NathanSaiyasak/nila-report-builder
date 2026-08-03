"use client";

/**
 * Shared Full Cut & Fill figure renderer (Checkpoint 2I).
 *
 * Used by the continuous semantic preview, the hidden A4 measurement tree,
 * and visible measured A4 pages so all three produce identical geometry.
 *
 * Engineering-report image strategy: width-constrained, natural aspect ratio,
 * `object-fit: contain`, never cropped. `displayMode="full"` uses the full
 * component width; `displayMode="contain"` shrinks to natural width within it.
 */

import { useMemo, useState } from "react";
import {
  resolveFigureAsset,
  type FigureImageOutcome,
  type ResolvedFigureAsset,
} from "@/lib/full-cut-fill/figure-assets";
import type { FigureContent } from "@/lib/full-cut-fill/types";
import type { FullCutFillRenderLayout } from "@/components/full-cut-fill/FullCutFillComponentBlocks";

/**
 * Shared A4-only maximum image height. One token used by both the hidden
 * measurement tree and visible measured pages (both render this component in
 * `layout="a4"`), so measured and visible geometry cannot diverge.
 */
export const A4_FIGURE_IMAGE_MAX_HEIGHT = "150mm";

/** Stable measurable height for placeholder/failure states. */
export const FIGURE_FALLBACK_MIN_HEIGHT = "24mm";

/** Runtime image state fed by the A4 readiness gate or the inline loader. */
export type FigureRuntimeOutcome = FigureImageOutcome | "pending";

function FigureMetadata({ content }: { content: FigureContent }) {
  return (
    <>
      {content.caption.trim() ? (
        <figcaption className="mt-2 whitespace-pre-wrap break-words text-sm text-[#2B2B2B]">
          {content.caption}
        </figcaption>
      ) : null}
      {content.credit.trim() ? (
        <p className="mt-1 break-words text-xs text-[#6B7280]">
          Credit: {content.credit}
        </p>
      ) : null}
    </>
  );
}

function FigureTopMetadata({ content }: { content: FigureContent }) {
  const label = content.figureLabel.trim();
  const caption = content.caption.trim();
  const title = label || caption;
  const detail = label && caption ? caption : "";

  if (!title && !detail) return null;

  return (
    <div className="mb-3 text-left">
      {title ? (
        <p className="break-words text-[16px] font-bold leading-tight text-[var(--fcf-accent,#845F2F)]">
          {title}
        </p>
      ) : null}
      {detail ? (
        <p className="mt-1 whitespace-pre-wrap break-words text-xs font-semibold leading-relaxed text-[#2B2B2B]">
          {detail}
        </p>
      ) : null}
    </div>
  );
}

function FigureFallback({
  title,
  detail,
}: {
  title: string;
  detail?: string;
}) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-4 py-4 text-center"
      style={{ minHeight: FIGURE_FALLBACK_MIN_HEIGHT }}
      data-figure-fallback="true"
    >
      <p className="text-xs font-semibold text-[#6B7280]">{title}</p>
      {detail ? (
        <p className="mt-1 break-words text-xs text-[#6B7280]">{detail}</p>
      ) : null}
    </div>
  );
}

/**
 * Deterministic presentational figure. The resolved reference and runtime
 * outcome are inputs so the A4 measurement tree and visible pages can render
 * exactly the same state.
 */
export function FullCutFillFigureView({
  componentId,
  content,
  layout,
  resolved,
  outcome,
  onImageLoad,
  onImageError,
  compactFrame = false,
  compactFrameFlushTop = false,
}: {
  componentId: string;
  content: FigureContent;
  layout: FullCutFillRenderLayout;
  resolved: ResolvedFigureAsset;
  outcome: FigureRuntimeOutcome;
  onImageLoad?: () => void;
  onImageError?: () => void;
  compactFrame?: boolean;
  compactFrameFlushTop?: boolean;
}) {
  const label = content.figureLabel.trim();
  const accessibleName = label || "Figure";
  const authoredAlt = content.alt.trim();
  const captionPlacement = content.captionPlacement ?? "bottom";
  const hasBottomMetadata =
    captionPlacement === "bottom"
      ? Boolean(label || content.caption.trim() || content.credit.trim())
      : Boolean(content.credit.trim());
  const needsBottomPadding =
    captionPlacement === "top_left" || !hasBottomMetadata;
  const framePaddingClass = compactFrame
    ? compactFrameFlushTop
      ? needsBottomPadding
        ? "px-1.5 pb-1.5"
        : "px-1.5"
      : needsBottomPadding
        ? "p-1.5"
        : "px-1.5 pt-1.5"
    : needsBottomPadding
      ? "p-3"
      : "px-3 pt-3";

  let body: React.ReactNode;
  if (resolved.status === "missing") {
    body = <FigureFallback title="No image attached." />;
  } else if (resolved.status === "invalid") {
    body = (
      <FigureFallback title="Invalid image reference." detail={resolved.reason} />
    );
  } else if (outcome === "failed") {
    body = <FigureFallback title="Image failed to load." />;
  } else {
    const isHttp =
      resolved.sourceKind === "url" || resolved.sourceKind === "storagePath";
    const image = (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={resolved.src}
        alt={authoredAlt ? content.alt : ""}
        crossOrigin={isHttp ? "anonymous" : undefined}
        className={
          content.frameHeightMm !== null
            ? "block h-full w-full object-contain"
            : content.displayMode === "contain"
              ? "mx-auto block h-auto w-auto max-w-full object-contain"
              : "block h-auto w-full max-w-full object-contain"
        }
        style={
          content.frameHeightMm !== null
            ? { maxHeight: "none" }
            : layout === "a4"
            ? { maxHeight: A4_FIGURE_IMAGE_MAX_HEIGHT }
            : undefined
        }
        data-figure-img="true"
        data-figure-component-id={componentId}
        onLoad={onImageLoad}
        onError={onImageError}
      />
    );
    body =
      outcome === "pending" ? (
        <div
          className="overflow-hidden rounded"
          style={{ minHeight: FIGURE_FALLBACK_MIN_HEIGHT }}
          data-figure-loading="true"
        >
          {image}
        </div>
      ) : (
        image
      );
  }

  return (
    <figure
      className={`w-full min-w-0 bg-[color-mix(in_srgb,var(--fcf-accent,#374F8D)_16%,white)] ${framePaddingClass}`}
      aria-label={accessibleName}
      data-figure-state={
        resolved.status === "ready" ? outcome : resolved.status
      }
    >
      {captionPlacement === "top_left" ? (
        <FigureTopMetadata content={content} />
      ) : null}
      <div
        className="flex min-h-[24mm] w-full items-center justify-center overflow-hidden bg-white"
        style={
          content.frameHeightMm !== null
            ? { height: `${content.frameHeightMm}mm` }
            : undefined
        }
        data-figure-frame="true"
      >
        {body}
      </div>
      {captionPlacement === "bottom" && label ? (
        <p
          className={`flex items-center justify-center break-words text-center text-sm font-bold text-[#2B2B2B] ${
            compactFrame ? "h-8 leading-5" : "min-h-9"
          }`}
        >
          {label}
        </p>
      ) : null}
      {captionPlacement === "bottom" ? (
        <FigureMetadata content={content} />
      ) : content.credit.trim() ? (
        <p className="mt-2 break-words text-xs text-[#6B7280]">
          Credit: {content.credit}
        </p>
      ) : null}
    </figure>
  );
}

/**
 * Self-settling variant for the continuous preview (and any context without a
 * central readiness gate). Resolves inline and tracks its own load outcome so
 * a single broken image degrades to the textual fallback without blocking
 * anything else.
 */
export function FullCutFillSelfSettlingFigure({
  componentId,
  content,
  layout,
  compactFrame = false,
  compactFrameFlushTop = false,
}: {
  componentId: string;
  content: FigureContent;
  layout: FullCutFillRenderLayout;
  compactFrame?: boolean;
  compactFrameFlushTop?: boolean;
}) {
  const resolved = useMemo(() => resolveFigureAsset(content), [content]);
  const [outcome, setOutcome] = useState<FigureRuntimeOutcome>("pending");

  return (
    <FullCutFillFigureView
      componentId={componentId}
      content={content}
      layout={layout}
      resolved={resolved}
      outcome={resolved.status === "ready" ? outcome : "pending"}
      onImageLoad={() => setOutcome("ready")}
      onImageError={() => setOutcome("failed")}
      compactFrame={compactFrame}
      compactFrameFlushTop={compactFrameFlushTop}
    />
  );
}
