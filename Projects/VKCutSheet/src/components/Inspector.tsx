import { useRef, useState, type DragEvent, type ReactNode } from "react";
import {
  BORDER_STYLES,
  FIT_MODES,
  FRAME_PRESETS,
  MAX_FRAME_CM,
  MIN_FRAME_CM,
  FILE_FORMATS,
  PAPER_PRESETS,
} from "../constants";
import { resolveFileFormat, resolveFrameSize } from "../lib/layout";
import { resolvePngPixelSize } from "../lib/png";
import { mmToCm } from "../lib/units";
import type {
  BorderStyle,
  FileFormat,
  FitMode,
  FramePresetId,
  LengthUnit,
  PaperPresetId,
  QueuedImage,
  StudioSettings,
} from "../types";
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
  onFiles: (files: File[]) => void;
  onPickFiles: () => void;
  onRemove: (id: string) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onExportImage: (id: string, format: FileFormat) => void;
  onExportCheckedFiles: () => void;
  onExportZip: () => void;
  className?: string;
}

function Section({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="space-y-2 border-b border-[var(--line)] pb-4 last:border-b-0 last:pb-0">
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </section>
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
  onFiles,
  onPickFiles,
  onRemove,
  onReorder,
  onExportImage,
  onExportCheckedFiles,
  onExportZip,
  className,
}: InspectorProps) {
  const checkedCount = checkedIds.length;
  const isPng = settings.outputFormat === "png";
  const fileFormat = resolveFileFormat(settings);
  const formatLabel = FILE_FORMATS[fileFormat];
  const downloadFormats: FileFormat[] = isPng ? ["png", "pdf"] : ["pdf"];
  const frameSize = resolveFrameSize(settings);
  const pngPixels = resolvePngPixelSize(frameSize);
  const frameWidthCm =
    settings.framePreset === "custom" ? settings.customFrameWidthCm : mmToCm(frameSize.widthMm);
  const frameHeightCm =
    settings.framePreset === "custom" ? settings.customFrameHeightCm : mmToCm(frameSize.heightMm);
  const setCustomFrame = (widthCm: number, heightCm: number) => {
    onSettingsChange({ framePreset: "custom", customFrameWidthCm: widthCm, customFrameHeightCm: heightCm });
  };
  const [dragging, setDragging] = useState(false);
  const dragIndex = useRef<number | null>(null);

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    onFiles(Array.from(event.dataTransfer.files));
  };

  return (
    <aside
      className={`flex w-full flex-col gap-4 overflow-auto border-[var(--line)] bg-[var(--panel)] p-3 md:h-full md:w-[320px] md:shrink-0 md:border-r ${className ?? ""}`}
    >
      <Section title="Görseller">
        <div
          className={`border border-dashed px-3 py-4 text-center ${
            dragging ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--line)] bg-[var(--panel-strong)]"
          }`}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <p className="text-sm">Dosya seçin veya görseli buraya bırakın</p>
          <p className="mt-1 text-xs text-[var(--muted)]">PNG, JPG, WEBP, BMP · birden fazla seçilebilir</p>
          <button type="button" className="btn btn-primary mt-3 min-h-12 w-full" onClick={onPickFiles}>
            {queue.length === 0 ? "Dosya seç" : "Dosya ekle"}
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-[var(--muted)]">
              {queue.length} görsel · {checkedCount} seçili
            </p>
            {queue.length > 0 ? (
              <button
                type="button"
                className="text-xs font-semibold"
                onClick={onToggleAllChecked}
              >
                {allChecked ? "Seçimi kaldır" : "Tümünü seç"}
              </button>
            ) : null}
          </div>
          {queue.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">Henüz görsel yok.</p>
          ) : (
            queue.map((item, index) => {
              const checked = checkedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={() => {
                    dragIndex.current = index;
                  }}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={() => {
                    if (dragIndex.current !== null) {
                      onReorder(dragIndex.current, index);
                    }
                    dragIndex.current = null;
                  }}
                  className={`border px-2 py-2 ${
                    selectedId === item.id
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--line)] bg-[var(--panel-strong)]"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[var(--accent)]"
                      checked={checked}
                      onChange={() => onToggleChecked(item.id)}
                      aria-label={`${item.name} seç`}
                    />
                    <button
                      type="button"
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      onClick={() => onSelect(item.id)}
                    >
                      <img src={item.previewUrl} alt="" className="h-10 w-10 shrink-0 object-cover" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{item.name}</span>
                        <span className="text-xs text-[var(--muted)]">
                          {item.width} × {item.height} px
                        </span>
                      </span>
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1 pl-6">
                    {downloadFormats.map((format) => (
                      <button
                        key={format}
                        type="button"
                        className="btn min-h-9 px-2 py-1 text-xs"
                        onClick={() => onExportImage(item.id, format)}
                        disabled={busy}
                        aria-label={`${item.name} ${FILE_FORMATS[format]} indir`}
                      >
                        {FILE_FORMATS[format]}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="btn min-h-9 px-2 py-1 text-xs"
                      onClick={() => onReorder(index, index - 1)}
                      disabled={index === 0}
                    >
                      Yukarı
                    </button>
                    <button
                      type="button"
                      className="btn min-h-9 px-2 py-1 text-xs"
                      onClick={() => onReorder(index, index + 1)}
                      disabled={index === queue.length - 1}
                    >
                      Aşağı
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger min-h-9 px-2 py-1 text-xs"
                      onClick={() => onRemove(item.id)}
                    >
                      Kaldır
                    </button>
                  </div>
                </div>
              );
            })
          )}
          {queue.length > 0 ? (
            <div className="grid grid-cols-1 gap-2">
              {isPng ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-[var(--muted)]">Toplu indirme türü</span>
                  <div role="group" aria-label="Toplu indirme türü" className="flex">
                    {downloadFormats.map((format) => (
                      <button
                        key={format}
                        type="button"
                        aria-pressed={fileFormat === format}
                        disabled={busy}
                        className={`chip min-w-14 first:rounded-l-lg last:rounded-r-lg ${
                          fileFormat === format ? "chip-active" : ""
                        }`}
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
                className="btn btn-primary"
                onClick={onExportCheckedFiles}
                disabled={busy || checkedCount === 0}
              >
                Seçilenleri tek tek {formatLabel} indir
              </button>
              <button
                type="button"
                className="btn"
                onClick={onExportZip}
                disabled={busy || checkedCount === 0}
              >
                Seçilenleri {formatLabel} ZIP indir
              </button>
            </div>
          ) : null}
        </div>
      </Section>

      {isPng ? null : (
        <Section title="Kağıt">
          <select
            className="field"
            aria-label="Kağıt ölçüsü"
            value={settings.paperPreset}
            onChange={(event) => onSettingsChange({ paperPreset: event.target.value as PaperPresetId })}
          >
            {Object.entries(PAPER_PRESETS).map(([id, preset]) => (
              <option key={id} value={id}>
                {preset.label}
              </option>
            ))}
            <option value="custom">Özel (cm/mm)</option>
          </select>
          {settings.paperPreset === "custom" ? (
            <div className="grid grid-cols-[auto_1fr_1fr] items-end gap-2">
              <label className="text-xs text-[var(--muted)]">
                Birim
                <select
                  className="field mt-1"
                  value={settings.customPaperUnit}
                  onChange={(event) =>
                    onSettingsChange({ customPaperUnit: event.target.value as LengthUnit })
                  }
                >
                  <option value="mm">mm</option>
                  <option value="cm">cm</option>
                </select>
              </label>
              <label className="min-w-0 text-xs text-[var(--muted)]">
                Genişlik
                <NumberField
                  className="mt-1"
                  min={1}
                  value={settings.customPaperWidth}
                  onChange={(next) => onSettingsChange({ customPaperWidth: next })}
                  label="Kağıt genişliği"
                />
              </label>
              <label className="min-w-0 text-xs text-[var(--muted)]">
                Yükseklik
                <NumberField
                  className="mt-1"
                  min={1}
                  value={settings.customPaperHeight}
                  onChange={(next) => onSettingsChange({ customPaperHeight: next })}
                  label="Kağıt yüksekliği"
                />
              </label>
            </div>
          ) : null}
        </Section>
      )}

      <Section id="frame-size" title={isPng ? "Kağıtsız ölçü" : "Kesim çerçevesi"}>
        <select
          className="field"
          aria-label={isPng ? "Kağıtsız ölçü" : "Kesim çerçevesi ölçüsü"}
          value={settings.framePreset}
          onChange={(event) => {
            const preset = event.target.value as FramePresetId;
            if (preset === "custom") {
              setCustomFrame(frameWidthCm, frameHeightCm);
            } else {
              onSettingsChange({ framePreset: preset });
            }
          }}
        >
          {Object.entries(FRAME_PRESETS).map(([id, preset]) => (
            <option key={id} value={id}>
              {preset.label}
            </option>
          ))}
          <option value="custom">Özel</option>
        </select>
        <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
          <label className="min-w-0 text-xs text-[var(--muted)]">
            Genişlik (cm)
            <NumberField
              className="mt-1"
              min={MIN_FRAME_CM}
              max={MAX_FRAME_CM}
              value={frameWidthCm}
              onChange={(next) => setCustomFrame(next, frameHeightCm)}
              label="Genişlik (cm)"
            />
          </label>
          <label className="min-w-0 text-xs text-[var(--muted)]">
            Yükseklik (cm)
            <NumberField
              className="mt-1"
              min={MIN_FRAME_CM}
              max={MAX_FRAME_CM}
              value={frameHeightCm}
              onChange={(next) => setCustomFrame(frameWidthCm, next)}
              label="Yükseklik (cm)"
            />
          </label>
          <button
            type="button"
            className="btn"
            title="Genişlik ve yüksekliği değiştir"
            aria-label="Genişlik ve yüksekliği değiştir"
            onClick={() => setCustomFrame(frameHeightCm, frameWidthCm)}
          >
            ⇄
          </button>
        </div>
        {isPng ? (
          <p className="text-xs text-[var(--muted)]">
            Kağıtsız PNG veya PDF · {pngPixels.width} × {pngPixels.height} px · {Math.round(pngPixels.dpi)} DPI
          </p>
        ) : (
          <p className="text-xs text-[var(--muted)]">Çerçeve kağıdın ortasına yerleşir.</p>
        )}
      </Section>

      {isPng ? null : (
        <Section title="Kenarlık">
          <label className="flex items-center justify-between text-sm">
            <span>Kesim çizgisi</span>
            <input
              type="checkbox"
              checked={settings.borderEnabled}
              onChange={(event) => onSettingsChange({ borderEnabled: event.target.checked })}
            />
          </label>

          {settings.borderEnabled ? (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-1">
                {(Object.keys(BORDER_STYLES) as BorderStyle[]).map((style) => (
                  <button
                    key={style}
                    type="button"
                    className={`btn min-h-10 px-1 text-xs ${
                      settings.borderStyle === style ? "btn-primary" : ""
                    }`}
                    onClick={() => onSettingsChange({ borderStyle: style })}
                  >
                    {BORDER_STYLES[style].label}
                  </button>
                ))}
              </div>
              <label className="block text-xs text-[var(--muted)]">
                Kalınlık · {settings.borderThicknessPx}px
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
                Renk
                <input
                  type="color"
                  value={settings.borderColor}
                  onChange={(event) => onSettingsChange({ borderColor: event.target.value })}
                />
              </label>
              <label className="flex items-center justify-between text-sm">
                Köşe makasları
                <input
                  type="checkbox"
                  checked={settings.cornerScissors}
                  onChange={(event) => onSettingsChange({ cornerScissors: event.target.checked })}
                />
              </label>
            </div>
          ) : null}
        </Section>
      )}

      <Section title="Sığdırma">
        <div className="grid grid-cols-3 gap-1">
          {(Object.keys(FIT_MODES) as FitMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              className={`btn min-h-10 px-1 text-xs ${settings.fitMode === mode ? "btn-primary" : ""}`}
              onClick={() => onSettingsChange({ fitMode: mode })}
              title={FIT_MODES[mode].hint}
            >
              {FIT_MODES[mode].label}
            </button>
          ))}
        </div>
        <p className="text-xs text-[var(--muted)]">{FIT_MODES[settings.fitMode].hint}</p>
      </Section>
    </aside>
  );
}
