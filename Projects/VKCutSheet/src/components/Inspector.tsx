import { useRef, type ReactNode } from "react";
import {
  BORDER_STYLES,
  FILE_FORMATS,
  FIT_MODES,
  FRAME_PRESETS,
  MAX_FRAME_CM,
  MIN_FRAME_CM,
  PAPER_PRESETS,
} from "../constants";
import { useI18n } from "../i18n/I18nProvider";
import { resolveFileFormat, resolveFrameSize } from "../lib/layout";
import { resolvePngPixelSize } from "../lib/png";
import { mmToCm } from "../lib/units";
import type {
  FileFormat,
  FitMode,
  FramePresetId,
  LengthUnit,
  PaperPresetId,
  QueuedImage,
  StudioSettings,
} from "../types";
import { Dimension, dimensionText, ltr } from "./Dimension";
import { Icon } from "./Icon";
import { NumberField } from "./NumberField";

interface InspectorProps {
  settings: StudioSettings;
  onSettingsChange: (patch: Partial<StudioSettings>) => void;
  queue: QueuedImage[];
  selectedId: string | null;
  checkedIds: string[];
  allChecked: boolean;
  busy: boolean;
  onSelect: (id: string) => void;
  onToggleChecked: (id: string) => void;
  onToggleAllChecked: () => void;
  onPickFiles: () => void;
  onRemove: (id: string) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onExportImage: (id: string, format: FileFormat) => void;
  onExportCheckedFiles: () => void;
  className?: string;
}

function Section({
  id,
  title,
  action,
  className,
  children,
}: {
  id?: string;
  title: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={`shrink-0 space-y-2 ${className ?? ""}`}>
      <div className="flex min-h-5 items-center justify-between gap-2">
        <h2 className="section-title">{title}</h2>
        {action}
      </div>
      <div className="card space-y-3">{children}</div>
    </section>
  );
}

function Labeled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0 space-y-1">
      <span className="hint block px-0.5">{label}</span>
      {children}
    </label>
  );
}

export function Inspector({
  settings,
  onSettingsChange,
  queue,
  selectedId,
  checkedIds,
  allChecked,
  busy,
  onSelect,
  onToggleChecked,
  onToggleAllChecked,
  onPickFiles,
  onRemove,
  onReorder,
  onExportImage,
  onExportCheckedFiles,
  className,
}: InspectorProps) {
  const { t, language } = useI18n();
  const rtl = language === "ar";
  const fitLabels: Record<FitMode, { label: string; hint: string }> = {
    fill: { label: t.fitFill, hint: t.fitFillHint },
    cover: { label: t.fitCover, hint: t.fitCoverHint },
    contain: { label: t.fitContain, hint: t.fitContainHint },
  };
  const checkedCount = checkedIds.length;
  const paperless = settings.outputFormat === "png";
  const fileFormat = resolveFileFormat(settings);
  const formatLabel = FILE_FORMATS[fileFormat];
  const downloadFormats: FileFormat[] = paperless ? ["png", "pdf"] : ["pdf"];
  const frameSize = resolveFrameSize(settings);
  const pngPixels = resolvePngPixelSize(frameSize);
  const frameWidthCm =
    settings.framePreset === "custom" ? settings.customFrameWidthCm : mmToCm(frameSize.widthMm);
  const frameHeightCm =
    settings.framePreset === "custom" ? settings.customFrameHeightCm : mmToCm(frameSize.heightMm);
  const setCustomFrame = (widthCm: number, heightCm: number) => {
    onSettingsChange({ framePreset: "custom", customFrameWidthCm: widthCm, customFrameHeightCm: heightCm });
  };
  const dragIndex = useRef<number | null>(null);
  const multiple = queue.length > 1;

  return (
    <aside
      className={`glass scroll-soft flex w-full flex-col gap-5 overflow-y-auto p-3 md:h-full md:w-[300px] md:shrink-0 lg:w-[340px] lg:p-4 ${className ?? ""}`}
    >
      <Section
        title={queue.length > 0 ? `${t.images} · ${ltr(`${checkedCount}/${queue.length}`, rtl)}` : t.images}
        className={queue.length === 0 ? "md:hidden" : ""}
        action={
          multiple ? (
            <button
              type="button"
              className="px-1 text-xs font-semibold text-[var(--accent)]"
              onClick={onToggleAllChecked}
            >
              {allChecked ? t.clearSelection : t.selectAll}
            </button>
          ) : null
        }
      >
        {queue.length === 0 ? (
          <button
            type="button"
            className="flex w-full flex-col items-center gap-1.5 rounded-2xl border border-dashed border-[var(--fill-strong)] px-3 py-5 text-center transition-colors hover:bg-[var(--accent-soft)]"
            onClick={onPickFiles}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
              <Icon name="image" size={20} />
            </span>
            <span className="text-sm font-semibold">{t.pickFile}</span>
            <span className="hint">{t.pickHint}</span>
          </button>
        ) : (
          <>
            <ul className="space-y-2">
              {queue.map((item, index) => {
                const checked = checkedIds.includes(item.id);
                const active = selectedId === item.id;
                return (
                  <li
                    key={item.id}
                    draggable
                    onDragStart={() => {
                      dragIndex.current = index;
                    }}
                    onDragOver={(event) => {
                      if (dragIndex.current !== null) {
                        event.preventDefault();
                      }
                    }}
                    onDrop={() => {
                      if (dragIndex.current !== null) {
                        onReorder(dragIndex.current, index);
                      }
                      dragIndex.current = null;
                    }}
                    onDragEnd={() => {
                      dragIndex.current = null;
                    }}
                    className={`rounded-2xl p-2 transition-colors ${
                      active ? "bg-[var(--accent-soft)]" : "bg-[var(--fill)]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        className="check"
                        checked={checked}
                        onChange={() => onToggleChecked(item.id)}
                        aria-label={t.selectImage(item.name)}
                      />
                      <button
                        type="button"
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-start"
                        onClick={() => onSelect(item.id)}
                      >
                        <img
                          src={item.previewUrl}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded-xl object-cover"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">
                            <bdi>{item.name}</bdi>
                          </span>
                          <span className="hint block">
                            <Dimension width={item.width} height={item.height} unit={t.px} />
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        className="icon-btn icon-btn-ghost icon-btn-danger"
                        onClick={() => onRemove(item.id)}
                        aria-label={t.removeImage(item.name)}
                        title={t.remove}
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </div>
                    <div className="mt-2 flex items-center gap-1.5 ps-8">
                      {downloadFormats.map((format) => (
                        <button
                          key={format}
                          type="button"
                          className="chip"
                          onClick={() => onExportImage(item.id, format)}
                          disabled={busy}
                          aria-label={t.downloadImage(item.name, FILE_FORMATS[format])}
                        >
                          <Icon name="download" size={13} />
                          {FILE_FORMATS[format]}
                        </button>
                      ))}
                      {multiple ? (
                        <span className="ms-auto flex">
                          <button
                            type="button"
                            className="icon-btn icon-btn-ghost h-8 w-8"
                            onClick={() => onReorder(index, index - 1)}
                            disabled={index === 0}
                            aria-label={t.moveImageUp(item.name)}
                            title={t.moveUp}
                          >
                            <Icon name="up" size={16} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn-ghost h-8 w-8"
                            onClick={() => onReorder(index, index + 1)}
                            disabled={index === queue.length - 1}
                            aria-label={t.moveImageDown(item.name)}
                            title={t.moveDown}
                          >
                            <Icon name="down" size={16} />
                          </button>
                        </span>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
            <button type="button" className="btn btn-tinted w-full" onClick={onPickFiles}>
              <Icon name="plus" size={16} />
              {t.addFile}
            </button>
            {multiple ? (
              <div className="space-y-2 border-t border-[var(--line)] pt-3">
                {paperless ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm">{t.batchDownload}</span>
                    <div role="group" aria-label={t.batchType} className="segmented w-32">
                      {downloadFormats.map((format) => (
                        <button
                          key={format}
                          type="button"
                          className="min-h-7 text-xs"
                          aria-pressed={fileFormat === format}
                          disabled={busy}
                          onClick={() => onSettingsChange({ paperlessFormat: format })}
                        >
                          {FILE_FORMATS[format]}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
                <button
                  type="button"
                  className="btn w-full whitespace-normal text-center text-[13px]"
                  onClick={onExportCheckedFiles}
                  disabled={busy || checkedCount === 0}
                >
                  <Icon name="download" size={15} />
                  {t.downloadEach(formatLabel)}
                </button>
              </div>
            ) : null}
          </>
        )}
      </Section>

      {paperless ? null : (
        <Section title={t.paper}>
          <select
            className="field"
            aria-label={t.paperSize}
            value={settings.paperPreset}
            onChange={(event) => onSettingsChange({ paperPreset: event.target.value as PaperPresetId })}
          >
            {Object.entries(PAPER_PRESETS).map(([id, preset]) => (
              <option key={id} value={id}>
                {`${ltr(preset.label, rtl)} (${
                  id === "letter"
                    ? dimensionText(8.5, 11, t.inch, rtl)
                    : dimensionText(preset.widthMm, preset.heightMm, t.mm, rtl)
                })`}
              </option>
            ))}
            <option value="custom">{t.customPaper}</option>
          </select>
          {settings.paperPreset === "custom" ? (
            <div className="grid grid-cols-[76px_1fr_1fr] items-end gap-2">
              <Labeled label={t.unit}>
                <select
                  className="field"
                  value={settings.customPaperUnit}
                  onChange={(event) =>
                    onSettingsChange({ customPaperUnit: event.target.value as LengthUnit })
                  }
                >
                  <option value="mm">{t.mm}</option>
                  <option value="cm">{t.cm}</option>
                </select>
              </Labeled>
              <Labeled label={t.width}>
                <NumberField
                  min={1}
                  value={settings.customPaperWidth}
                  onChange={(next) => onSettingsChange({ customPaperWidth: next })}
                  label={t.paperWidth}
                />
              </Labeled>
              <Labeled label={t.height}>
                <NumberField
                  min={1}
                  value={settings.customPaperHeight}
                  onChange={(next) => onSettingsChange({ customPaperHeight: next })}
                  label={t.paperHeight}
                />
              </Labeled>
            </div>
          ) : null}
        </Section>
      )}

      <Section id="frame-size" title={paperless ? t.paperlessSize : t.cutSize}>
        <div role="group" aria-label={t.presets} className="grid grid-cols-4 gap-1.5">
          {(Object.keys(FRAME_PRESETS) as Array<Exclude<FramePresetId, "custom">>).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={settings.framePreset === id}
              className={`chip px-1 text-[11px] ${settings.framePreset === id ? "chip-active" : ""}`}
              onClick={() => onSettingsChange({ framePreset: id })}
            >
              <Dimension width={FRAME_PRESETS[id].widthCm} height={FRAME_PRESETS[id].heightCm} />
            </button>
          ))}
          <button
            type="button"
            aria-pressed={settings.framePreset === "custom"}
            className={`chip col-span-2 px-1 text-[11px] ${settings.framePreset === "custom" ? "chip-active" : ""}`}
            onClick={() => setCustomFrame(frameWidthCm, frameHeightCm)}
          >
            {t.custom}
          </button>
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
          <Labeled label={t.widthCm}>
            <NumberField
              min={MIN_FRAME_CM}
              max={MAX_FRAME_CM}
              value={frameWidthCm}
              onChange={(next) => setCustomFrame(next, frameHeightCm)}
              label={t.widthCm}
            />
          </Labeled>
          <button
            type="button"
            className="icon-btn mb-[3px]"
            title={t.swap}
            aria-label={t.swap}
            onClick={() => setCustomFrame(frameHeightCm, frameWidthCm)}
          >
            <Icon name="swap" size={16} />
          </button>
          <Labeled label={t.heightCm}>
            <NumberField
              min={MIN_FRAME_CM}
              max={MAX_FRAME_CM}
              value={frameHeightCm}
              onChange={(next) => setCustomFrame(frameWidthCm, next)}
              label={t.heightCm}
            />
          </Labeled>
        </div>
        <p className="hint">
          {paperless ? (
            <>
              <Dimension width={pngPixels.width} height={pngPixels.height} unit={t.px} /> ·{" "}
              <bdi dir="ltr">{Math.round(pngPixels.dpi)} DPI</bdi>
            </>
          ) : (
            t.centered
          )}
        </p>
      </Section>

      <Section title={t.fit}>
        <div role="group" aria-label={t.fit} className="segmented">
          {FIT_MODES.map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={settings.fitMode === mode}
              onClick={() => onSettingsChange({ fitMode: mode })}
              title={fitLabels[mode].hint}
            >
              {fitLabels[mode].label}
            </button>
          ))}
        </div>
        <p className="hint">{fitLabels[settings.fitMode].hint}</p>
      </Section>

      {paperless ? null : (
        <Section title={t.border}>
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>{t.cutLine}</span>
            <input
              type="checkbox"
              role="switch"
              className="switch"
              checked={settings.borderEnabled}
              onChange={(event) => onSettingsChange({ borderEnabled: event.target.checked })}
            />
          </label>

          {settings.borderEnabled ? (
            <div className="space-y-3 border-t border-[var(--line)] pt-3">
              <div role="group" aria-label={t.lineStyle} className="segmented">
                {BORDER_STYLES.map((style) => (
                  <button
                    key={style}
                    type="button"
                    aria-pressed={settings.borderStyle === style}
                    onClick={() => onSettingsChange({ borderStyle: style })}
                  >
                    {t[style]}
                  </button>
                ))}
              </div>
              <label className="block">
                <span className="flex justify-between text-sm">
                  {t.thickness}
                  <span className="text-[var(--muted)]">{settings.borderThicknessPx} {t.px}</span>
                </span>
                <input
                  className="mt-2 w-full"
                  type="range"
                  min={0.5}
                  max={4}
                  step={0.5}
                  value={settings.borderThicknessPx}
                  onChange={(event) =>
                    onSettingsChange({ borderThicknessPx: Number(event.target.value) })
                  }
                />
              </label>
              <label className="flex items-center justify-between text-sm">
                {t.color}
                <input
                  type="color"
                  value={settings.borderColor}
                  onChange={(event) => onSettingsChange({ borderColor: event.target.value })}
                />
              </label>
              <label className="flex items-center justify-between gap-3 text-sm">
                {t.scissors}
                <input
                  type="checkbox"
                  role="switch"
                  className="switch"
                  checked={settings.cornerScissors}
                  onChange={(event) => onSettingsChange({ cornerScissors: event.target.checked })}
                />
              </label>
            </div>
          ) : null}
        </Section>
      )}
    </aside>
  );
}
