// Tự nhận bài mới: thêm thư mục noi-dung/tuan-XX/ có ly-thuyet-sinh-vien.md là đủ.
// Mẫu glob chỉ khớp bản sinh viên; bản có đáp án không bao giờ được đóng gói.
const tep = import.meta.glob('/noi-dung/tuan-*/ly-thuyet-sinh-vien.md', { query: '?raw', import: 'default' });
const theoBuoi = new Map(Object.entries(tep).map(([d, tai]) => [Number(/tuan-(\d+)/.exec(d)[1]), tai]));

export const coBai = (so) => theoBuoi.has(so);
export const taiBai = (so) => theoBuoi.get(so)();

// Hình của bài nằm ở noi-dung/tuan-XX/hinh/. SVG được chèn thẳng để dùng chung phông chữ và in nét.
const svg = import.meta.glob('/noi-dung/tuan-*/hinh/*.svg', { query: '?raw', import: 'default' });
const anh = import.meta.glob('/noi-dung/tuan-*/hinh/*.{jpg,jpeg,png,webp}', { query: '?url', import: 'default' });
/** Tải hình của một buổi -> hàm tra theo đường dẫn ghi trong Markdown, ví dụ "hinh/a.svg". */
export async function taiHinh(so) {
  const cua = (kho, khoa) => Object.entries(kho).filter(([d]) => Number(/tuan-(\d+)/.exec(d)[1]) === so)
    .map(async ([d, tai]) => [d.replace(/^.*(?=hinh\/)/, ''), { [khoa]: await tai() }]);
  const bang = new Map(await Promise.all([...cua(svg, 'svg'), ...cua(anh, 'url')]));
  return (duong) => bang.get(duong) ?? null;
}
