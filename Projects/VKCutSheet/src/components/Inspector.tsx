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
  checkedIds: string[];
  allChecked: boolean;
  busy: boolean;
  onSelect: (id: string) => void;
  onToggleChecked: (id: string) => void;
  onToggleAllChecked: () => void;
  onFiles: (files: File[]) => void;
  onLoadSample: () => void;
  onRemove: (id: string) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onExportImage: (id: string) => void;
  onExportCheckedPdfs: () => void;
  onExportZip: () => void;
  className?: string;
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
  checkedIds,
  allChecked,
  busy,
  onSelect,
  onToggleChecked,
  onToggleAllChecked,
  onFiles,
  onLoadSample,
  onRemove,
  onReorder,
  onExportImage,
  onExportCheckedPdfs,
  onExportZip,
  className,
}: InspectorProps) {
  const checkedCount = checkedIds.length;
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const dragIndex = useRef<number | null>(null);

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    onFiles(Array.from(event.dataTransfer.files));
  };

  return (
    <aside
      className={`glass flex w-full flex-col gap-5 overflow-auto rounded-[22px] p-3 sm:gap-6 sm:rounded-[28px] sm:p-4 md:h-full md:w-[340px] md:shrink-0 ${className ?? ""}`}
    >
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
          <p className="text-sm font-medium">Galeriden seçin veya dosya bırakın</p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            PNG, JPG, JPEG, WEBP, BMP · birden fazla görsel seçebilirsiniz
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              className="pressable min-h-11 rounded-full bg-[var(--accent)] px-3.5 py-2 text-sm font-semibold text-white"
              onClick={() => inputRef.current?.click()}
            >
              Dosya seç
            </button>
            <button
              type="button"
              className="pressable min-h-11 rounded-full bg-black/8 px-3.5 py-2 text-sm font-semibold dark:bg-white/10"
              onClick={onLoadSample}
            >
              Galata Kulesi örneği
            </button>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept={`${ACCEPTED_EXTENSIONS.join(",")},image/png,image/jpeg,image/webp,image/bmp`}
            multiple
            hidden
            onChange={(event) => {
              onFiles(Array.from(event.target.files ?? []));
              event.target.value = "";
            }}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-[var(--muted)]">
              Kuyruk · {queue.length} görsel · {checkedCount} seçili
            </p>
            {queue.length > 0 ? (
              <button
                type="button"
                className="pressable min-h-9 rounded-full px-2 text-xs font-semibold text-[var(--accent)]"
                onClick={onToggleAllChecked}
              >
                {allChecked ? "Seçimi kaldır" : "Tümünü seç"}
              </button>
            ) : null}
          </div>
          {queue.length === 0 ? (
            <p className="rounded-2xl bg-black/4 px-3 py-3 text-sm text-[var(--muted)] dark:bg-white/5">
              Henüz görsel yok.
            </p>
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
                  className={`space-y-2 rounded-2xl px-2 py-2 ${
                    selectedId === item.id ? "bg-[var(--accent-soft)]" : "bg-black/4 dark:bg-white/5"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <label className="flex h-11 w-11 shrink-0 items-center justify-center">
                      <input
                        type="checkbox"
                        className="h-5 w-5 accent-[var(--accent)]"
                        checked={checked}
                        onChange={() => onToggleChecked(item.id)}
                        aria-label={`${item.name} seç`}
                      />
                    </label>
                    <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => onSelect(item.id)}>
                      <img src={item.previewUrl} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{item.name}</span>
                        <span className="text-xs text-[var(--muted)]">
                          {item.width} × {item.height} px
                        </span>
                      </span>
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1 pl-11">
                    <button
                      type="button"
                      className="pressable min-h-10 rounded-lg px-2 text-xs font-semibold text-[var(--accent)] disabled:opacity-50"
                      onClick={() => onExportImage(item.id)}
                      disabled={busy}
                    >
                      PDF
                    </button>
                    <button
                      type="button"
                      className="pressable min-h-10 rounded-lg px-2 text-xs text-[var(--muted)]"
                      onClick={() => onReorder(index, index - 1)}
                      disabled={index === 0}
                    >
                      Yukarı
                    </button>
                    <button
                      type="button"
                      className="pressable min-h-10 rounded-lg px-2 text-xs text-[var(--muted)]"
                      onClick={() => onReorder(index, index + 1)}
                      disabled={index === queue.length - 1}
                    >
                      Aşağı
                    </button>
                    <button
                      type="button"
                      className="pressable min-h-10 rounded-full px-2 py-1 text-xs font-semibold text-[var(--danger)]"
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
                className="pressable min-h-11 rounded-full bg-[var(--accent)] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
                onClick={onExportCheckedPdfs}
                disabled={busy || checkedCount === 0}
              >
                Seçilenleri tek tek indir
              </button>
              <button
                type="button"
                className="pressable min-h-11 rounded-full bg-black/8 px-3 py-2 text-sm font-semibold dark:bg-white/10 disabled:opacity-50"
                onClick={onExportZip}
                disabled={busy || checkedCount === 0}
              >
                Seçilenleri ZIP indir
              </button>
            </div>
          ) : null}
          <p className="text-xs text-[var(--muted)]">
            Kağıt, çerçeve, kenarlık ve sığdırma ayarları seçilen tüm görsellere aynı anda uygulanır.
          </p>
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
              className="pressable col-span-2 min-h-11 rounded-[14px] bg-black/8 px-3 text-sm font-semibold dark:bg-white/10 min-[380px]:col-span-1"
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
            className={`pressable relative h-8 w-14 shrink-0 rounded-full ${
              settings.borderEnabled ? "bg-[var(--accent)]" : "bg-black/20 dark:bg-white/20"
            }`}
            onClick={() => onSettingsChange({ borderEnabled: !settings.borderEnabled })}
          >
            <span
              className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition ${
                settings.borderEnabled ? "left-7" : "left-1"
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
                  className={`pressable flex min-h-11 items-center justify-between rounded-2xl px-3 py-2 text-sm ${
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
              className={`pressable min-h-11 rounded-2xl px-3 py-2 text-left ${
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
