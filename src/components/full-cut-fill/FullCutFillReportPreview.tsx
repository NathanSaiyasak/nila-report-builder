"use client";

/**
 * Read-only continuous semantic preview for a saved Full Cut & Fill report.
 * Not an A4/page renderer — page markers remain visible; no print/PDF/assets.
 */

import {
  FactRow,
  FullCutFillComponentView,
  FullCutFillSectionView,
  componentsForSection,
} from "@/components/full-cut-fill/FullCutFillComponentBlocks";
import { formatOptionalNumberWithUnit } from "@/lib/full-cut-fill/format";
import type {
  FullCutFillComponent,
  FullCutFillFacts,
  FullCutFillReportData,
  FullCutFillSection,
} from "@/lib/full-cut-fill/types";
import type { FullCutFillSavedReport } from "@/lib/report-service";
import Link from "next/link";
import { getFullCutFillEditPath } from "@/lib/report-routes";

export function FullCutFillReportPreview({
  report,
}: {
  report: FullCutFillSavedReport;
}) {
  const { data } = report;
  const { project } = data.facts;
  const title =
    project.reportTitle.trim() || "Untitled Full Cut & Fill Report";
  const highway = project.highwayNumber.trim();
  const route = project.routeName.trim();
  const metaLine =
    [highway, route].filter(Boolean).join(" — ") || "No route details yet";
  const visibleSections = data.sections.filter(
    (section) => section.visible !== false,
  );
  const statusCopy = {
    draft: {
      label: "Draft",
      className: "bg-[#F3F4F6] text-[#6B7280]",
    },
    ready: {
      label: "Ready",
      className: "bg-[#ECFDF5] text-[#008542]",
    },
    exported: {
      label: "Exported",
      className: "bg-[#EEF4FB] text-[#1B4F8A]",
    },
    needs_review: {
      label: "Needs review",
      className: "bg-[#FFF7ED] text-[#C2410C]",
    },
  }[report.status];

  return (
    <div className="min-h-screen bg-[#F3F4F6]">
      <header className="border-b border-[#E5E7EB] bg-white px-6 py-4">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#0557B8]">
              Full Cut & Fill Preview
            </p>
            <h1 className="break-words text-lg font-bold text-[#2B2B2B]">
              {title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[#6B7280]">
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-semibold ${statusCopy.className}`}
              >
                {statusCopy.label}
              </span>
              <span className="break-words">{metaLine}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboard"
              className="rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-semibold text-[#2B2B2B] hover:bg-[#F3F4F6]"
            >
              Back to Dashboard
            </Link>
            <Link
              href={getFullCutFillEditPath(report.id)}
              className="rounded-xl bg-[#0869D8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0557B8]"
            >
              Edit report
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-6 py-10">
        <div className="rounded-xl border border-dashed border-[#D1D5DB] bg-white p-4 text-sm text-[#6B7280]">
          Continuous semantic preview of the saved report body. Use the default
          A4 preview route for page composition.
        </div>

        <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-[#2B2B2B]">
            Project identification
          </h2>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <FactRow
              label="Project name"
              value={project.projectName.trim() || "—"}
            />
            <FactRow label="Province" value={project.province.trim() || "—"} />
            <FactRow
              label="Prepared by"
              value={project.preparedBy.trim() || "—"}
            />
            <FactRow
              label="Total survey distance"
              value={formatOptionalNumberWithUnit(
                project.totalDistanceKm,
                "km",
              )}
            />
            <FactRow
              label="Survey date"
              value={project.surveyDate.trim() || "—"}
            />
            <FactRow
              label="Survey date range"
              value={project.surveyDateRange.trim() || "—"}
            />
          </dl>
          {data.facts.surveySegments.length > 0 ? (
            <div className="mt-5 space-y-2">
              <h3 className="text-sm font-bold text-[#2B2B2B]">
                Survey segments
              </h3>
              {data.facts.surveySegments.map((segment) => (
                <div
                  key={segment.id}
                  className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2 text-sm"
                >
                  <p className="break-words font-semibold text-[#2B2B2B]">
                    {segment.label.trim() || "Untitled segment"}
                  </p>
                  <p className="mt-1 break-words text-[#6B7280]">
                    {segment.startStation.trim() || "—"} →{" "}
                    {segment.endStation.trim() || "—"} ·{" "}
                    {formatOptionalNumberWithUnit(segment.distanceKm, "km")}
                  </p>
                </div>
              ))}
            </div>
          ) : null}
        </section>

        {visibleSections.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D1D5DB] bg-white px-6 py-10 text-center shadow-sm">
            <p className="text-sm font-medium text-[#2B2B2B]">
              No visible sections in this report.
            </p>
            <p className="mt-1 text-sm text-[#6B7280]">
              Hidden sections remain in the saved data but are not shown in
              preview.
            </p>
          </div>
        ) : (
          visibleSections.map((section) => (
            <FullCutFillSectionView
              key={section.id}
              section={section}
              data={data}
            />
          ))
        )}
      </main>
    </div>
  );
}

export function FullCutFillComponentRenderer({
  component,
  facts,
}: {
  component: FullCutFillComponent;
  facts: FullCutFillFacts;
}) {
  if (component.visible === false) return null;
  return <FullCutFillComponentView component={component} facts={facts} />;
}

export function FullCutFillSectionRenderer({
  section,
  data,
}: {
  section: FullCutFillSection;
  data: FullCutFillReportData;
}) {
  if (section.visible === false) return null;
  return <FullCutFillSectionView section={section} data={data} />;
}

export { componentsForSection };
