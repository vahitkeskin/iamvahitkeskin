import { useRef, useState, type DragEvent, type ReactNode } from "react";
import {
  BORDER_STYLES,
  FIT_MODES,
  FRAME_PRESETS,
  PAPER_PRESETS,
} from "../constants";
import type {
  BorderStyle,
  FitMode,
  FramePresetId,
  LengthUnit,
  PaperPresetId,
  QueuedImage,
  StudioSettings,
} from "../types";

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
  onExportImage: (id: string) => void;
  onExportCheckedPdfs: () => void;
  onExportZip: () => void;
  className?: string;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2 border-b border-[var(--line)] pb-4 last:border-b-0 last:pb-0">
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
  onExportCheckedPdfs,
  onExportZip,
  className,
}: InspectorProps) {
  const checkedCount = checkedIds.length;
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
                    <button
                      type="button"
                      className="btn min-h-9 px-2 py-1 text-xs"
                      onClick={() => onExportImage(item.id)}
                      disabled={busy}
                    >
                      PDF
                    </button>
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
              <button
                type="button"
                className="btn btn-primary"
                onClick={onExportCheckedPdfs}
                disabled={busy || checkedCount === 0}
              >
                Seçilenleri tek tek indir
              </button>
              <button
                type="button"
                className="btn"
                onClick={onExportZip}
                disabled={busy || checkedCount === 0}
              >
                Seçilenleri ZIP indir
              </button>
            </div>
          ) : null}
        </div>
      </Section>

      <Section title="Kağıt">
        <select
          className="field"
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
          <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-3">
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
            <input
              className="field"
              type="number"
              min={1}
              step={0.1}
              value={settings.customPaperWidth}
              onChange={(event) =>
                onSettingsChange({ customPaperWidth: Number(event.target.value) })
              }
              aria-label="Kağıt genişliği"
            />
            <input
              className="field"
              type="number"
              min={1}
              step={0.1}
              value={settings.customPaperHeight}
              onChange={(event) =>
                onSettingsChange({ customPaperHeight: Number(event.target.value) })
              }
              aria-label="Kağıt yüksekliği"
            />
          </div>
        ) : null}
      </Section>

      <Section title="Kesim çerçevesi">
        <select
          className="field"
          value={settings.framePreset}
          onChange={(event) => onSettingsChange({ framePreset: event.target.value as FramePresetId })}
        >
          {Object.entries(FRAME_PRESETS).map(([id, preset]) => (
            <option key={id} value={id}>
              {preset.label}
            </option>
          ))}
          <option value="custom">Özel</option>
        </select>
        {settings.framePreset === "custom" ? (
          <div className="grid grid-cols-2 gap-2 min-[380px]:grid-cols-[1fr_1fr_auto]">
            <input
              className="field"
              type="number"
              min={1}
              step={0.1}
              value={settings.customFrameWidthCm}
              onChange={(event) =>
                onSettingsChange({ customFrameWidthCm: Number(event.target.value) })
              }
              aria-label="Çerçeve genişliği (cm)"
            />
            <input
              className="field"
              type="number"
              min={1}
              step={0.1}
              value={settings.customFrameHeightCm}
              onChange={(event) =>
                onSettingsChange({ customFrameHeightCm: Number(event.target.value) })
              }
              aria-label="Çerçeve yüksekliği (cm)"
            />
            <button
              type="button"
              className="btn col-span-2 min-[380px]:col-span-1"
              onClick={() =>
                onSettingsChange({
                  customFrameWidthCm: settings.customFrameHeightCm,
                  customFrameHeightCm: settings.customFrameWidthCm,
                })
              }
            >
              W/H
            </button>
          </div>
        ) : null}
        <p className="text-xs text-[var(--muted)]">Çerçeve kağıdın ortasına yerleşir.</p>
      </Section>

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
