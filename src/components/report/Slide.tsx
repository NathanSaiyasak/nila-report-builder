import type { ReactNode } from "react";

interface SlideProps {
  children: ReactNode;
  className?: string;
}

export function Slide({ children, className = "" }: SlideProps) {
  return (
    <section
      className={`report-slide relative mx-auto aspect-video w-full max-w-[960px] overflow-hidden rounded-xl bg-white shadow-lg print:mx-0 print:aspect-auto print:h-screen print:w-screen print:max-w-none print:rounded-none print:shadow-none ${className}`}
    >
      <div className="flex h-full w-full flex-col p-8 print:p-10">{children}</div>
    </section>
  );
}
