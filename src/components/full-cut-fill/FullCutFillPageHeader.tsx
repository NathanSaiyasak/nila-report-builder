import { NilaLogo } from "@/components/report/NilaLogo";
import type { FullCutFillFacts } from "@/lib/full-cut-fill/types";

export function FullCutFillPageHeader({
  facts,
  pageLabel,
  showPageNumber = true,
}: {
  facts: FullCutFillFacts;
  pageLabel: string;
  showPageNumber?: boolean;
}) {
  const { project } = facts;
  const highway = project.highwayNumber.trim();
  const projectName = project.projectName.trim();
  const route = project.routeName.trim();
  const location = project.province.trim();
  const firstLine = highway
    ? `ทางหลวงหมายเลข ${highway}${projectName ? ` ${projectName}` : ""}`
    : projectName || "รายงานคำนวณปริมาณดินตัด-ดินถม";
  const secondLine = route
    ? `ตอน ${route}`
    : location
      ? location
    : project.reportTitle.trim() || "NILA Cut & Fill Report";

  return (
    <header
      className="flex w-full shrink-0 items-center justify-between gap-6"
      aria-label="NILA report page header"
    >
      <div className="shrink-0">
        <NilaLogo height={31} />
      </div>
      <div className="ml-auto flex min-w-0 items-center">
        <div className="min-w-0 max-w-[112mm] pr-[10px] text-right">
          <p className="truncate text-[9px] font-extrabold leading-[1.25] text-[#3F4145]">
            {firstLine}
          </p>
          <p className="mt-0.5 truncate text-[8px] font-semibold leading-[1.25] text-[#666A70]">
            {secondLine}
          </p>
        </div>
        {showPageNumber ? (
          <div className="flex h-[8mm] min-w-[24px] items-center justify-end border-l border-[#AEB4BB] pl-[10px]">
            <span className="text-[9px] font-semibold text-[#555A60]">
              {pageLabel}
            </span>
          </div>
        ) : null}
      </div>
    </header>
  );
}
