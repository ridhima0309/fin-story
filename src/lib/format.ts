export type DisplayUnit = 'lakhs' | 'crores';

/** Converts a value stored in INR Lakhs to the selected display unit. */
export function convertFromLakhs(valueLakhs: number, unit: DisplayUnit): number {
  return unit === 'crores' ? valueLakhs / 100 : valueLakhs;
}

export function unitLabel(unit: DisplayUnit, short = false): string {
  if (unit === 'crores') return short ? 'Cr' : 'Crores';
  return short ? 'L' : 'Lakhs';
}

export function formatMoney(
  valueLakhs: number | null | undefined,
  unit: DisplayUnit,
  options?: { signed?: boolean; decimals?: number; includeUnit?: boolean }
): string {
  if (valueLakhs === null || valueLakhs === undefined || Number.isNaN(valueLakhs)) {
    return 'Not Available';
  }
  const decimals = options?.decimals ?? (unit === 'crores' ? 2 : 1);
  const converted = convertFromLakhs(valueLakhs, unit);
  const abs = Math.abs(converted);
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const sign =
    valueLakhs < 0 ? '-' : options?.signed && valueLakhs > 0 ? '+' : '';
  const suffix = options?.includeUnit === false ? '' : ` ${unitLabel(unit, true)}`;
  return `${sign}₹${formatted}${suffix}`;
}

export function formatInrExact(amountInr: number): string {
  return `₹${amountInr.toLocaleString('en-IN')}`;
}

export function formatRawUnitValue(value: number, unit: string): string {
  if (unit === 'rupees') return `₹${value.toLocaleString('en-IN')}`;
  if (unit === 'crores') return `₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Cr`;
  return `₹${value.toLocaleString('en-IN', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} L`;
}

export function formatPercent(
  value: number | null | undefined,
  options?: { signed?: boolean; decimals?: number }
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'Not Available';
  }
  const decimals = options?.decimals ?? 1;
  const formatted = Math.abs(value).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const sign = value < 0 ? '-' : options?.signed && value > 0 ? '+' : '';
  return `${sign}${formatted}%`;
}

export function formatAxisValue(value: number, unit: DisplayUnit): string {
  if (value === 0) return '0';
  if (unit === 'crores') {
    return `₹${value.toFixed(value % 1 === 0 ? 0 : 1)}Cr`;
  }
  return `₹${Math.round(value)}L`;
}

export function formatIsoDateDisplay(dateStr: string): string {
  // Normalize DD/MM/YYYY if encountered in raw audit views
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
    const [d, m, y] = dateStr.split('/');
    return `${y}-${m}-${d}`;
  }
  const dt = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return dateStr;
  return dt.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
