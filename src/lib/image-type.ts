import { UserError } from './errors';

/** Nhận dạng ảnh bằng nội dung thật của tệp, không tin tên tệp hay kiểu do trình duyệt khai */
export function imageType(data: Buffer, field = 'file'): string {
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg';
  if (data.subarray(0, 4).toString('latin1') === 'RIFF' && data.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  throw new UserError('Ảnh phải là file PNG, JPG hoặc WebP.', field);
}

export type Picture = { mime: string; data: Buffer };

/** Đọc các ảnh trong một biểu mẫu. Trình duyệt đã thu nhỏ ảnh trước khi gửi, máy chủ vẫn kiểm tra lại. */
export async function readPictures(form: FormData, field: string, max: number, maxBytes = 1024 * 1024): Promise<Picture[]> {
  const files = form.getAll(field).filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > max) throw new UserError(`Gửi tối đa ${max} ảnh.`, field);
  return Promise.all(files.map(async file => {
    if (file.size > maxBytes) throw new UserError(`Mỗi ảnh tối đa ${Math.round(maxBytes / 1024 / 1024 * 10) / 10} MB.`, field);
    const data = Buffer.from(await file.arrayBuffer());
    return { data, mime: imageType(data, field) };
  }));
}
