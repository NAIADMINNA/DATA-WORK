import { THAI_MONTHS } from './constants';
import { DocumentItem } from './types';

export function daysElapsed(dateVal?: string): number {
  if (!dateVal) return 0;
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return 0;
  const now = new Date();
  d.setHours(0, 0, 0, 0);
  now.setHours(0, 0, 0, 0);
  return Math.max(0, Math.floor((now.getTime() - d.getTime()) / 86400000));
}

export function isOverdue(doc: DocumentItem): boolean {
  return doc.status !== 'เสร็จสิ้น' && daysElapsed(doc.updatedAt) > 3;
}

export function fmtDateTime(val?: string): string {
  if (!val) return '-';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleString('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function fmtThaiDateLong(date: Date = new Date()): string {
  return date.toLocaleDateString('th-TH', { dateStyle: 'long' });
}

export function getPeriodMonthIndices(period: string): number[] {
  if (period === 'q1') return [0, 1, 2];
  if (period === 'q2') return [3, 4, 5];
  if (period === 'q3') return [6, 7, 8];
  if (period === 'q4') return [9, 10, 11];
  if (period.startsWith('m')) return [Number(period.slice(1))];
  return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
}

export function getPeriodLabel(period: string, year: number): string {
  const be = year + 543;
  if (period === 'q1') return `ไตรมาส 1 (ม.ค. - มี.ค.) ประจำปี พ.ศ. ${be}`;
  if (period === 'q2') return `ไตรมาส 2 (เม.ย. - มิ.ย.) ประจำปี พ.ศ. ${be}`;
  if (period === 'q3') return `ไตรมาส 3 (ก.ค. - ก.ย.) ประจำปี พ.ศ. ${be}`;
  if (period === 'q4') return `ไตรมาส 4 (ต.ค. - ธ.ค.) ประจำปี พ.ศ. ${be}`;
  if (period.startsWith('m')) {
    return `ประจำเดือน${THAI_MONTHS[Number(period.slice(1))]} พ.ศ. ${be}`;
  }
  return `ประจำปี พ.ศ. ${be}`;
}

export function downloadCSV(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
): void {
  const csv =
    '\uFEFF' +
    [headers, ...rows]
      .map((r) =>
        r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
