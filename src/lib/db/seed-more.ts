import { and, eq, gt, inArray } from 'drizzle-orm';
import { createReceipt, openingMoves } from '../services/stock';
import type { DB } from './index';
import { books, bundleBooks, bundles, previews, settings, suppliers } from './schema';

const BUNDLES = [
  { slug: 'kinh-dien-cho-ca-nha', name: 'Kinh điển cho cả nhà', percent: 15, description: 'Bốn cuốn sách cũ hơn một thế kỷ mà trẻ con đọc vẫn thấy hay.', books: ['truyen-co-andersen-tap-1', 'nhung-tam-long-cao-ca', 'hac-tuan-ma-hoi-ki-cua-mot-chu-ngua', 'chuyen-gia-dinh-march-cac-cau-be-cua-jo'] },
  { slug: 'manga-cuoi-tuan', name: 'Manga cuối tuần', percent: 12, description: 'Trinh thám ở Kyoto, một gia đình điệp viên và những trận đấu nảy lửa.', books: ['holmes-o-kyoto-tap-5', 'spy-x-family-tieu-thuyet-buc-chan-dung-gia-dinh', 'dragon-ball-anime-comics-cuoc-chien-giua-cac-vi-than'] },
  { slug: 'nhung-anh-hung-tre-tuoi', name: 'Những anh hùng trẻ tuổi', percent: 10, description: 'Hai câu chuyện có thật, kể ngắn gọn cho người đọc nhỏ tuổi.', books: ['nhung-anh-hung-tre-tuoi-chi-sau-o-con-dao', 'nhung-anh-hung-tre-tuoi-tran-van-on'] },
  { slug: 'zoey-va-xa-xi', name: 'Zoey và Xá xị', percent: 10, description: 'Cô bé mê khoa học, chú mèo và những sinh vật kỳ lạ sau vườn.', books: ['zoey-va-xa-xi-tap-1-keo-deo-va-nhung-chu-rong', 'zoey-va-xa-xi-tap-8-bip-va-hoa-hong'] },
];

const note = (from: string) => `> Trích đoạn mẫu do website tự dịch từ ${from}, tác phẩm đã hết hạn bảo hộ bản quyền. Đây không phải trang in của ấn bản đang bán.`;

/** Các đoạn dưới đây dịch thẳng từ nguyên tác đã thuộc về công chúng, không lấy từ bản dịch của nhà xuất bản nào */
const PREVIEWS: Record<string, string[]> = {
  'hac-tuan-ma-hoi-ki-cua-mot-chu-ngua': [
    `# Ngôi nhà đầu tiên\n\n${note('nguyên tác tiếng Anh năm 1877 của Anna Sewell')}\n\nNơi đầu tiên tôi nhớ rõ là một đồng cỏ rộng và dễ chịu, giữa đồng có một cái ao nước trong. Mấy tán cây râm mát nghiêng mình xuống mặt ao, còn cói và hoa súng mọc ở chỗ nước sâu.\n\nNhìn qua hàng rào phía này là thửa ruộng đã cày, nhìn qua cánh cổng phía kia là ngôi nhà của ông chủ nằm bên đường. Đầu đồng cỏ có một rặng linh sam, cuối đồng cỏ có con suối chảy dưới bờ đất dốc.`,
    'Khi còn nhỏ, tôi sống bằng sữa mẹ vì chưa ăn được cỏ. Ban ngày tôi chạy bên cạnh mẹ, ban đêm tôi nằm sát vào mẹ. Trời nóng, hai mẹ con đứng dưới bóng cây cạnh ao. Trời lạnh, chúng tôi có một túp chuồng ấm áp gần rặng cây.\n\nĐến lúc tôi đủ lớn để ăn cỏ, mẹ tôi ra ngoài làm việc cả ngày và chiều tối mới về.\n\nTrên đồng cỏ còn sáu chú ngựa non nữa. Chúng lớn tuổi hơn tôi, có con đã gần bằng ngựa trưởng thành. Tôi hay chạy cùng chúng và vui lắm. Cả bọn phi vòng quanh cánh đồng, vòng này nối vòng khác, nhanh hết sức có thể.',
    'Đôi khi chúng tôi chơi hơi mạnh, vì mấy chú ngựa kia ngoài phi còn hay cắn và đá.\n\nMột hôm, cả bọn đá nhau khá dữ, mẹ tôi hí gọi tôi lại gần rồi bảo:\n\n“Con hãy chú ý nghe điều mẹ sắp nói. Mấy chú ngựa non ở đây đều là ngựa tốt, nhưng chúng là ngựa kéo xe và dĩ nhiên chưa học phép cư xử. Con thì được sinh ra và nuôi dạy tử tế. Mẹ mong con lớn lên sẽ hiền lành, tốt bụng và không bao giờ học thói xấu. Con hãy làm việc với tấm lòng vui vẻ, nhấc cao chân khi chạy nước kiệu, và đừng bao giờ cắn hay đá, kể cả khi đùa.”\n\nTôi không bao giờ quên lời mẹ dặn.',
  ],
  'cong-chua-nho': [
    `# Sara\n\n${note('nguyên tác tiếng Anh năm 1905 của Frances Hodgson Burnett')}\n\nVào một ngày đông u ám, khi sương mù vàng đục phủ dày trên các con phố London đến mức đèn đường phải thắp lên và cửa kính các hiệu buôn sáng rực như ban đêm, có một cô bé trông rất khác lạ ngồi trong xe ngựa cùng cha, xe chầm chậm đi qua những đại lộ lớn.`,
    'Cô bé ngồi co chân dưới váy, tựa vào người cha đang vòng tay ôm mình, và nhìn qua cửa sổ những người đi đường bằng đôi mắt to, trầm ngâm như một người lớn tuổi.\n\nCô bé còn nhỏ đến mức không ai nghĩ sẽ gặp ánh nhìn ấy trên gương mặt bé xíu của em. Với một đứa trẻ mười hai tuổi, ánh nhìn ấy đã là già dặn, vậy mà Sara Crewe mới lên bảy. Thật ra em lúc nào cũng mơ mộng và nghĩ ngợi những điều lạ lùng. Em không nhớ có khi nào mình không nghĩ về người lớn và thế giới của họ. Em có cảm giác mình đã sống từ rất, rất lâu rồi.',
    'Lúc này em đang nhớ lại chuyến đi biển vừa qua, từ Bombay về đây cùng cha là đại úy Crewe. Em nghĩ đến con tàu lớn, đến những thủy thủ lặng lẽ đi qua đi lại, đến lũ trẻ chơi đùa trên boong tàu nóng rẫy, và đến mấy người vợ trẻ của các sĩ quan hay tìm cách bắt chuyện với em rồi bật cười vì những điều em nói.\n\nTrên hết, em nghĩ thật kỳ lạ biết bao khi mới hôm nào còn ở Ấn Độ dưới nắng gắt, rồi lênh đênh giữa đại dương, mà giờ lại ngồi trong một cỗ xe lạ, đi qua những con phố lạ, nơi ban ngày cũng tối như ban đêm.',
  ],
  'khong-gia-dinh': [
    `# Ở làng\n\n${note('nguyên tác tiếng Pháp năm 1878 của Hector Malot')}\n\nTôi là một đứa trẻ bị bỏ rơi.\n\nNhưng cho đến năm lên tám, tôi vẫn tin rằng mình có mẹ như bao đứa trẻ khác, vì mỗi khi tôi khóc, có một người phụ nữ ôm tôi thật dịu dàng và ru cho đến khi nước mắt tôi ngừng chảy.`,
    'Chưa đêm nào tôi lên giường mà không có người phụ nữ ấy đến hôn tôi. Khi gió tháng Mười hai dán tuyết lên những ô kính trắng xóa, bà ấp hai bàn chân tôi trong tay mình, ngồi sưởi ấm cho tôi và hát một bài hát mà đến giờ tôi còn nhớ được giai điệu cùng đôi câu.\n\nKhi tôi chăn bò dọc những lối cỏ hay ngoài bãi hoang mà gặp mưa giông, bà chạy ra đón, bắt tôi nấp dưới tấm váy len bà kéo lên che kín đầu và vai tôi.',
    'Khi tôi cãi nhau với một đứa bạn, bà bảo tôi kể nỗi ấm ức ra, và gần như lần nào bà cũng tìm được lời hay để an ủi tôi hoặc để nói rằng tôi đúng.\n\nVì tất cả những điều ấy và nhiều điều khác nữa, vì cách bà nói với tôi, cách bà nhìn tôi, vì những cái vuốt ve, vì sự dịu dàng ngay cả trong lời trách mắng, tôi tin rằng bà là mẹ tôi.\n\nVà đây là chuyện tôi đã biết bà chỉ là người nuôi tôi.',
  ],
  'chuyen-rung-xanh': [
    `# Anh em của Mowgli\n\n${note('nguyên tác tiếng Anh năm 1894 của Rudyard Kipling')}\n\nBảy giờ một buổi tối rất ấm trên vùng đồi Seeonee, Sói Cha thức dậy sau giấc nghỉ ban ngày. Nó gãi mình, ngáp, rồi duỗi từng bàn chân để xua cơn ngái ngủ còn vương ở đầu ngón.`,
    'Sói Mẹ nằm gác chiếc mũi xám to lên bốn đứa con đang lăn lộn và kêu ăng ẳng, còn ánh trăng rọi vào miệng hang nơi cả nhà sinh sống.\n\n“Gừ,” Sói Cha nói. “Lại đến giờ đi săn rồi.”\n\nNó sắp phóng xuống đồi thì một cái bóng nhỏ có chiếc đuôi rậm lướt qua cửa hang và rên rỉ:\n\n“Chúc ngài may mắn, hỡi Thủ lĩnh bầy sói. Chúc các cô cậu cao quý may mắn và có hàm răng trắng khỏe, để không bao giờ quên những kẻ đói khát trên đời này.”',
    'Đó là con chó rừng Tabaqui, kẻ liếm đĩa. Loài sói ở Ấn Độ khinh Tabaqui vì nó chạy khắp nơi gây chuyện, mách lẻo, ăn cả giẻ rách và mẩu da nhặt từ đống rác trong làng.\n\nNhưng chúng cũng sợ nó, vì hơn bất cứ con vật nào trong rừng, Tabaqui dễ phát điên. Khi ấy nó quên rằng mình từng biết sợ, cứ thế chạy xuyên rừng và cắn mọi thứ trên đường đi.',
  ],
  'truyen-co-andersen-tap-1': [
    `# Nàng công chúa và hạt đậu\n\n${note('nguyên tác tiếng Đan Mạch năm 1835 của H. C. Andersen')}\n\nNgày xưa có một chàng hoàng tử. Chàng muốn cưới một nàng công chúa, nhưng phải là một nàng công chúa thật sự. Chàng đi khắp thế gian để tìm, mà ở đâu cũng có điều không ổn.`,
    'Công chúa thì nhiều, nhưng có phải công chúa thật hay không, chàng chẳng bao giờ biết chắc, lúc nào cũng thấy có gì đó chưa đúng. Thế là chàng trở về nhà, lòng buồn lắm.\n\nMột buổi tối, trời nổi cơn bão khủng khiếp. Sấm chớp ầm ầm, mưa như trút nước. Có tiếng gõ cổng thành, và nhà vua già ra mở.\n\nĐứng ngoài cổng là một nàng công chúa. Nhưng trời ơi, mưa gió đã khiến nàng trông ra sao! Nước chảy ròng ròng từ tóc và áo quần, chảy vào mũi giày rồi tràn ra ở gót. Vậy mà nàng bảo mình là công chúa thật.',
    '“Rồi ta sẽ biết,” hoàng hậu già nghĩ thầm nhưng không nói gì. Bà vào phòng ngủ, dỡ hết chăn đệm, đặt một hạt đậu xuống đáy giường, rồi xếp hai mươi tấm đệm lên trên hạt đậu, lại thêm hai mươi chiếc chăn lông vịt lên trên đệm.\n\nĐêm ấy công chúa ngủ ở đó. Sáng ra, mọi người hỏi nàng ngủ có ngon không.\n\n“Ôi, tệ lắm!” công chúa đáp. “Cả đêm tôi hầu như không chợp mắt. Có trời mới biết trong giường có thứ gì! Tôi nằm phải một vật cứng, khắp người bầm tím cả lại. Thật kinh khủng!”',
    'Bấy giờ ai cũng thấy nàng là công chúa thật, vì nằm trên hai mươi tấm đệm và hai mươi chiếc chăn mà nàng vẫn thấy cộm một hạt đậu. Không ai có làn da mỏng manh đến thế ngoài một nàng công chúa thật sự.\n\nHoàng tử cưới nàng làm vợ, vì giờ chàng biết chắc mình đã gặp đúng người. Còn hạt đậu được đem vào viện bảo tàng. Nếu chưa ai lấy đi thì nó vẫn còn ở đó.\n\nĐấy, chuyện này mới là chuyện thật.',
  ],
  'nhung-tam-long-cao-ca': [
    `# Ngày đầu tiên đến trường\n\n${note('nguyên tác tiếng Ý năm 1886 của Edmondo De Amicis')}\n\nHôm nay là ngày đầu tiên đến trường. Ba tháng nghỉ ở quê trôi qua như một giấc mơ!\n\nSáng nay mẹ đưa tôi đến trường Baretti để ghi tên vào lớp ba. Tôi vẫn còn nghĩ đến đồng quê nên bước đi chẳng mấy hào hứng.`,
    'Phố nào cũng đầy học trò. Hai hiệu sách chật kín các ông bố bà mẹ mua ba lô, cặp và vở. Trước cổng trường, người đông đến mức bác gác cổng và người lính gác phải vất vả lắm mới giữ được lối đi.\n\nĐến gần cửa, tôi thấy có người chạm vào vai mình. Đó là thầy giáo lớp hai của tôi, lúc nào cũng vui vẻ với mái tóc đỏ rối bù. Thầy nói:\n\n“Vậy là, Enrico, chúng ta chia tay nhau mãi mãi rồi ư?”\n\nTôi biết rõ điều đó, vậy mà những lời ấy vẫn làm lòng tôi se lại.',
  ],
};

/** Xếp các đoạn văn vào từng trang vừa khổ sách, không cắt ngang đoạn */
function paginate(parts: string[], size = 820): string[] {
  const pages: string[] = [];
  for (const p of parts.join('\n\n').split('\n\n')) {
    const last = pages.at(-1);
    if (last !== undefined && last.length + p.length < size) pages[pages.length - 1] = `${last}\n\n${p}`; else pages.push(p);
  }
  return pages;
}

/** Dữ liệu mẫu cho kho, combo và đọc thử. Chỉ chạy một lần, quản trị viên sửa hoặc xóa sau đó thì không bị nạp lại. */
export async function seedMore(db: DB): Promise<boolean> {
  return db.transaction(async tx => {
    const [mark] = await tx.insert(settings).values({ key: 'noi-dung-mau-3', value: true }).onConflictDoNothing().returning();
    if (!mark) return false;
    await openingMoves(tx);
    const rows = await tx.select({ id: books.id, slug: books.slug }).from(books).where(inArray(books.slug, [...BUNDLES.flatMap(b => b.books), ...Object.keys(PREVIEWS)]));
    const id = (slug: string) => rows.find(r => r.slug === slug)?.id;
    for (const [position, { books: slugs, ...values }] of BUNDLES.entries()) {
      const members = slugs.flatMap(s => id(s) ?? []);
      if (members.length !== slugs.length) continue;
      const [row] = await tx.insert(bundles).values({ ...values, position }).onConflictDoNothing().returning();
      if (row) await tx.insert(bundleBooks).values(members.map((bookId, i) => ({ bundleId: row.id, bookId, position: i })));
    }
    for (const [slug, pages] of Object.entries(PREVIEWS)) {
      const bookId = id(slug);
      if (bookId) await tx.insert(previews).values(paginate(pages).map((text, position) => ({ bookId, position, text })));
    }
    // Giá vốn mẫu bằng khoảng 65% giá bán, để trang báo cáo có số liệu lãi
    const unpriced = await tx.select({ id: books.id, price: books.price }).from(books).where(and(eq(books.cost, 0), gt(books.stock, 0)));
    if (unpriced.length) {
      const [supplier] = await tx.insert(suppliers).values({ name: 'Nhà cung cấp mẫu', note: 'Dữ liệu minh họa, không phải công ty có thật' }).onConflictDoNothing().returning();
      await createReceipt(tx as unknown as DB, { supplierId: supplier?.id ?? null, userId: null, note: 'Phiếu nhập mẫu, giá nhập ước tính bằng 65% giá bán', items: unpriced.slice(0, 200).map(b => ({ bookId: b.id, quantity: 10, cost: Math.max(500, Math.round(b.price * .65 / 500) * 500) })) });
    }
    await tx.update(settings).set({ value: new Date().toISOString() }).where(eq(settings.key, 'noi-dung-mau-3'));
    return true;
  });
}
