import { useCallback, useEffect, useMemo, useState } from "react";
import {
  SAMPLE_IMAGE_NAME,
  SAMPLE_IMAGE_PATH,
} from "../constants";
import {
  downloadBatchZip,
  downloadSequentialPdfs,
  downloadSinglePdf,
  printSheets,
} from "../lib/export";
import {
  loadSampleImage,
  moveItem,
  processImageFile,
  revokeQueuedImage,
} from "../lib/image";
import {
  centerFrame,
  frameFitsPaper,
  resolveFrameSize,
  resolvePaperSize,
} from "../lib/layout";
import { persistSettings, readStoredSettings } from "../lib/settings";
import type { QueuedImage, StudioSettings, ZoomMode } from "../types";

export function useStudio() {
  const [settings, setSettings] = useState<StudioSettings>(() => readStoredSettings());
  const [queue, setQueue] = useState<QueuedImage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [zoom, setZoom] = useState<ZoomMode>("fit");
  const [busyLabel, setBusyLabel] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const paper = useMemo(() => resolvePaperSize(settings), [settings]);
  const frameSize = useMemo(() => resolveFrameSize(settings), [settings]);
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

  const updateSettings = useCallback((patch: Partial<StudioSettings>) => {
    setSettings((current) => ({ ...current, ...patch }));
  }, []);

  const appendImages = useCallback(async (files: File[]) => {
    if (files.length === 0) {
      return;
    }
    setError(null);
    setBusyLabel("Görseller işleniyor…");
    const accepted: QueuedImage[] = [];
    const failures: string[] = [];

    for (const file of files) {
      try {
        accepted.push(await processImageFile(file));
      } catch (cause) {
        failures.push(cause instanceof Error ? cause.message : `${file.name} eklenemedi.`);
      }
    }

    if (accepted.length > 0) {
      setQueue((current) => [...current, ...accepted]);
      setCheckedIds((current) => [...current, ...accepted.map((item) => item.id)]);
      setSelectedId((current) => current ?? accepted[0]?.id ?? null);
      setStatus(
        accepted.length === 1
          ? "1 görsel kuyruğa eklendi."
          : `${accepted.length} görsel kuyruğa eklendi. Aynı kesim ayarları hepsine uygulanır.`,
      );
    }
    if (failures.length > 0) {
      setError(failures[0] ?? "Bazı dosyalar eklenemedi.");
    }
    setBusyLabel(null);
  }, []);

  const loadSample = useCallback(async () => {
    setError(null);
    setBusyLabel("Galata Kulesi örneği yükleniyor…");
    try {
      const sample = await loadSampleImage(SAMPLE_IMAGE_PATH, SAMPLE_IMAGE_NAME);
      setQueue((current) => {
        const withoutSample = current.filter((item) => item.name !== SAMPLE_IMAGE_NAME);
        current
          .filter((item) => item.name === SAMPLE_IMAGE_NAME)
          .forEach(revokeQueuedImage);
        return [sample, ...withoutSample];
      });
      setCheckedIds((current) => [sample.id, ...current.filter((id) => id !== sample.id)]);
      setSelectedId(sample.id);
      setStatus("Galata Kulesi örneği yüklendi.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Örnek yüklenemedi.");
    } finally {
      setBusyLabel(null);
    }
  }, []);

  useEffect(() => {
    void loadSample();
  }, [loadSample]);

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
    async (image: QueuedImage) => {
      setError(null);
      setBusyLabel("PDF hazırlanıyor…");
      try {
        const filename = await downloadSinglePdf(image, settings);
        setStatus(`${filename} indirildi.`);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "PDF oluşturulamadı.");
      } finally {
        setBusyLabel(null);
      }
    },
    [settings],
  );

  const exportSelected = useCallback(async () => {
    if (!selected) {
      setError("Dışa aktarmak için bir görsel seçin.");
      return;
    }
    await exportImage(selected);
  }, [exportImage, selected]);

  const exportCheckedPdfs = useCallback(async () => {
    if (checkedImages.length === 0) {
      setError("Tek tek indirmek için en az bir görsel işaretleyin.");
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
    setBusyLabel("PDF'ler hazırlanıyor…");
    try {
      const filenames = await downloadSequentialPdfs(checkedImages, settings, (done, total) => {
        setBusyLabel(`PDF'ler hazırlanıyor… ${done}/${total}`);
      });
      setStatus(`${filenames.length} PDF tek tek indirildi.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "PDF'ler oluşturulamadı.");
    } finally {
      setBusyLabel(null);
    }
  }, [checkedImages, exportImage, settings]);

  const exportZip = useCallback(async () => {
    if (checkedImages.length === 0) {
      setError("ZIP için en az bir görsel işaretleyin.");
      return;
    }
    setError(null);
    setBusyLabel("ZIP hazırlanıyor…");
    try {
      const filename = await downloadBatchZip(checkedImages, settings, (done, total) => {
        setBusyLabel(`ZIP hazırlanıyor… ${done}/${total}`);
      });
      setStatus(`${filename} indirildi · ${checkedImages.length} sayfa.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "ZIP oluşturulamadı.");
    } finally {
      setBusyLabel(null);
    }
  }, [checkedImages, settings]);

  const printAll = useCallback(() => {
    if (checkedImages.length === 0) {
      setError("Yazdırmak için en az bir görsel işaretleyin.");
      return;
    }
    if (!fits) {
      setError("Kesim çerçevesi seçilen kağıda sığmıyor.");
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
    busyLabel,
    status,
    error,
    appendImages,
    loadSample,
    removeImage,
    reorderImage,
    exportSelected,
    exportImage,
    exportCheckedPdfs,
    exportZip,
    printAll,
  };
}
