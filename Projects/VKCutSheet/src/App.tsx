import { useRef, useState } from "react";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Inspector } from "./components/Inspector";
import { PreviewStage } from "./components/PreviewStage";
import { SheetView } from "./components/SheetView";
import { useStudio } from "./hooks/useStudio";
import { useTheme } from "./hooks/useTheme";
import { centerFrame, resolveFileFormat, resolveFrameSize } from "./lib/layout";

type MobilePanel = "preview" | "files";

export default function App() {
  const theme = useTheme();
  const studio = useStudio();
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>("preview");
  const fileCount = studio.queue.length;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleFiles = (files: File[]) => {
    void studio.appendImages(files);
    if (files.length > 0) {
      setMobilePanel("preview");
    }
  };

  return (
    <div className="relative min-h-screen">
      <div className="app-chrome relative z-10 flex h-dvh max-h-dvh flex-col overflow-hidden">
        <Header
          preference={theme.preference}
          onThemeChange={theme.setPreference}
          outputFormat={studio.settings.outputFormat}
          onOutputFormatChange={(outputFormat) => studio.updateSettings({ outputFormat })}
          fileFormat={resolveFileFormat(studio.settings)}
          onExport={(format) => {
            void studio.exportSelected(format);
          }}
          onExportZip={() => {
            void studio.exportZip();
          }}
          onPrint={studio.printAll}
          busy={studio.busyLabel !== null}
          checkedCount={studio.checkedImages.length}
          hasSelection={studio.selected !== null}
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

        <div className="border-b border-[var(--line)] px-3 py-2 md:hidden">
          <button
            type="button"
            className="btn btn-primary min-h-14 w-full flex-col gap-0.5 py-2.5"
            onClick={openFilePicker}
          >
            <span>{fileCount === 0 ? "Dosya seç" : "Dosya ekle"}</span>
            <span className="text-xs font-medium opacity-80">
              {fileCount === 0
                ? "Galeriden bir veya daha fazla görsel"
                : `${fileCount} görsel seçildi · yenisini ekle`}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-2 border-b border-[var(--line)] md:hidden">
          <button
            type="button"
            className={`min-h-11 text-sm font-semibold ${
              mobilePanel === "preview"
                ? "border-b-2 border-[var(--accent)] text-[var(--text)]"
                : "text-[var(--muted)]"
            }`}
            onClick={() => setMobilePanel("preview")}
          >
            Önizleme
          </button>
          <button
            type="button"
            className={`min-h-11 text-sm font-semibold ${
              mobilePanel === "files"
                ? "border-b-2 border-[var(--accent)] text-[var(--text)]"
                : "text-[var(--muted)]"
            }`}
            onClick={() => setMobilePanel("files")}
          >
            {fileCount > 0 ? `Dosyalar (${fileCount})` : "Dosyalar"}
          </button>
        </div>

        <main className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
          <Inspector
            className={mobilePanel === "files" ? "min-h-0 max-md:flex-1" : "max-md:hidden"}
            settings={studio.settings}
            onSettingsChange={studio.updateSettings}
            queue={studio.queue}
            selectedId={studio.selectedId}
            checkedIds={studio.checkedIds}
            allChecked={studio.allChecked}
            busy={studio.busyLabel !== null}
            onSelect={studio.setSelectedId}
            onToggleChecked={studio.toggleChecked}
            onToggleAllChecked={studio.toggleAllChecked}
            onFiles={handleFiles}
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
            onExportZip={() => {
              void studio.exportZip();
            }}
          />
          <div
            className={`min-h-0 min-w-0 flex-1 flex-col ${
              mobilePanel === "preview" ? "flex" : "hidden md:flex"
            }`}
          >
            <PreviewStage
              paper={studio.paper}
              frame={studio.frame}
              image={studio.selected}
              settings={studio.settings}
              zoom={studio.zoom}
              onZoomChange={studio.setZoom}
              fits={studio.fits}
              checkedCount={studio.checkedImages.length}
              queueCount={studio.queue.length}
              queue={studio.queue}
              selectedId={studio.selectedId}
              onSelect={studio.setSelectedId}
              onPickFiles={openFilePicker}
              onEditSize={() => {
                setMobilePanel("files");
                window.requestAnimationFrame(() => {
                  const section = document.getElementById("frame-size");
                  const panel = section?.closest("aside");
                  if (section && panel) {
                    panel.scrollTop +=
                      section.getBoundingClientRect().top - panel.getBoundingClientRect().top - 12;
                  }
                });
              }}
            />
          </div>
        </main>

        {studio.busyLabel || studio.status || studio.error ? (
          <div role="status" className="shrink-0 border-t border-[var(--line)] bg-[var(--panel)] px-3 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm">
            {studio.busyLabel ? <p>{studio.busyLabel}</p> : null}
            {studio.error ? <p className="text-[var(--danger)]">{studio.error}</p> : null}
            {!studio.busyLabel && studio.status ? (
              <p className="text-[var(--muted)]">{studio.status}</p>
            ) : null}
          </div>
        ) : null}

        <Footer />
      </div>

      <div className="print-root">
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
