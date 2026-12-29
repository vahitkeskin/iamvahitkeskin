export function ltr(value: string, rtl: boolean): string {
  return rtl ? `\u2066${value}\u2069` : value;
}

export function dimensionText(width: number | string, height: number | string, unit: string, rtl: boolean): string {
  return `${ltr(`${width} × ${height}`, rtl)} ${unit}`;
}

export function Dimension({
  width,
  height,
  unit,
}: {
  width: number | string;
  height: number | string;
  unit?: string;
}) {
  return (
    <span className="whitespace-nowrap">
      <bdi dir="ltr">
        {width} × {height}
      </bdi>
      {unit ? ` ${unit}` : null}
    </span>
  );
}
