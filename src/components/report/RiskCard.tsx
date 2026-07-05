interface RiskCardProps {
  title: string;
  problem: string;
  solution: string;
  impact: string;
}

const BODY_SECTION_CLASS =
  "flex min-h-0 flex-1 flex-col overflow-hidden border border-[#E5E7EB] bg-white px-[24px] py-[22px]";

export function RiskCard({ title, problem, solution, impact }: RiskCardProps) {
  const problems = problem
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-[2px]">
      <div className="flex min-h-[96px] shrink-0 items-center justify-center rounded-t-[12px] bg-[#EF4B4D] px-[24px] py-[16px] text-center">
        <h3 className="text-[24px] font-bold leading-snug text-white">
          {title || "—"}
        </h3>
      </div>

      <div className={`${BODY_SECTION_CLASS} rounded-none`}>
        <p className="mb-[12px] shrink-0 text-[24px] font-bold text-[#EF4B4D]">
          ปัญหา
        </p>
        {problems.length > 0 ? (
          <ul className="min-h-0 space-y-[10px] text-[22px] leading-relaxed text-[#2B2B2B]">
            {problems.map((item, i) => (
              <li key={i} className="flex gap-[10px]">
                <span className="shrink-0 font-bold text-[#EF4B4D]">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[22px] text-[#6B7280]">—</p>
        )}
      </div>

      <div className={`${BODY_SECTION_CLASS} rounded-none`}>
        <p className="mb-[12px] shrink-0 text-[24px] font-bold text-[#008542]">
          แนวทางแก้ไข
        </p>
        <p className="min-h-0 text-[22px] leading-relaxed text-[#2B2B2B]">
          {solution || "—"}
        </p>
      </div>

      <div
        className={`${BODY_SECTION_CLASS} items-center justify-center rounded-none rounded-b-[12px]`}
      >
        <p className="text-center text-[36px] font-bold leading-tight text-[#0869D8]">
          {impact || "—"}
        </p>
      </div>
    </div>
  );
}
