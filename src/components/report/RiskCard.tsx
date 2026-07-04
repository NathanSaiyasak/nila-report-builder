interface RiskCardProps {
  title: string;
  problem: string;
  solution: string;
  impact: string;
}

export function RiskCard({ title, problem, solution, impact }: RiskCardProps) {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-sm">
      <div className="border-b border-[#EF4B4D]/20 bg-[#EF4B4D]/5 px-4 py-2.5">
        <h3 className="text-sm font-bold text-[#EF4B4D]">{title}</h3>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4 text-xs leading-relaxed">
        <div>
          <p className="mb-1 font-semibold uppercase tracking-wide text-[#6B7280]">
            ปัญหา / Problem
          </p>
          <p className="text-[#2B2B2B]">{problem}</p>
        </div>
        <div>
          <p className="mb-1 font-semibold uppercase tracking-wide text-[#0869D8]">
            แนวทาง / Solution
          </p>
          <p className="text-[#2B2B2B]">{solution}</p>
        </div>
        <div className="mt-auto rounded-lg bg-[#008542]/5 p-3">
          <p className="mb-1 font-semibold uppercase tracking-wide text-[#008542]">
            ผลลัพธ์ / Impact
          </p>
          <p className="font-medium text-[#2B2B2B]">{impact}</p>
        </div>
      </div>
    </div>
  );
}
