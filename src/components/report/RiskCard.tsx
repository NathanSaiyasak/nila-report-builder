interface RiskCardProps {
  title: string;
  problem: string;
  solution: string;
  impact: string;
}

export function RiskCard({ title, problem, solution, impact }: RiskCardProps) {
  const problems = problem
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[16px] border border-[#E5E7EB] bg-white shadow-sm">
      <div className="bg-[#EF4B4D] px-[28px] py-[18px]">
        <h3 className="text-[20px] font-bold leading-snug text-white">
          {title || "—"}
        </h3>
      </div>
      <div className="flex flex-1 flex-col gap-[24px] p-[28px]">
        <div>
          <p className="mb-[10px] text-[17px] font-bold text-[#EF4B4D]">
            ปัญหา
          </p>
          {problems.length > 0 ? (
            <ul className="space-y-[8px] text-[16px] leading-relaxed text-[#2B2B2B]">
              {problems.map((item, i) => (
                <li key={i} className="flex gap-[8px]">
                  <span className="shrink-0 text-[#EF4B4D]">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[16px] text-[#6B7280]">—</p>
          )}
        </div>
        <div>
          <p className="mb-[10px] text-[17px] font-bold text-[#008542]">
            แนวทางแก้ไข
          </p>
          <p className="text-[16px] leading-relaxed text-[#2B2B2B]">
            {solution || "—"}
          </p>
        </div>
        <div className="mt-auto border-t border-[#E5E7EB] pt-[24px]">
          <p className="text-[36px] font-bold leading-tight text-[#0869D8]">
            {impact || "—"}
          </p>
        </div>
      </div>
    </div>
  );
}
