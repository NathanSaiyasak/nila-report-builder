import type { ReactNode } from "react";

interface SlideProps {
  children: ReactNode;
  className?: string;
  noPadding?: boolean;
}

export function Slide({ children, className = "", noPadding = false }: SlideProps) {
  return (
    <section
      className={`report-slide relative mx-auto aspect-video w-full max-w-[960px] overflow-hidden rounded-xl bg-white shadow-lg print:mx-0 print:aspect-auto print:h-screen print:w-screen print:max-w-none print:rounded-none print:shadow-none ${className}`}
    >
      <div
        className={`flex h-full w-full flex-col ${
          noPadding ? "" : "p-7 print:p-8"
        }`}
      >
        {children}
      </div>
    </section>
  );
}
