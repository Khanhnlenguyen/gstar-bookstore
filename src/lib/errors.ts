/** Lỗi có thông báo dành cho người dùng. Lỗi khác chỉ hiện thông báo chung. */
export class UserError extends Error {
  constructor(message: string, readonly field?: string) {
    super(message);
    this.name = 'UserError';
  }
}
