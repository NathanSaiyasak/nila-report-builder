import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";
import { SLIDE_HEIGHT, SLIDE_WIDTH } from "./report-design";

const SLIDE_SELECTOR = ".report-slide-canvas";
const CAPTURE_PIXEL_RATIO = 1.5;

export function getPdfFilename(reportTitle?: string): string {
  const base = reportTitle?.trim() || "nila-cut-fill-report";
  const safe = base.replace(/[/\\?%*:|"<>]/g, "-").slice(0, 100);
  return safe.toLowerCase().endsWith(".pdf") ? safe : `${safe}.pdf`;
}

async function waitForFonts(): Promise<void> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    await document.fonts.ready;
  }
}

async function waitForImages(container: HTMLElement): Promise<void> {
  const images = Array.from(container.querySelectorAll("img"));
  await Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) {
            resolve();
            return;
          }
          img.onload = () => resolve();
          img.onerror = () => resolve();
        }),
    ),
  );
}

async function captureSlideCanvas(canvas: HTMLElement): Promise<string> {
  const previousTransform = canvas.style.transform;
  const previousTransformOrigin = canvas.style.transformOrigin;

  canvas.style.transform = "none";
  canvas.style.transformOrigin = "top left";

  try {
    await waitForFonts();
    await waitForImages(canvas);

    return await toPng(canvas, {
      width: SLIDE_WIDTH,
      height: SLIDE_HEIGHT,
      pixelRatio: CAPTURE_PIXEL_RATIO,
      cacheBust: true,
      backgroundColor: "#ffffff",
    });
  } finally {
    canvas.style.transform = previousTransform;
    canvas.style.transformOrigin = previousTransformOrigin;
  }
}

export async function exportReportPdf(options?: {
  container?: HTMLElement | null;
  filename?: string;
}): Promise<void> {
  const root =
    options?.container ?? document.getElementById("report-slides");

  if (!root) {
    throw new Error("Report slides container not found.");
  }

  const slides = Array.from(
    root.querySelectorAll<HTMLElement>(SLIDE_SELECTOR),
  );

  if (slides.length === 0) {
    throw new Error("No slide canvases found to export.");
  }

  await waitForFonts();

  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "px",
    format: [SLIDE_WIDTH, SLIDE_HEIGHT],
    compress: true,
  });

  for (let i = 0; i < slides.length; i++) {
    const dataUrl = await captureSlideCanvas(slides[i]);

    if (i > 0) {
      pdf.addPage([SLIDE_WIDTH, SLIDE_HEIGHT], "landscape");
    }

    pdf.addImage(dataUrl, "PNG", 0, 0, SLIDE_WIDTH, SLIDE_HEIGHT);
  }

  pdf.save(options?.filename ?? "nila-cut-fill-report.pdf");
}
