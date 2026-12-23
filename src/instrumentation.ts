import type { Instrumentation } from 'next';

/** Lỗi khi dựng trang hoặc chạy API được ghi vào trang quản trị, mục Lỗi hệ thống */
export const onRequestError: Instrumentation.onRequestError = async (error, request) => {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const cause = error instanceof Error ? error : new Error(String(error));
  try {
    const [{ getDb }, { logError }] = await Promise.all([import('./lib/db'), import('./lib/services/insight')]);
    await logError(await getDb(), 'server', { message: cause.message, stack: cause.stack, path: request.path });
  } catch (problem) { console.error('Không ghi được lỗi:', problem); }
};
