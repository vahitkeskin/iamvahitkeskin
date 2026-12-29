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
        title={queue.length > 0 ? `Görseller · ${checkedCount}/${queue.length}` : "Görseller"}
        className={queue.length === 0 ? "md:hidden" : ""}
        action={
          multiple ? (
            <button
              type="button"
              className="px-1 text-xs font-semibold text-[var(--accent)]"
              onClick={onToggleAllChecked}
            >
              {allChecked ? "Seçimi kaldır" : "Tümünü seç"}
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
            <span className="text-sm font-semibold">Dosya seç</span>
            <span className="hint">PNG, JPG, WEBP, BMP · sürükleyip bırakabilirsiniz</span>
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
                        aria-label={`${item.name} seç`}
                      />
                      <button
                        type="button"
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                        onClick={() => onSelect(item.id)}
                      >
                        <img
                          src={item.previewUrl}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded-xl object-cover"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">{item.name}</span>
                          <span className="hint block">
                            {item.width} × {item.height} px
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        className="icon-btn icon-btn-ghost icon-btn-danger"
                        onClick={() => onRemove(item.id)}
                        aria-label={`${item.name} kaldır`}
                        title="Kaldır"
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </div>
                    <div className="mt-2 flex items-center gap-1.5 pl-8">
                      {downloadFormats.map((format) => (
                        <button
                          key={format}
                          type="button"
                          className="chip"
                          onClick={() => onExportImage(item.id, format)}
                          disabled={busy}
                          aria-label={`${item.name} ${FILE_FORMATS[format]} indir`}
                        >
                          <Icon name="download" size={13} />
                          {FILE_FORMATS[format]}
                        </button>
                      ))}
                      {multiple ? (
                        <span className="ml-auto flex">
                          <button
                            type="button"
                            className="icon-btn icon-btn-ghost h-8 w-8"
                            onClick={() => onReorder(index, index - 1)}
                            disabled={index === 0}
                            aria-label={`${item.name} yukarı taşı`}
                            title="Yukarı"
                          >
                            <Icon name="up" size={16} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn-ghost h-8 w-8"
                            onClick={() => onReorder(index, index + 1)}
                            disabled={index === queue.length - 1}
                            aria-label={`${item.name} aşağı taşı`}
                            title="Aşağı"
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
              Dosya ekle
            </button>
            {multiple ? (
              <div className="space-y-2 border-t border-[var(--line)] pt-3">
                {paperless ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm">Toplu indirme</span>
                    <div role="group" aria-label="Toplu indirme türü" className="segmented w-32">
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
                  className="btn w-full text-[13px]"
                  onClick={onExportCheckedFiles}
                  disabled={busy || checkedCount === 0}
                >
                  <Icon name="download" size={15} />
                  Seçilenleri tek tek {formatLabel} indir
                </button>
              </div>
            ) : null}
          </>
        )}
      </Section>

      {paperless ? null : (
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
            <div className="grid grid-cols-[76px_1fr_1fr] items-end gap-2">
              <Labeled label="Birim">
                <select
                  className="field"
                  value={settings.customPaperUnit}
                  onChange={(event) =>
                    onSettingsChange({ customPaperUnit: event.target.value as LengthUnit })
                  }
                >
                  <option value="mm">mm</option>
                  <option value="cm">cm</option>
                </select>
              </Labeled>
              <Labeled label="Genişlik">
                <NumberField
                  min={1}
                  value={settings.customPaperWidth}
                  onChange={(next) => onSettingsChange({ customPaperWidth: next })}
                  label="Kağıt genişliği"
                />
              </Labeled>
              <Labeled label="Yükseklik">
                <NumberField
                  min={1}
                  value={settings.customPaperHeight}
                  onChange={(next) => onSettingsChange({ customPaperHeight: next })}
                  label="Kağıt yüksekliği"
                />
              </Labeled>
            </div>
          ) : null}
        </Section>
      )}

      <Section id="frame-size" title={paperless ? "Kağıtsız ölçü" : "Kesim ölçüsü"}>
        <div role="group" aria-label="Hazır ölçüler" className="grid grid-cols-4 gap-1.5">
          {(Object.keys(FRAME_PRESETS) as Array<Exclude<FramePresetId, "custom">>).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={settings.framePreset === id}
              className={`chip px-1 text-[11px] ${settings.framePreset === id ? "chip-active" : ""}`}
              onClick={() => onSettingsChange({ framePreset: id })}
            >
              {FRAME_PRESETS[id].label.replace(" cm", "")}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={settings.framePreset === "custom"}
            className={`chip col-span-2 px-1 text-[11px] ${settings.framePreset === "custom" ? "chip-active" : ""}`}
            onClick={() => setCustomFrame(frameWidthCm, frameHeightCm)}
          >
            Özel
          </button>
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
          <Labeled label="Genişlik (cm)">
            <NumberField
              min={MIN_FRAME_CM}
              max={MAX_FRAME_CM}
              value={frameWidthCm}
              onChange={(next) => setCustomFrame(next, frameHeightCm)}
              label="Genişlik (cm)"
            />
          </Labeled>
          <button
            type="button"
            className="icon-btn mb-[3px]"
            title="Genişlik ve yüksekliği değiştir"
            aria-label="Genişlik ve yüksekliği değiştir"
            onClick={() => setCustomFrame(frameHeightCm, frameWidthCm)}
          >
            <Icon name="swap" size={16} />
          </button>
          <Labeled label="Yükseklik (cm)">
            <NumberField
              min={MIN_FRAME_CM}
              max={MAX_FRAME_CM}
              value={frameHeightCm}
              onChange={(next) => setCustomFrame(frameWidthCm, next)}
              label="Yükseklik (cm)"
            />
          </Labeled>
        </div>
        <p className="hint">
          {paperless
            ? `${pngPixels.width} × ${pngPixels.height} px · ${Math.round(pngPixels.dpi)} DPI`
            : "Görsel kağıdın ortasına yerleşir."}
        </p>
      </Section>

      <Section title="Yerleşim">
        <div role="group" aria-label="Yerleşim" className="segmented">
          {(Object.keys(FIT_MODES) as FitMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={settings.fitMode === mode}
              onClick={() => onSettingsChange({ fitMode: mode })}
              title={FIT_MODES[mode].hint}
            >
              {FIT_MODES[mode].label}
            </button>
          ))}
        </div>
        <p className="hint">{FIT_MODES[settings.fitMode].hint}</p>
      </Section>

      {paperless ? null : (
        <Section title="Kenarlık">
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>Kesim çizgisi</span>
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
              <div role="group" aria-label="Çizgi stili" className="segmented">
                {(Object.keys(BORDER_STYLES) as BorderStyle[]).map((style) => (
                  <button
                    key={style}
                    type="button"
                    aria-pressed={settings.borderStyle === style}
                    onClick={() => onSettingsChange({ borderStyle: style })}
                  >
                    {BORDER_STYLES[style].label}
                  </button>
                ))}
              </div>
              <label className="block">
                <span className="flex justify-between text-sm">
                  Kalınlık
                  <span className="text-[var(--muted)]">{settings.borderThicknessPx} px</span>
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
                Renk
                <input
                  type="color"
                  value={settings.borderColor}
                  onChange={(event) => onSettingsChange({ borderColor: event.target.value })}
                />
              </label>
              <label className="flex items-center justify-between gap-3 text-sm">
                Köşe makasları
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
