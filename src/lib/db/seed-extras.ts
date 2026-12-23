import { eq, inArray } from 'drizzle-orm';
import type { DB } from './index';
import { books, collectionBooks, collections, flashItems, flashSales, posts, settings } from './schema';

const COLLECTIONS = [
  { slug: 'doc-cung-con', name: 'Đọc cùng con', description: 'Những câu chuyện vừa đủ dài để đọc thành tiếng trước giờ ngủ, có mèo, có rồng và có cả một trang trại dế.', books: ['zoey-va-xa-xi-tap-1-keo-deo-va-nhung-chu-rong', 'zoey-va-xa-xi-tap-8-bip-va-hoa-hong', 'mia-va-trang-trai-de-cua-noi', 'co-be-matilda', 'nguoi-cap-rang-ham-xay-lua', 'cong-chua-nho', 'con-chim-mat-tich'] },
  { slug: 'kinh-dien-qua-nhieu-the-he', name: 'Kinh điển qua nhiều thế hệ', description: 'Sách mà có thể bố mẹ bạn cũng từng đọc, trong bản in mới.', books: ['khong-gia-dinh', 'hac-tuan-ma-hoi-ki-cua-mot-chu-ngua', 'chuyen-rung-xanh', 'chuyen-gia-dinh-march-cac-cau-be-cua-jo', 'truyen-co-andersen-tap-1', 'sieu-trom-quan-tu-arsene-lupin', 'nhung-tam-long-cao-ca'] },
  { slug: 'su-viet-ke-lai', name: 'Sử Việt kể lại', description: 'Từ kinh thành Thăng Long đến Côn Đảo, lịch sử hiện lên qua những con người rất trẻ.', books: ['nguoi-thang-long', 'nhung-anh-hung-tre-tuoi-chi-sau-o-con-dao', 'nhung-anh-hung-tre-tuoi-tran-van-on', 'doi-thieu-nien-du-kich-dinh-bang', 'vo-quang-mot-doi-tho-van'] },
  { slug: 'the-gioi-manga', name: 'Thế giới manga', description: 'Hải tặc, nhẫn giả, gia đình điệp viên và một chú mèo rất ú.', books: ['one-piece-tap-32', 'naruto-tap-70', 'spy-x-family-tap-5', 'chu-gia-nuoi-meo-u-tap-3', 'pokemon-special-sun-moon', 'holmes-o-kyoto-tap-5', 'one-piece-film-strong-world-tap-2'] },
];

const FLASH: [string, number][] = [
  ['one-piece-tap-32', 19_000], ['naruto-tap-70', 19_000], ['khong-gia-dinh', 115_000], ['co-be-matilda', 45_000], ['chuyen-rung-xanh', 52_000],
  ['chu-gia-nuoi-meo-u-tap-3', 37_000], ['cong-chua-nho', 55_000], ['spy-x-family-tap-5', 19_000],
];

const POSTS = [
  {
    slug: 'thoi-quen-doc-hai-muoi-phut-moi-toi', title: 'Thói quen đọc hai mươi phút mỗi tối', excerpt: 'Không cần một buổi tối rảnh rỗi. Chỉ cần một cuốn sách đặt đúng chỗ và một khoảng thời gian đủ ngắn để không ngại bắt đầu.',
    books: ['tren-doi-mo-mat-va-mo', 'nguoi-ke-chuyen-cuoi-cung', 'cong-chua-nho'],
    body: `Nhiều người muốn đọc nhiều hơn nhưng chờ mãi không có lúc nào thật rảnh. Cách dễ hơn là chọn một khoảng ngắn, cố định, và giữ nó mỗi ngày.

## Đặt sách ở nơi bạn sẽ thấy

Cuốn sách nằm trên gối dễ được mở ra hơn cuốn sách nằm trên kệ. Trước khi rời phòng buổi sáng, hãy để sẵn sách ở chỗ bạn ngồi hoặc nằm vào buổi tối.

## Đổi chỗ cho điện thoại

Để điện thoại sạc ở bên kia phòng trong hai mươi phút đó. Nếu cần đồng hồ, hãy dùng một chiếc đồng hồ thật.

## Dừng lại khi còn đang hay

- Đọc hết hai mươi phút thì gấp sách, kể cả khi đang giữa chương.
- Kẹp dấu trang ở đúng dòng đang đọc.
- Tối hôm sau, bạn sẽ muốn mở sách để biết chuyện gì xảy ra tiếp theo.

Với tốc độ đọc thong thả, hai mươi phút mỗi tối đủ để đọc xong một cuốn hai trăm trang trong khoảng hai tuần.`,
  },
  {
    slug: 'lan-dau-doc-manga', title: 'Lần đầu đọc manga: bắt đầu từ trang nào?', excerpt: 'Manga được lật từ phải sang trái. Vài phút làm quen là bạn sẽ đọc trôi chảy như truyện tranh thông thường.',
    books: ['one-piece-tap-32', 'naruto-tap-70', 'spy-x-family-tap-5', 'chu-gia-nuoi-meo-u-tap-3'],
    body: `Phần lớn manga xuất bản tại Việt Nam giữ nguyên chiều đọc của bản gốc. Nếu mở sách ra và thấy trang cuối, bạn chỉ cần lật ngược cuốn sách lại.

## Thứ tự đọc trong một trang

- Bắt đầu từ khung ở góc trên bên phải.
- Đi sang trái cho đến hết hàng, rồi xuống hàng dưới và lại bắt đầu từ bên phải.
- Trong mỗi khung, đọc bong bóng thoại bên phải trước.

## Nên bắt đầu từ tập mấy?

Truyện dài như One Piece hay Naruto nên đọc từ tập 1, vì các sự kiện nối tiếp nhau. Truyện gồm những mẩu chuyện ngắn như Chú già nuôi mèo ú thì có thể mở bất kỳ tập nào.

## Giữ sách luôn đẹp

Giấy manga khá mỏng và dễ ngả màu. Hãy để sách ở nơi khô, tránh nắng chiếu trực tiếp và đừng xếp chồng quá cao.`,
  },
  {
    slug: 'giu-sach-ben-dep-trong-mua-am', title: 'Giữ sách bền đẹp trong mùa ẩm', excerpt: 'Độ ẩm là kẻ thù lớn nhất của tủ sách. Dưới đây là những việc nhỏ giúp trang giấy không bị cong và ố.',
    books: ['truyen-co-andersen-tap-1', 'khong-gia-dinh', 'chuyen-gia-dinh-march-cac-cau-be-cua-jo'],
    body: `Giấy hút ẩm rất nhanh. Khi trời nồm, mép trang dễ cong lên, bìa bong và trên giấy xuất hiện những đốm nâu.

## Chọn chỗ đặt kệ

- Kê kệ cách tường vài phân để không khí lưu thông.
- Tránh tường nhà tắm và chỗ gần cửa sổ hay bị mưa hắt.
- Dựng sách thẳng đứng, vừa tay rút. Ép quá chặt sẽ làm hỏng gáy.

## Chăm sóc định kỳ

Mỗi tháng một lần, hãy lấy sách ra, lau bụi trên mép giấy bằng khăn khô và lật nhanh các trang cho thoáng. Bạn có thể đặt vài gói hút ẩm ở góc kệ và thay khi chúng đã no nước.

## Nếu sách đã bị ướt

Đừng sấy nóng. Hãy lót giấy thấm vào giữa các trang, để sách ở nơi có gió nhẹ rồi thay giấy thấm vài giờ một lần. Khi sách gần khô, ép dưới vật nặng để trang giấy phẳng lại.`,
  },
];

/** Nội dung cho các chức năng mới. Chạy đúng một lần, kể cả khi cửa hàng đã có dữ liệu từ trước. */
export async function seedExtras(db: DB): Promise<boolean> {
  return db.transaction(async tx => {
    const [mark] = await tx.insert(settings).values({ key: 'noi-dung-mau-2', value: true }).onConflictDoNothing().returning();
    if (!mark) return false;
    const wanted = [...new Set([...COLLECTIONS.flatMap(c => c.books), ...POSTS.flatMap(p => p.books), ...FLASH.map(f => f[0])])];
    const rows = await tx.select({ id: books.id, slug: books.slug, price: books.price }).from(books).where(inArray(books.slug, wanted));
    const find = (slug: string) => rows.find(r => r.slug === slug);
    const ids = (slugs: string[]) => slugs.flatMap(s => find(s)?.id ?? []);

    for (const [position, { books: slugs, ...values }] of COLLECTIONS.entries()) {
      const members = ids(slugs);
      const [row] = members.length ? await tx.insert(collections).values({ ...values, position }).onConflictDoNothing().returning() : [];
      if (row) await tx.insert(collectionBooks).values(members.map((bookId, i) => ({ collectionId: row.id, bookId, position: i })));
    }
    for (const [i, { books: slugs, ...values }] of POSTS.entries()) {
      await tx.insert(posts).values({ ...values, bookIds: ids(slugs), createdAt: new Date(Date.now() - i * 3 * 86400_000) }).onConflictDoNothing();
    }
    const offers = FLASH.flatMap(([slug, price]) => { const book = find(slug); return book && price < book.price ? [{ bookId: book.id, price, quota: 20 }] : []; });
    if (offers.length && !(await tx.select({ id: flashSales.id }).from(flashSales).limit(1)).length) {
      const [sale] = await tx.insert(flashSales).values({ name: 'Đêm sao giá tốt', startsAt: new Date(), endsAt: new Date(Date.now() + 9 * 86400_000) }).returning();
      await tx.insert(flashItems).values(offers.map(o => ({ ...o, saleId: sale!.id })));
    }
    await tx.update(settings).set({ value: new Date().toISOString() }).where(eq(settings.key, 'noi-dung-mau-2'));
    return true;
  });
}
