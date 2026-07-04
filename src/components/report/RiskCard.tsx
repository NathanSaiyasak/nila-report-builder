interface RiskCardProps {
  title: string;
  problem: string | string[];
  solution: string;
  result: string;
}

export function RiskCard({ title, problem, solution, result }: RiskCardProps) {
  const problems = Array.isArray(problem) ? problem : [problem];

  return (
    <div className="flex flex-1 flex-col overflow-hidden rounded-[16px] border border-[#E5E7EB] bg-white shadow-sm">
      <div className="bg-[#EF4B4D] px-[24px] py-[16px]">
        <h3 className="text-[18px] font-bold leading-snug text-white">
          {title}
        </h3>
      </div>
      <div className="flex flex-1 flex-col gap-[20px] p-[24px]">
        <div>
          <p className="mb-[8px] text-[16px] font-bold text-[#EF4B4D]">
            ปัญหา
          </p>
          <ul className="space-y-[6px] text-[15px] leading-relaxed text-[#2B2B2B]">
            {problems.map((item, i) => (
              <li key={i} className="flex gap-[8px]">
                <span className="text-[#EF4B4D]">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-[8px] text-[16px] font-bold text-[#008542]">
            แนวทางแก้ไข
          </p>
          <p className="text-[15px] leading-relaxed text-[#2B2B2B]">
            {solution}
          </p>
        </div>
        <div className="mt-auto border-t border-[#E5E7EB] pt-[20px]">
          <p className="text-[32px] font-bold leading-tight text-[#0869D8]">
            {result}
          </p>
        </div>
      </div>
    </div>
  );
}
