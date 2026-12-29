import { useEffect, useRef, useState } from "react";
import type { QueuedImage, RectMm, SizeMm, StudioSettings, ZoomMode } from "../types";
import { resolvePngPixelSize } from "../lib/png";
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
  queue: QueuedImage[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onPickFiles: () => void;
  onEditSize: () => void;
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
  queue,
  selectedId,
  onSelect,
  onPickFiles,
  onEditSize,
}: PreviewStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState(0.45);
  const isPng = settings.outputFormat === "png";
  const pngPixels = resolvePngPixelSize(frame);
  const frameLabel = `${(frame.widthMm / 10).toFixed(1)} × ${(frame.heightMm / 10).toFixed(1)} cm`;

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
      setFitScale(
        Math.min(availableWidth / paperWidthPx, availableHeight / paperHeightPx, isPng ? 4 : 1),
      );
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [isPng, paper.heightMm, paper.widthMm]);

  const scale = zoom === "fit" ? fitScale : zoom;

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--desk)]">
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-[var(--line)] bg-[var(--panel)] px-2 py-1.5 min-[360px]:px-3 sm:gap-2 sm:px-4 sm:py-2">
        <div className="hidden min-w-0 sm:block">
          <p className="text-sm font-semibold">{isPng ? "Kağıtsız önizleme" : "Sayfa önizlemesi"}</p>
          <p className="truncate text-xs text-[var(--muted)]">
            {isPng
              ? `${frameLabel} · ${pngPixels.width} × ${pngPixels.height} px · kağıtsız`
              : `${paper.widthMm.toFixed(0)} × ${paper.heightMm.toFixed(0)} mm kağıt · ${frameLabel} kesim`}
            {queueCount > 0 ? ` · ${checkedCount}/${queueCount} seçili` : ""}
          </p>
        </div>
        <button
          type="button"
          className="chip shrink-0 rounded-lg md:hidden!"
          onClick={onEditSize}
          aria-label={`Ölçüyü değiştir: ${frameLabel}`}
        >
          {frameLabel} ✎
        </button>
        <div className="flex max-w-full overflow-x-auto">
          {ZOOM_OPTIONS.map((option) => (
            <button
              key={String(option.id)}
              type="button"
              className={`chip shrink-0 first:rounded-l-lg last:rounded-r-lg ${
                zoom === option.id ? "chip-active" : ""
              }`}
              onClick={() => onZoomChange(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {!fits ? (
        <div className="border-b border-[var(--line)] bg-[var(--panel)] px-3 py-2 text-sm text-[var(--danger)] sm:px-4">
          Kesim çerçevesi seçilen kağıda sığmıyor. Ölçüleri küçültün veya kağıdı büyütün.
        </div>
      ) : null}

      {!image ? (
        <div className="hidden border-b border-[var(--line)] bg-[var(--panel)] px-3 py-3 text-center md:block">
          <p className="text-sm">Başlamak için dosya seçin.</p>
          <button type="button" className="btn btn-primary mt-2 min-h-12 px-5" onClick={onPickFiles}>
            Dosya seç
          </button>
        </div>
      ) : null}

      {queue.length > 0 ? (
        <div className="flex gap-2 overflow-x-auto border-b border-[var(--line)] bg-[var(--panel)] px-3 py-2">
          {queue.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`shrink-0 border p-0.5 ${
                selectedId === item.id ? "border-[var(--accent)]" : "border-[var(--line)]"
              }`}
              onClick={() => onSelect(item.id)}
              aria-label={item.name}
            >
              <img src={item.previewUrl} alt="" className="h-10 w-10 object-cover" />
            </button>
          ))}
          <button type="button" className="btn min-h-10 shrink-0 px-3 text-xs" onClick={onPickFiles}>
            Ekle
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
