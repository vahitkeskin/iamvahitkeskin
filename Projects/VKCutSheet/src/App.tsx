import { useRef, useState, type DragEvent } from "react";
import { ExportDock } from "./components/ExportDock";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Icon } from "./components/Icon";
import { Inspector } from "./components/Inspector";
import { PreviewStage } from "./components/PreviewStage";
import { SheetView } from "./components/SheetView";
import { useStudio } from "./hooks/useStudio";
import { useTheme } from "./hooks/useTheme";
import { useI18n } from "./i18n/I18nProvider";
import { centerFrame, resolveFileFormat, resolveFrameSize } from "./lib/layout";

type MobilePanel = "preview" | "files";

function hasFiles(event: DragEvent): boolean {
  return Array.from(event.dataTransfer.types).includes("Files");
}

export default function App() {
  const { t } = useI18n();
  const theme = useTheme();
  const studio = useStudio();
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>("preview");
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const fileCount = studio.queue.length;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const busy = studio.busyLabel !== null;
  const message = studio.busyLabel ?? studio.error ?? studio.status;

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleFiles = (files: File[]) => {
    void studio.appendImages(files);
    if (files.length > 0) {
      setMobilePanel("preview");
    }
  };

  const editSize = () => {
    setMobilePanel("files");
    window.requestAnimationFrame(() => {
      const section = document.getElementById("frame-size");
      const panel = section?.closest("aside");
      if (section && panel) {
        panel.scrollTo({
          top: panel.scrollTop + section.getBoundingClientRect().top - panel.getBoundingClientRect().top - 12,
          behavior: "smooth",
        });
        if (window.matchMedia("(min-width: 768px)").matches) {
          section.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
        }
      }
    });
  };

  return (
    <div className="relative min-h-screen">
      <div className="backdrop" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>

      <div
        className="app-chrome relative z-10 mx-auto flex h-dvh max-h-dvh max-w-[1600px] flex-col gap-2 overflow-hidden px-2 pt-[max(0.5rem,env(safe-area-inset-top))] md:gap-3 md:px-4 md:pt-[max(1rem,env(safe-area-inset-top))]"
        onDragEnter={(event) => {
          if (hasFiles(event)) {
            event.preventDefault();
            dragDepth.current += 1;
            setDragging(true);
          }
        }}
        onDragOver={(event) => {
          if (hasFiles(event)) {
            event.preventDefault();
          }
        }}
        onDragLeave={(event) => {
          if (hasFiles(event)) {
            dragDepth.current = Math.max(0, dragDepth.current - 1);
            if (dragDepth.current === 0) {
              setDragging(false);
            }
          }
        }}
        onDrop={(event) => {
          if (hasFiles(event)) {
            event.preventDefault();
            dragDepth.current = 0;
            setDragging(false);
            handleFiles(Array.from(event.dataTransfer.files));
          }
        }}
      >
        <Header
          preference={theme.preference}
          onThemeChange={theme.setPreference}
          outputFormat={studio.settings.outputFormat}
          onOutputFormatChange={(outputFormat) => studio.updateSettings({ outputFormat })}
          busy={busy}
        />

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.png,.jpg,.jpeg,.webp,.bmp"
          multiple
          hidden
          onChange={(event) => {
            handleFiles(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
        />

        <div role="tablist" aria-label={t.view} className="segmented shrink-0 md:hidden">
          <button
            type="button"
            role="tab"
            aria-selected={mobilePanel === "preview"}
            onClick={() => setMobilePanel("preview")}
          >
            {t.preview}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobilePanel === "files"}
            onClick={() => setMobilePanel("files")}
          >
            {fileCount > 0 ? `${t.files} (${fileCount})` : t.files}
          </button>
        </div>

        <main className="flex min-h-0 flex-1 flex-col gap-2 md:flex-row md:gap-4">
          <Inspector
            className={mobilePanel === "files" ? "min-h-0 max-md:flex-1" : "max-md:hidden"}
            settings={studio.settings}
            onSettingsChange={studio.updateSettings}
            queue={studio.queue}
            selectedId={studio.selectedId}
            checkedIds={studio.checkedIds}
            allChecked={studio.allChecked}
            busy={busy}
            onSelect={studio.setSelectedId}
            onToggleChecked={studio.toggleChecked}
            onToggleAllChecked={studio.toggleAllChecked}
            onPickFiles={openFilePicker}
            onRemove={studio.removeImage}
            onReorder={studio.reorderImage}
            onExportImage={(id, format) => {
              const image = studio.queue.find((item) => item.id === id);
              if (image) {
                void studio.exportImage(image, format);
              }
            }}
            onExportCheckedFiles={() => {
              void studio.exportCheckedFiles();
            }}
          />

          <div className="flex min-h-0 min-w-0 flex-col gap-2 max-md:contents md:flex-1 md:gap-3">
            <div
              className={`min-h-0 flex-1 flex-col ${mobilePanel === "preview" ? "flex" : "hidden md:flex"}`}
            >
              <PreviewStage
                paper={studio.paper}
                frame={studio.frame}
                image={studio.selected}
                settings={studio.settings}
                zoom={studio.zoom}
                onZoomChange={studio.setZoom}
                fits={studio.fits}
                queue={studio.queue}
                selectedId={studio.selectedId}
                onSelect={studio.setSelectedId}
                onPickFiles={openFilePicker}
                onEditSize={editSize}
              />
            </div>

            <div className="relative flex shrink-0 flex-col">
              {message ? (
                <div
                  role="status"
                  className="toast glass-pill mx-auto mb-2 flex w-max max-w-full items-center gap-2 px-4 py-1.5 text-xs font-medium"
                >
                  {busy ? (
                    <span className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent" />
                  ) : null}
                  <span className={!busy && studio.error ? "text-[var(--danger)]" : ""}>{message}</span>
                  {!busy ? (
                    <button
                      type="button"
                      className="text-[var(--muted)]"
                      onClick={studio.dismissMessage}
                      aria-label={t.closeMessage}
                    >
                      <Icon name="close" size={14} />
                    </button>
                  ) : null}
                </div>
              ) : null}
              <ExportDock
                paperless={studio.settings.outputFormat === "png"}
                fileFormat={resolveFileFormat(studio.settings)}
                fileCount={fileCount}
                checkedCount={studio.checkedImages.length}
                busy={busy}
                onPickFiles={openFilePicker}
                onExport={(format) => {
                  void studio.exportSelected(format);
                }}
                onExportZip={() => {
                  void studio.exportZip();
                }}
                onPrint={studio.printAll}
              />
            </div>
          </div>
        </main>

        <Footer />

        {dragging ? (
          <div className="pointer-events-none absolute inset-3 z-30 flex items-center justify-center rounded-[28px] border-2 border-dashed border-[var(--accent)] bg-[var(--accent-soft)] backdrop-blur-sm">
            <p className="glass-pill px-5 py-3 text-sm font-semibold">{t.dropHere}</p>
          </div>
        ) : null}
      </div>

      <div className="print-root" dir="ltr">
        {studio.checkedImages.map((image) => (
          <SheetView
            key={image.id}
            className="print-sheet"
            paper={studio.paper}
            frame={centerFrame(studio.paper, resolveFrameSize(studio.settings))}
            image={image}
            settings={studio.settings}
          />
        ))}
      </div>
    </div>
  );
}
