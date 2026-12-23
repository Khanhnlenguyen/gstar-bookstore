'use client';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-[70dvh] place-items-center p-6 text-center">
      <div><h1 className="text-3xl">Chưa tải được trang</h1><p className="mt-3 max-w-md text-cocoa-soft">Máy chủ hoặc cơ sở dữ liệu đang gặp sự cố. Hãy thử lại sau ít phút.</p><button type="button" className="btn btn-primary mt-6" onClick={reset}>Thử lại</button></div>
    </main>
  );
}
