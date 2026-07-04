"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { SLIDE_HEIGHT, SLIDE_WIDTH } from "@/lib/report-design";

interface SlideFrameProps {
  children: ReactNode;
  className?: string;
  noPadding?: boolean;
}

export function SlideFrame({
  children,
  className = "",
  noPadding = false,
}: SlideFrameProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);

  const updateScale = useCallback(() => {
    if (!wrapperRef.current) return;
    const width = wrapperRef.current.offsetWidth;
    setScale(width / SLIDE_WIDTH);
  }, []);

  useEffect(() => {
    updateScale();
    const observer = new ResizeObserver(updateScale);
    if (wrapperRef.current) observer.observe(wrapperRef.current);
    window.addEventListener("resize", updateScale);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateScale);
    };
  }, [updateScale]);

  return (
    <section className="report-slide-wrapper mx-auto w-full max-w-[1200px] print:max-w-none">
      <div
        ref={wrapperRef}
        className="report-slide-scaler relative w-full overflow-hidden rounded-xl bg-white shadow-lg print:overflow-visible print:rounded-none print:shadow-none"
        style={{ height: SLIDE_HEIGHT * scale }}
      >
        <div
          className={`report-slide-canvas absolute left-0 top-0 flex flex-col bg-white ${className}`}
          style={{
            width: SLIDE_WIDTH,
            height: SLIDE_HEIGHT,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        >
          <div
            className={`flex h-full w-full flex-col ${
              noPadding ? "" : "p-[56px]"
            }`}
          >
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}
