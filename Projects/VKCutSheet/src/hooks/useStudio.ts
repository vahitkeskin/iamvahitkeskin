import { useCallback, useEffect, useMemo, useState } from "react";
import { FILE_FORMATS } from "../constants";
import { errorMessage, type Message } from "../i18n/errors";
import { useI18n } from "../i18n/I18nProvider";
import {
  downloadBatchZip,
  downloadSequentialExports,
  downloadSingleExport,
  printSheets,
} from "../lib/export";
import {
  moveItem,
  processImageFile,
  revokeQueuedImage,
} from "../lib/image";
import {
  centerFrame,
  frameFitsPaper,
  resolveFileFormat,
  resolveFrameSize,
  resolvePaperSize,
} from "../lib/layout";
import { persistSettings, readStoredSettings } from "../lib/settings";
import type { FileFormat, QueuedImage, StudioSettings, ZoomMode } from "../types";

function useMessageState() {
  const [message, setMessage] = useState<Message | null>(null);
  const set = useCallback((next: Message | null) => setMessage(() => next), []);
  return [message, set] as const;
}

export function useStudio() {
  const { t } = useI18n();
  const [settings, setSettings] = useState<StudioSettings>(() => readStoredSettings());
  const [queue, setQueue] = useState<QueuedImage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [zoom, setZoom] = useState<ZoomMode>("fit");
  const [busyLabel, setBusyLabel] = useMessageState();
  const [status, setStatus] = useMessageState();
  const [error, setError] = useMessageState();

  const frameSize = useMemo(() => resolveFrameSize(settings), [settings]);
  const paper = useMemo(
    () => (settings.outputFormat === "png" ? frameSize : resolvePaperSize(settings)),
    [frameSize, settings],
  );
  const formatLabel = FILE_FORMATS[resolveFileFormat(settings)];
  const frame = useMemo(() => centerFrame(paper, frameSize), [paper, frameSize]);
  const fits = useMemo(() => frameFitsPaper(paper, frameSize), [paper, frameSize]);
  const selected = queue.find((item) => item.id === selectedId) ?? queue[0] ?? null;
  const checkedImages = useMemo(() => {
    const checked = new Set(checkedIds);
    return queue.filter((item) => checked.has(item.id));
  }, [checkedIds, queue]);
  const allChecked = queue.length > 0 && checkedImages.length === queue.length;

  useEffect(() => {
    persistSettings(settings);
  }, [settings]);

  useEffect(() => {
    const liveIds = new Set(queue.map((item) => item.id));
    setCheckedIds((current) => {
      const next = current.filter((id) => liveIds.has(id));
      return next.length === current.length ? current : next;
    });
  }, [queue]);

  useEffect(() => {
    if (!status || busyLabel) {
      return;
    }
    const timer = window.setTimeout(() => setStatus(null), 4000);
    return () => window.clearTimeout(timer);
  }, [busyLabel, status]);

  const dismissMessage = useCallback(() => {
    setStatus(null);
    setError(null);
  }, []);

  const updateSettings = useCallback((patch: Partial<StudioSettings>) => {
    setSettings((current) => ({ ...current, ...patch }));
  }, []);

  const appendImages = useCallback(async (files: File[]) => {
    if (files.length === 0) {
      return;
    }
    setError(null);
    setBusyLabel((m) => m.processing);
    const accepted: QueuedImage[] = [];
    const failures: Message[] = [];

    for (const file of files) {
      try {
        accepted.push(await processImageFile(file));
      } catch (cause) {
        failures.push(errorMessage(cause, (m) => m.imageReadFailed));
      }
    }

    if (accepted.length > 0) {
      setQueue((current) => [...current, ...accepted]);
      setCheckedIds((current) => [...current, ...accepted.map((item) => item.id)]);
      setSelectedId((current) => current ?? accepted[0]?.id ?? null);
      setStatus((m) => m.added(accepted.length));
    }
    if (failures.length > 0) {
      const failure = failures[0];
      setError(failure ?? ((m) => m.imageReadFailed));
    }
    setBusyLabel(null);
  }, []);

  const removeImage = useCallback((id: string) => {
    setQueue((current) => {
      const target = current.find((item) => item.id === id);
      if (target) {
        revokeQueuedImage(target);
      }
      const next = current.filter((item) => item.id !== id);
      setCheckedIds((checkedCurrent) => checkedCurrent.filter((checkedId) => checkedId !== id));
      setSelectedId((selectedCurrent) => {
        if (selectedCurrent !== id) {
          return selectedCurrent;
        }
        return next[0]?.id ?? null;
      });
      return next;
    });
  }, []);

  const reorderImage = useCallback((fromIndex: number, toIndex: number) => {
    setQueue((current) => moveItem(current, fromIndex, toIndex));
  }, []);

  const toggleChecked = useCallback((id: string) => {
    setCheckedIds((current) =>
      current.includes(id) ? current.filter((checkedId) => checkedId !== id) : [...current, id],
    );
  }, []);

  const toggleAllChecked = useCallback(() => {
    setCheckedIds((current) => {
      if (queue.length > 0 && current.length === queue.length) {
        return [];
      }
      return queue.map((item) => item.id);
    });
  }, [queue]);

  const exportImage = useCallback(
    async (image: QueuedImage, format?: FileFormat) => {
      const exportSettings =
        format && settings.outputFormat === "png" ? { ...settings, paperlessFormat: format } : settings;
      const label = FILE_FORMATS[resolveFileFormat(exportSettings)];
      setError(null);
      setBusyLabel((m) => m.preparing(label));
      try {
        const filename = await downloadSingleExport(image, exportSettings);
        setStatus((m) => m.downloaded(filename));
      } catch (cause) {
        setError(errorMessage(cause, (m) => m.createFailed(label)));
      } finally {
        setBusyLabel(null);
      }
    },
    [settings],
  );

  const exportSelected = useCallback(async (format?: FileFormat) => {
    if (!selected) {
      setError((m) => m.needImage);
      return;
    }
    await exportImage(selected, format);
  }, [exportImage, selected]);

  const exportCheckedFiles = useCallback(async () => {
    if (checkedImages.length === 0) {
      setError((m) => m.needCheckedEach);
      return;
    }
    if (checkedImages.length === 1) {
      const only = checkedImages[0];
      if (only) {
        await exportImage(only);
      }
      return;
    }
    setError(null);
    setBusyLabel((m) => m.preparingMany(formatLabel));
    try {
      const filenames = await downloadSequentialExports(checkedImages, settings, (done, total) => {
        setBusyLabel((m) => `${m.preparingMany(formatLabel)} \u2066${done}/${total}\u2069`);
      });
      setStatus((m) => m.downloadedEach(filenames.length, formatLabel));
    } catch (cause) {
      setError(errorMessage(cause, (m) => m.createManyFailed(formatLabel)));
    } finally {
      setBusyLabel(null);
    }
  }, [checkedImages, exportImage, formatLabel, settings]);

  const exportZip = useCallback(async () => {
    if (checkedImages.length === 0) {
      setError((m) => m.needCheckedZip);
      return;
    }
    setError(null);
    setBusyLabel((m) => m.preparingZip);
    try {
      const filename = await downloadBatchZip(checkedImages, settings, (done, total) => {
        setBusyLabel((m) => `${m.preparingZip} \u2066${done}/${total}\u2069`);
      });
      setStatus((m) => m.downloadedZip(filename, checkedImages.length, formatLabel));
    } catch (cause) {
      setError(errorMessage(cause, (m) => m.zipFailed));
    } finally {
      setBusyLabel(null);
    }
  }, [checkedImages, formatLabel, settings]);

  const printAll = useCallback(() => {
    if (checkedImages.length === 0) {
      setError((m) => m.needCheckedPrint);
      return;
    }
    if (!fits) {
      setError((m) => m.frameTooLarge);
      return;
    }
    printSheets(paper);
  }, [checkedImages.length, fits, paper]);

  return {
    settings,
    updateSettings,
    queue,
    selected,
    selectedId: selected?.id ?? null,
    setSelectedId,
    checkedIds,
    checkedImages,
    allChecked,
    toggleChecked,
    toggleAllChecked,
    zoom,
    setZoom,
    paper,
    frame,
    frameSize,
    fits,
    busyLabel: busyLabel?.(t) ?? null,
    status: status?.(t) ?? null,
    error: error?.(t) ?? null,
    dismissMessage,
    appendImages,
    removeImage,
    reorderImage,
    exportSelected,
    exportImage,
    exportCheckedFiles,
    exportZip,
    printAll,
  };
}
