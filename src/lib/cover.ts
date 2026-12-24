import tones from './tones.json';

/** Bìa đi kèm mã nguồn có thêm bản rộng 360 px, nhẹ bằng một phần ba. Ảnh quản trị viên tải lên thì giữ nguyên. */
const packaged = (image: string) => Object.hasOwn(tones, image);
export const smallCover = (image: string) => packaged(image) ? image.replace('/sach/', '/sach/nho/') : image;
/** Để trình duyệt tự chọn bản nhỏ hay bản lớn theo chỗ hiển thị */
export const coverSet = (image: string, sizes: string) => packaged(image) ? { src: image, srcSet: `${smallCover(image)} 360w, ${image} 560w`, sizes } : { src: image };
