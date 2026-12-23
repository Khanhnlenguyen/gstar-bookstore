import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { UserError } from './errors';
import { fold } from './text';

const MAX_ROWS = 2000;
const MAX_COLUMNS = 30;
const MAX_XML = 12 * 1024 * 1024;

const decode = (text: string) => text.replace(/&(?:#x([\da-f]+)|#(\d+)|(amp|lt|gt|quot|apos));/gi, (_, hex, dec, name) =>
  hex ? String.fromCodePoint(Number.parseInt(hex, 16)) : dec ? String.fromCodePoint(Number(dec)) : ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" } as Record<string, string>)[name.toLowerCase()]!);
const encode = (text: string) => text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const textIn = (xml: string) => [...xml.replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m => decode(m[1]!)).join('');
const columnAt = (name: string) => [...name].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;

function readXlsx(data: Uint8Array): string[][] {
  const wanted = /^xl\/(sharedStrings\.xml|worksheets\/sheet\d+\.xml)$/;
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(data, { filter: file => {
      if (!wanted.test(file.name)) return false;
      if (file.originalSize > MAX_XML) throw new UserError('Tệp Excel quá lớn. Mỗi lần nhập tối đa 2.000 dòng.', 'file');
      return true;
    } });
  } catch (error) { throw error instanceof UserError ? error : new UserError('Không đọc được tệp Excel này. Hãy lưu lại dưới dạng .xlsx rồi thử lại.', 'file'); }
  const sheet = Object.keys(files).filter(n => n.includes('worksheets')).sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0]))[0];
  if (!sheet) throw new UserError('Tệp Excel không có trang tính nào.', 'file');
  const shared = files['xl/sharedStrings.xml'] ? [...strFromU8(files['xl/sharedStrings.xml']).matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => textIn(m[1]!)) : [];
  const rows: string[][] = [];
  for (const [, body] of strFromU8(files[sheet]!).matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    if (rows.length > MAX_ROWS) throw new UserError('Mỗi lần nhập tối đa 2.000 dòng.', 'file');
    const row: string[] = [];
    for (const [, attributes, inner = ''] of body!.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const at = columnAt(attributes!.match(/\br="([A-Z]+)\d+"/)?.[1] ?? '');
      const index = at >= 0 ? at : row.length;
      if (index >= MAX_COLUMNS) continue;
      const type = attributes!.match(/\bt="(\w+)"/)?.[1];
      const value = inner.match(/<v>([\s\S]*?)<\/v>/)?.[1] ?? '';
      row[index] = (type === 's' ? shared[Number(value)] ?? '' : type === 'inlineStr' ? textIn(inner) : decode(value)).trim();
    }
    rows.push(Array.from(row, v => v ?? ''));
  }
  return rows;
}

function readCsv(text: string): string[][] {
  const first = text.split('\n', 1)[0] ?? '';
  const comma = ['\t', ';', ','].map(c => [c, first.split(c).length] as const).sort((a, b) => b[1] - a[1])[0]![0];
  const rows: string[][] = [[]];
  let value = '';
  let quoted = false;
  const push = () => { rows.at(-1)!.push(value.trim()); value = ''; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) { if (c !== '"') value += c; else if (text[i + 1] === '"') { value += '"'; i++; } else quoted = false; }
    else if (c === '"' && !value.trim()) { quoted = true; value = ''; }
    else if (c === comma) push();
    else if (c === '\n') { push(); if (rows.length > MAX_ROWS + 1) throw new UserError('Mỗi lần nhập tối đa 2.000 dòng.', 'file'); rows.push([]); }
    else if (c !== '\r') value += c;
  }
  push();
  return rows;
}

/** Đọc .xlsx hoặc .csv thành các dòng, dùng dòng đầu làm tên cột */
export async function readTable(file: File): Promise<Record<string, string>[]> {
  if (!file.size) throw new UserError('Vui lòng chọn tệp Excel hoặc CSV.', 'file');
  if (file.size > 2 * 1024 * 1024) throw new UserError('Tệp tối đa 2 MB.', 'file');
  const data = new Uint8Array(await file.arrayBuffer());
  const rows = data[0] === 0x50 && data[1] === 0x4b ? readXlsx(data) : readCsv(new TextDecoder('utf-8').decode(data).replace(/^\ufeff/, ''));
  const [head = [], ...body] = rows.filter(r => r.some(Boolean));
  const names = head.map(h => fold(h).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim());
  return body.map(row => Object.fromEntries(names.flatMap((name, i) => name ? [[name, (row[i] ?? '').normalize('NFC')]] : [])));
}

/** '45.000', '45,000 ₫', '45000.0' -> 45000. Ô trống trả về null, sai định dạng trả về NaN. */
export function readNumber(value: string | undefined): number | null {
  const text = (value ?? '').replace(/[\s₫đ]|vnd/gi, '');
  if (!text) return null;
  if (/^\d{1,3}([.,]\d{3})+$/.test(text)) return Number(text.replace(/[.,]/g, ''));
  return /^\d+(\.0+)?$/.test(text) ? Math.round(Number(text)) : NaN;
}

const letter = (i: number) => String.fromCharCode(65 + i);
/** Tệp .xlsx một trang tính, dòng đầu in đậm. Dùng làm tệp mẫu. */
export function writeXlsx(rows: (string | number)[][], widths: number[]): Uint8Array {
  const cell = (v: string | number, r: number, c: number) => typeof v === 'number' ? `<c r="${letter(c)}${r + 1}"><v>${v}</v></c>` : `<c r="${letter(c)}${r + 1}" t="inlineStr"${r ? '' : ' s="1"'}><is><t xml:space="preserve">${encode(v)}</t></is></c>`;
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const office = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  return zipSync(Object.fromEntries(Object.entries({
    '[Content_Types].xml': `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    '_rels/.rels': `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${office}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `<workbook xmlns="${main}" xmlns:r="${office}"><sheets><sheet name="Dữ liệu" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${office}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${office}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': `<styleSheet xmlns="${main}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf fontId="0" xfId="0"/><xf fontId="1" xfId="0" applyFont="1"/></cellXfs></styleSheet>`,
    'xl/worksheets/sheet1.xml': `<worksheet xmlns="${main}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.map((r, i) => `<row r="${i + 1}">${r.map((v, c) => cell(v, i, c)).join('')}</row>`).join('')}</sheetData></worksheet>`,
  }).map(([name, xml]) => [name, strToU8(head + xml)])));
}
