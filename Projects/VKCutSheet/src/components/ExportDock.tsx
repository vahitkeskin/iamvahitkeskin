import { FILE_FORMATS } from "../constants";
import { useI18n } from "../i18n/I18nProvider";
import type { FileFormat } from "../types";
import { Icon, type IconName } from "./Icon";

interface ExportDockProps {
  paperless: boolean;
  fileFormat: FileFormat;
  fileCount: number;
  checkedCount: number;
  busy: boolean;
  onPickFiles: () => void;
  onExport: (format: FileFormat) => void;
  onExportZip: () => void;
  onPrint: () => void;
}

function DockAction({
  icon,
  label,
  ariaLabel,
  onClick,
  disabled,
  className,
}: {
  icon: IconName;
  label: string;
  ariaLabel: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`btn shrink-0 flex-col gap-0.5 px-1.5 text-[10px] min-[360px]:px-2 md:flex-row md:gap-1.5 md:px-4 md:text-sm ${className ?? ""}`}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      title={ariaLabel}
    >
      <Icon name={icon} size={17} />
      {label}
    </button>
  );
}

export function ExportDock({
  paperless,
  fileFormat,
  fileCount,
  checkedCount,
  busy,
  onPickFiles,
  onExport,
  onExportZip,
  onPrint,
}: ExportDockProps) {
  const { t } = useI18n();
  if (fileCount === 0) {
    return (
      <div className="glass shrink-0 p-2 md:hidden">
        <button type="button" className="btn btn-primary min-h-12 w-full text-[15px]" onClick={onPickFiles}>
          <Icon name="image" />
          {t.pickFile}
        </button>
      </div>
    );
  }

  const formats: FileFormat[] = paperless ? ["png", "pdf"] : ["pdf"];
  const zipLabel = paperless ? `${FILE_FORMATS[fileFormat]} ZIP` : "ZIP";

  return (
    <div className="glass flex shrink-0 items-stretch gap-1 p-1.5 min-[360px]:gap-1.5 min-[360px]:p-2 md:mx-auto md:max-w-full md:flex-wrap md:justify-center md:gap-2">
      <DockAction
        icon="plus"
        label={t.add}
        ariaLabel={t.addFile}
        onClick={onPickFiles}
        className="btn-tinted md:hidden"
      />
      {formats.map((format, index) => (
        <button
          key={format}
          type="button"
          className={`btn min-h-12 min-w-0 flex-1 flex-col gap-0.5 px-1 text-[11px] min-[360px]:text-xs md:min-h-11 md:flex-none md:flex-row md:gap-1.5 md:px-5 md:text-sm ${
            index === 0 ? "btn-primary" : "btn-tinted"
          }`}
          onClick={() => onExport(format)}
          disabled={busy}
          aria-label={t.downloadFormat(FILE_FORMATS[format])}
        >
          <Icon name="download" size={16} />
          <span className="whitespace-normal text-center leading-tight">{t.downloadFormat(FILE_FORMATS[format])}</span>
        </button>
      ))}
      {fileCount > 1 ? (
        <DockAction
          icon="archive"
          label={zipLabel}
          ariaLabel={t.zipDownload(zipLabel, checkedCount)}
          onClick={onExportZip}
          disabled={busy || checkedCount === 0}
        />
      ) : null}
      <DockAction
        icon="print"
        label={t.print}
        ariaLabel={t.print}
        onClick={onPrint}
        disabled={busy || checkedCount === 0}
      />
    </div>
  );
}
