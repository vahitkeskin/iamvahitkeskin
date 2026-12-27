import { useCallback, useEffect, useMemo, useState } from "react";
import {
  SAMPLE_IMAGE_NAME,
  SAMPLE_IMAGE_PATH,
} from "../constants";
import { downloadBatchZip, downloadSinglePdf, printSheets } from "../lib/export";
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
  const [zoom, setZoom] = useState<ZoomMode>("fit");
  const [busyLabel, setBusyLabel] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const paper = useMemo(() => resolvePaperSize(settings), [settings]);
  const frameSize = useMemo(() => resolveFrameSize(settings), [settings]);
  const frame = useMemo(() => centerFrame(paper, frameSize), [paper, frameSize]);
  const fits = useMemo(() => frameFitsPaper(paper, frameSize), [paper, frameSize]);
  const selected = queue.find((item) => item.id === selectedId) ?? queue[0] ?? null;

  useEffect(() => {
    persistSettings(settings);
  }, [settings]);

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
      setSelectedId((current) => current ?? accepted[0]?.id ?? null);
      setStatus(`${accepted.length} görsel kuyruğa eklendi.`);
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

  const exportSelected = useCallback(async () => {
    if (!selected) {
      setError("Dışa aktarmak için bir görsel seçin.");
      return;
    }
    setError(null);
    setBusyLabel("PDF hazırlanıyor…");
    try {
      const filename = await downloadSinglePdf(selected, settings);
      setStatus(`${filename} indirildi.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "PDF oluşturulamadı.");
    } finally {
      setBusyLabel(null);
    }
  }, [selected, settings]);

  const exportZip = useCallback(async () => {
    if (queue.length === 0) {
      setError("ZIP için kuyruğa görsel ekleyin.");
      return;
    }
    setError(null);
    setBusyLabel("ZIP hazırlanıyor…");
    try {
      const filename = await downloadBatchZip(queue, settings, (done, total) => {
        setBusyLabel(`ZIP hazırlanıyor… ${done}/${total}`);
      });
      setStatus(`${filename} indirildi.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "ZIP oluşturulamadı.");
    } finally {
      setBusyLabel(null);
    }
  }, [queue, settings]);

  const printAll = useCallback(() => {
    if (queue.length === 0) {
      setError("Yazdırmak için kuyruğa görsel ekleyin.");
      return;
    }
    if (!fits) {
      setError("Kesim çerçevesi seçilen kağıda sığmıyor.");
      return;
    }
    printSheets(paper);
  }, [fits, paper, queue.length]);

  return {
    settings,
    updateSettings,
    queue,
    selected,
    selectedId: selected?.id ?? null,
    setSelectedId,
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
    exportZip,
    printAll,
  };
}
