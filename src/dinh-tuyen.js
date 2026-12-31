// Quyền: 'tat-ca' ai cũng xem | 'lop' sinh viên trong lớp và giảng viên | 'giang-vien'
export const TUYEN = [
  { duong: '', ten: 'Lịch học', quyen: 'tat-ca' },
  { duong: 'bai-hoc', ten: 'Bài học', quyen: 'tat-ca', moTa: 'Lí thuyết, ví dụ có lời giải và bài tập của từng buổi.' },
  { duong: 'dap-an', ten: 'Đáp án', quyen: 'lop', moTa: 'Đáp án bài tập, mở theo từng buổi khi giảng viên cho phép.' },
  { duong: 'on-tap', ten: 'Ôn tập', quyen: 'lop', moTa: 'Câu hỏi tự chấm theo buổi: luyện tập và kiểm tra nhanh.' },
  { duong: 'diem-danh', ten: 'Điểm danh', quyen: 'lop', moTa: 'Điểm danh 15 buổi và điểm cộng phát biểu. Nếu bạn vừa quét mã QR, hãy đăng nhập rồi quét lại.' },
  { duong: 'du-an', ten: 'Dự án nhóm', quyen: 'lop', moTa: 'Đề tài, các mốc nộp, lịch thuyết trình và phản biện.' },
  { duong: 'thuc-hanh', ten: 'Thực hành', quyen: 'lop', moTa: 'Hướng dẫn thực hành gốm, phiếu kết quả và phiếu tham quan.' },
  { duong: 'lop', ten: 'Danh sách lớp', quyen: 'giang-vien' },
  { duong: 'dang-nhap', ten: 'Đăng nhập', quyen: 'tat-ca', an: true },
];

export const timTuyen = (hash) => {
  const duong = hash.replace(/^#\/?/, '').split('/')[0];
  return TUYEN.find((t) => t.duong === duong) ?? null;
};

export function duocVao(quyen, vaiTro) {
  if (quyen === 'tat-ca') return true;
  if (quyen === 'lop') return vaiTro === 'sinh-vien' || vaiTro === 'giang-vien';
  return quyen === 'giang-vien' && vaiTro === 'giang-vien';
}
