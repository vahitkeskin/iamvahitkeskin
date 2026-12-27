import { useRef, useState } from "react";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Inspector } from "./components/Inspector";
import { PreviewStage } from "./components/PreviewStage";
import { SheetView } from "./components/SheetView";
import { useStudio } from "./hooks/useStudio";
import { useTheme } from "./hooks/useTheme";
import { centerFrame, resolveFrameSize } from "./lib/layout";

type MobilePanel = "preview" | "settings";

export default function App() {
  const theme = useTheme();
  const studio = useStudio();
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>("preview");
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
      <div className="mesh" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>

      <div className="app-chrome relative z-10 flex h-dvh max-h-dvh flex-col overflow-hidden">
        <Header
          preference={theme.preference}
          onThemeChange={theme.setPreference}
          onExportPdf={() => {
            void studio.exportSelected();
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

        <div className="mx-2 mt-2 md:hidden">
          <button
            type="button"
            className="pressable min-h-12 w-full rounded-full bg-[var(--accent)] px-4 py-3 text-base font-semibold text-white"
            onClick={openFilePicker}
          >
            Dosya seç
          </button>
        </div>

        <div className="mx-2 mt-2 grid grid-cols-2 gap-1 rounded-full bg-black/5 p-1 dark:bg-white/8 md:hidden">
          <button
            type="button"
            className={`pressable min-h-11 rounded-full text-sm font-semibold ${
              mobilePanel === "preview" ? "bg-[var(--accent)] text-white" : "text-[var(--muted)]"
            }`}
            onClick={() => setMobilePanel("preview")}
          >
            Önizleme
          </button>
          <button
            type="button"
            className={`pressable min-h-11 rounded-full text-sm font-semibold ${
              mobilePanel === "settings" ? "bg-[var(--accent)] text-white" : "text-[var(--muted)]"
            }`}
            onClick={() => setMobilePanel("settings")}
          >
            Ayarlar
          </button>
        </div>

        <main className="mx-2 mt-2 flex min-h-0 flex-1 flex-col gap-2 overflow-hidden pb-2 sm:mx-3 sm:mt-3 sm:gap-3 sm:pb-3 md:flex-row">
          <Inspector
            className={mobilePanel === "settings" ? "min-h-0 flex-1" : "max-md:hidden"}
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
            onExportImage={(id) => {
              const image = studio.queue.find((item) => item.id === id);
              if (image) {
                void studio.exportImage(image);
              }
            }}
            onExportCheckedPdfs={() => {
              void studio.exportCheckedPdfs();
            }}
            onExportZip={() => {
              void studio.exportZip();
            }}
          />
          <div
            className={`min-h-0 min-w-0 flex-1 flex-col gap-2 sm:gap-3 ${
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
              onPickFiles={openFilePicker}
            />
            {studio.busyLabel || studio.status || studio.error ? (
              <div className="glass shrink-0 rounded-[18px] px-3 py-2 text-sm sm:rounded-[20px] sm:px-4 sm:py-2.5">
                {studio.busyLabel ? <p>{studio.busyLabel}</p> : null}
                {studio.error ? <p className="text-[var(--danger)]">{studio.error}</p> : null}
                {!studio.busyLabel && studio.status ? (
                  <p className="text-[var(--muted)]">{studio.status}</p>
                ) : null}
              </div>
            ) : null}
          </div>
        </main>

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
