import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Inspector } from "./components/Inspector";
import { PreviewStage } from "./components/PreviewStage";
import { SheetView } from "./components/SheetView";
import { useStudio } from "./hooks/useStudio";
import { useTheme } from "./hooks/useTheme";
import { centerFrame, resolveFrameSize } from "./lib/layout";

export default function App() {
  const theme = useTheme();
  const studio = useStudio();

  return (
    <div className="relative min-h-screen">
      <div className="mesh" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>

      <div className="app-chrome relative z-10 flex h-dvh flex-col overflow-hidden">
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
          queueCount={studio.queue.length}
        />

        <main className="mx-3 mt-3 flex min-h-0 flex-1 flex-col gap-3 overflow-auto pb-3 md:flex-row md:overflow-hidden">
          <Inspector
            settings={studio.settings}
            onSettingsChange={studio.updateSettings}
            queue={studio.queue}
            selectedId={studio.selectedId}
            onSelect={studio.setSelectedId}
            onFiles={(files) => {
              void studio.appendImages(files);
            }}
            onLoadSample={() => {
              void studio.loadSample();
            }}
            onRemove={studio.removeImage}
            onReorder={studio.reorderImage}
          />
          <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
            <PreviewStage
              paper={studio.paper}
              frame={studio.frame}
              image={studio.selected}
              settings={studio.settings}
              zoom={studio.zoom}
              onZoomChange={studio.setZoom}
              fits={studio.fits}
            />
            {studio.busyLabel || studio.status || studio.error ? (
              <div className="glass rounded-[20px] px-4 py-2.5 text-sm">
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
        {studio.queue.map((image) => (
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
