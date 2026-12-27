import { useEffect, useRef, useState } from "react";
import { previewPdfFilename } from "../lib/filename";
import type { QueuedImage, RectMm, SizeMm, StudioSettings, ZoomMode } from "../types";
import { SheetView } from "./SheetView";

interface PreviewStageProps {
  paper: SizeMm;
  frame: RectMm;
  image: QueuedImage | null;
  settings: StudioSettings;
  zoom: ZoomMode;
  onZoomChange: (zoom: ZoomMode) => void;
  fits: boolean;
  checkedCount: number;
  queueCount: number;
  onPickFiles: () => void;
}

const ZOOM_OPTIONS: Array<{ id: ZoomMode; label: string }> = [
  { id: "fit", label: "Sığdır" },
  { id: 0.75, label: "75%" },
  { id: 1, label: "100%" },
  { id: 1.25, label: "125%" },
];

export function PreviewStage({
  paper,
  frame,
  image,
  settings,
  zoom,
  onZoomChange,
  fits,
  checkedCount,
  queueCount,
  onPickFiles,
}: PreviewStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState(0.45);
  const [filename, setFilename] = useState(() => previewPdfFilename());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setFilename(previewPdfFilename());
    }, 250);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const node = stageRef.current;
    if (!node) {
      return;
    }

    const update = () => {
      const padding = node.clientWidth < 480 ? 24 : 48;
      const availableWidth = Math.max(96, node.clientWidth - padding);
      const availableHeight = Math.max(96, node.clientHeight - padding);
      const paperWidthPx = (paper.widthMm / 25.4) * 96;
      const paperHeightPx = (paper.heightMm / 25.4) * 96;
      setFitScale(Math.min(availableWidth / paperWidthPx, availableHeight / paperHeightPx, 1));
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [paper.heightMm, paper.widthMm]);

  const scale = zoom === "fit" ? fitScale : zoom;

  return (
    <section className="glass flex min-h-0 flex-1 flex-col overflow-hidden rounded-[22px] sm:rounded-[28px]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold">Canlı sayfa önizlemesi</p>
          <p className="truncate text-xs text-[var(--muted)]">
            Dosya adı: {filename}
            {queueCount > 0 ? ` · ${checkedCount}/${queueCount} seçili, aynı ayarlar` : ""}
          </p>
        </div>
        <div className="flex max-w-full overflow-x-auto rounded-full bg-black/5 p-1 dark:bg-white/8">
          {ZOOM_OPTIONS.map((option) => (
            <button
              key={String(option.id)}
              type="button"
              className={`pressable min-h-9 shrink-0 rounded-full px-2.5 py-1.5 text-xs font-medium sm:px-3 ${
                zoom === option.id ? "bg-[var(--accent)] text-white" : "text-[var(--muted)]"
              }`}
              onClick={() => onZoomChange(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {!fits ? (
        <div className="mx-3 mt-3 rounded-2xl bg-[color-mix(in_srgb,var(--danger)_16%,transparent)] px-3 py-2 text-sm text-[var(--danger)] sm:mx-4">
          Kesim çerçevesi seçilen kağıda sığmıyor. Ölçüleri küçültün veya kağıdı büyütün.
        </div>
      ) : null}

      {!image ? (
        <div className="mx-3 mt-3 hidden flex-col items-center gap-3 rounded-[20px] bg-black/4 px-4 py-4 text-center dark:bg-white/5 sm:mx-4 md:flex">
          <p className="text-sm font-medium">Başlamak için bir görsel seçin</p>
          <button
            type="button"
            className="pressable min-h-12 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white"
            onClick={onPickFiles}
          >
            Dosya seç
          </button>
        </div>
      ) : null}

      <div
        ref={stageRef}
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-auto p-3 sm:p-6"
      >
        <div
          style={{
            width: `${(paper.widthMm / 25.4) * 96 * scale}px`,
            height: `${(paper.heightMm / 25.4) * 96 * scale}px`,
          }}
        >
          <div
            style={{
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
          >
            <SheetView
              paper={paper}
              frame={frame}
              image={image}
              settings={settings}
              showGuides
            />
          </div>
        </div>
      </div>
    </section>
  );
}
