import type { ReactNode } from "react";
import { SlideFrame } from "./SlideFrame";

interface SlideProps {
  children: ReactNode;
  className?: string;
  noPadding?: boolean;
}

export function Slide({ children, className = "", noPadding = false }: SlideProps) {
  return (
    <SlideFrame className={className} noPadding={noPadding}>
      {children}
    </SlideFrame>
  );
}
