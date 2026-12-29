import { useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n/I18nProvider";
import { resolvePngPixelSize } from "../lib/png";
import type { QueuedImage, RectMm, SizeMm, StudioSettings, ZoomMode } from "../types";
import { Dimension, dimensionText } from "./Dimension";
import { Icon } from "./Icon";
import { SheetView } from "./SheetView";

interface PreviewStageProps {
  paper: SizeMm;
  frame: RectMm;
  image: QueuedImage | null;
  settings: StudioSettings;
  zoom: ZoomMode;
  onZoomChange: (zoom: ZoomMode) => void;
  fits: boolean;
  queue: QueuedImage[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onPickFiles: () => void;
  onEditSize: () => void;
}

const ZOOM_STEPS: ZoomMode[] = [0.75, 1, 1.25];

function formatCm(mm: number): string {
  return String(Math.round(mm) / 10);
}

export function PreviewStage({
  paper,
  frame,
  image,
  settings,
  zoom,
  onZoomChange,
  fits,
  queue,
  selectedId,
  onSelect,
  onPickFiles,
  onEditSize,
}: PreviewStageProps) {
  const { t, language } = useI18n();
  const rtl = language === "ar";
  const stageRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState(0.45);
  const paperless = settings.outputFormat === "png";
  const pngPixels = resolvePngPixelSize(frame);
  const frameWidth = formatCm(frame.widthMm);
  const frameHeight = formatCm(frame.heightMm);
  const frameLabel = dimensionText(frameWidth, frameHeight, t.cm, rtl);

  useEffect(() => {
    const node = stageRef.current;
    if (!node) {
      return;
    }

    const update = () => {
      const padding = node.clientWidth < 480 ? 28 : 56;
      const availableWidth = Math.max(80, node.clientWidth - padding);
      const availableHeight = Math.max(80, node.clientHeight - padding);
      const paperWidthPx = (paper.widthMm / 25.4) * 96;
      const paperHeightPx = (paper.heightMm / 25.4) * 96;
      setFitScale(
        Math.min(availableWidth / paperWidthPx, availableHeight / paperHeightPx, paperless ? 4 : 1),
      );
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [paperless, paper.heightMm, paper.widthMm]);

  const scale = zoom === "fit" ? fitScale : zoom;
  const zoomIn =
    ZOOM_STEPS.find((step) => typeof step === "number" && step > scale + 0.001) ??
    (zoom !== "fit" && fitScale > scale ? "fit" : undefined);
  const zoomOut = [...ZOOM_STEPS]
    .reverse()
    .find((step) => typeof step === "number" && step < scale - 0.001) ?? (zoom !== "fit" && fitScale < scale ? "fit" : undefined);

  return (
    <section aria-label={t.preview} className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <button
          type="button"
          className="glass-pill flex min-h-9 min-w-0 items-center gap-1.5 px-3 text-xs font-semibold"
          onClick={onEditSize}
          aria-label={t.editSize(frameLabel)}
        >
          <Icon name="ruler" size={14} />
          <span className="truncate">
            <Dimension width={frameWidth} height={frameHeight} unit={t.cm} />
          </span>
          <span className="hidden font-normal text-[var(--muted)] lg:inline">
            ·{" "}
            {paperless ? (
              <Dimension width={pngPixels.width} height={pngPixels.height} unit={t.px} />
            ) : (
              t.paperOf(dimensionText(Math.round(paper.widthMm), Math.round(paper.heightMm), t.mm, rtl))
            )}
          </span>
        </button>
        <div role="group" aria-label={t.zoom} dir="ltr" className="glass-pill flex shrink-0 items-center p-0.5">
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-full text-base font-semibold disabled:opacity-30"
            onClick={() => onZoomChange(zoomOut ?? zoom)}
            disabled={zoomOut === undefined}
            aria-label={t.zoomOut}
          >
            −
          </button>
          <button
            type="button"
            className="min-h-8 min-w-12 rounded-full px-1 text-xs font-semibold tabular-nums"
            onClick={() => onZoomChange("fit")}
            aria-label={t.zoomLevel(Math.round(scale * 100))}
            title={t.zoomFit}
          >
            {t.percent(Math.round(scale * 100))}
          </button>
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-full text-base font-semibold disabled:opacity-30"
            onClick={() => onZoomChange(zoomIn ?? zoom)}
            disabled={zoomIn === undefined}
            aria-label={t.zoomIn}
          >
            +
          </button>
        </div>
      </div>

      {!fits ? (
        <p className="glass-pill shrink-0 rounded-2xl px-4 py-2 text-center text-xs font-medium text-[var(--danger)]">
          {t.doesNotFit}
        </p>
      ) : null}

      <div className="relative min-h-0 flex-1">
        <div ref={stageRef} dir="ltr" className="scroll-soft flex h-full overflow-auto p-3 sm:p-6">
          <div
            className="m-auto shrink-0"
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
              <SheetView paper={paper} frame={frame} image={image} settings={settings} showGuides />
            </div>
          </div>
        </div>

        {!image ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
            <div className="glass empty-card pointer-events-auto flex max-w-64 flex-col items-center gap-2 px-5 py-4 text-center">
              <button type="button" className="text-sm font-semibold" onClick={onPickFiles}>
                {t.startHint}
              </button>
              <p className="hint hidden md:block">{t.dragHint}</p>
              <button type="button" className="btn btn-primary mt-1 hidden md:inline-flex" onClick={onPickFiles}>
                <Icon name="image" size={16} />
                {t.pickFile}
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {queue.length > 1 ? (
        <div className="glass-pill mx-auto flex max-w-full shrink-0 items-center gap-1.5 p-1.5">
          <div className="no-scrollbar flex min-w-0 gap-1.5 overflow-x-auto p-0.5">
            {queue.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`shrink-0 rounded-full p-0.5 transition-opacity ${
                  selectedId === item.id ? "ring-2 ring-[var(--accent)]" : "opacity-70 hover:opacity-100"
                }`}
                onClick={() => onSelect(item.id)}
                aria-label={item.name}
                aria-pressed={selectedId === item.id}
              >
                <img src={item.previewUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
              </button>
            ))}
          </div>
          <button
            type="button"
            className="icon-btn hidden h-10 w-10 md:inline-flex"
            onClick={onPickFiles}
            aria-label={t.addFile}
            title={t.addFile}
          >
            <Icon name="plus" />
          </button>
        </div>
      ) : null}
    </section>
  );
}
