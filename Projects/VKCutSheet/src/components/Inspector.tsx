import { useRef, useState, type DragEvent, type ReactNode } from "react";
import {
  ACCEPTED_EXTENSIONS,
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
  onSelect: (id: string) => void;
  onFiles: (files: File[]) => void;
  onLoadSample: () => void;
  onRemove: (id: string) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">{title}</h2>
      {children}
    </section>
  );
}

export function Inspector({
  settings,
  onSettingsChange,
  queue,
  selectedId,
  onSelect,
  onFiles,
  onLoadSample,
  onRemove,
  onReorder,
}: InspectorProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const dragIndex = useRef<number | null>(null);

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    onFiles(Array.from(event.dataTransfer.files));
  };

  return (
    <aside className="glass flex w-full flex-col gap-6 overflow-auto rounded-[28px] p-4 md:h-full md:w-[340px] md:shrink-0">
      <Section title="Görseller">
        <div
          className={`rounded-[22px] border border-dashed px-4 py-6 text-center transition ${
            dragging
              ? "border-[var(--accent)] bg-[var(--accent-soft)]"
              : "border-[var(--hairline-strong)] bg-black/3 dark:bg-white/4"
          }`}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <p className="text-sm font-medium">Sürükleyip bırakın veya dosya seçin</p>
          <p className="mt-1 text-xs text-[var(--muted)]">PNG, JPG, JPEG, WEBP, BMP</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              className="pressable rounded-full bg-[var(--accent)] px-3.5 py-2 text-sm font-semibold text-white"
              onClick={() => inputRef.current?.click()}
            >
              Dosya seç
            </button>
            <button
              type="button"
              className="pressable rounded-full bg-black/8 px-3.5 py-2 text-sm font-semibold dark:bg-white/10"
              onClick={onLoadSample}
            >
              Galata Kulesi örneği
            </button>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_EXTENSIONS.join(",")}
            multiple
            hidden
            onChange={(event) => {
              onFiles(Array.from(event.target.files ?? []));
              event.target.value = "";
            }}
          />
        </div>

        <div className="space-y-2">
          <p className="text-xs text-[var(--muted)]">Kuyruk · {queue.length} görsel</p>
          {queue.length === 0 ? (
            <p className="rounded-2xl bg-black/4 px-3 py-3 text-sm text-[var(--muted)] dark:bg-white/5">
              Henüz görsel yok.
            </p>
          ) : (
            queue.map((item, index) => (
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
                className={`flex items-center gap-3 rounded-2xl px-2 py-2 ${
                  selectedId === item.id ? "bg-[var(--accent-soft)]" : "bg-black/4 dark:bg-white/5"
                }`}
              >
                <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => onSelect(item.id)}>
                  <img src={item.previewUrl} alt="" className="h-12 w-12 rounded-xl object-cover" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{item.name}</span>
                    <span className="text-xs text-[var(--muted)]">
                      {item.width} × {item.height} px
                    </span>
                  </span>
                </button>
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    className="pressable rounded-lg px-2 text-xs text-[var(--muted)]"
                    onClick={() => onReorder(index, index - 1)}
                    disabled={index === 0}
                  >
                    Yukarı
                  </button>
                  <button
                    type="button"
                    className="pressable rounded-lg px-2 text-xs text-[var(--muted)]"
                    onClick={() => onReorder(index, index + 1)}
                    disabled={index === queue.length - 1}
                  >
                    Aşağı
                  </button>
                </div>
                <button
                  type="button"
                  className="pressable rounded-full px-2 py-1 text-xs font-semibold text-[var(--danger)]"
                  onClick={() => onRemove(item.id)}
                >
                  Kaldır
                </button>
              </div>
            ))
          )}
        </div>
      </Section>

      <Section title="Kağıt boyutu">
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
          <div className="grid grid-cols-3 gap-2">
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
          <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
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
              className="pressable rounded-[14px] bg-black/8 px-3 text-sm font-semibold dark:bg-white/10"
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
        <p className="text-xs text-[var(--muted)]">Çerçeve seçilen kağıdın ortasına yerleştirilir.</p>
      </Section>

      <Section title="Kenarlık">
        <label className="flex items-center justify-between rounded-2xl bg-black/4 px-3 py-2.5 dark:bg-white/5">
          <span className="text-sm font-medium">Kenarlık {settings.borderEnabled ? "açık" : "kapalı"}</span>
          <button
            type="button"
            role="switch"
            aria-checked={settings.borderEnabled}
            className={`pressable relative h-7 w-12 rounded-full ${
              settings.borderEnabled ? "bg-[var(--accent)]" : "bg-black/20 dark:bg-white/20"
            }`}
            onClick={() => onSettingsChange({ borderEnabled: !settings.borderEnabled })}
          >
            <span
              className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition ${
                settings.borderEnabled ? "left-[22px]" : "left-0.5"
              }`}
            />
          </button>
        </label>

        {settings.borderEnabled ? (
          <div className="space-y-3">
            <div className="grid gap-2">
              {(Object.keys(BORDER_STYLES) as BorderStyle[]).map((style) => (
                <button
                  key={style}
                  type="button"
                  className={`pressable flex items-center justify-between rounded-2xl px-3 py-2 text-sm ${
                    settings.borderStyle === style
                      ? "bg-[var(--accent-soft)] font-semibold"
                      : "bg-black/4 dark:bg-white/5"
                  }`}
                  onClick={() => onSettingsChange({ borderStyle: style })}
                >
                  <span>{BORDER_STYLES[style].label}</span>
                  <span className="font-mono text-xs text-[var(--muted)]">{BORDER_STYLES[style].preview}</span>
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
            <label className="flex items-center justify-between rounded-2xl bg-black/4 px-3 py-2.5 text-sm dark:bg-white/5">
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
        <div className="grid gap-2">
          {(Object.keys(FIT_MODES) as FitMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              className={`pressable rounded-2xl px-3 py-2 text-left ${
                settings.fitMode === mode ? "bg-[var(--accent-soft)]" : "bg-black/4 dark:bg-white/5"
              }`}
              onClick={() => onSettingsChange({ fitMode: mode })}
            >
              <span className="block text-sm font-semibold">{FIT_MODES[mode].label}</span>
              <span className="text-xs text-[var(--muted)]">{FIT_MODES[mode].hint}</span>
            </button>
          ))}
        </div>
      </Section>
    </aside>
  );
}
