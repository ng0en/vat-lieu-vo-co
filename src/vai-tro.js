// Vai trò chỉ để giao diện hiển thị đúng. Quyền thật do firestore.rules quyết định.
export function xacDinhVaiTro(nguoiDung, docGiangVien, docEmail) {
  if (!nguoiDung) return 'khach';
  if (docGiangVien?.role === 'teacher') return 'giang-vien';
  if (!nguoiDung.emailVerified) return 'chua-xac-minh';
  if (Object.keys(docEmail?.lop ?? {}).length) return 'sinh-vien';
  return 'ngoai-lop';
}

const khoa = (l) => `${l.namHoc}|${l.hocKi}|${l.maLop}`;
/** Niên khoá mới nhất đứng đầu. */
export const sapXepLop = (ds) => [...ds].sort((a, b) => (khoa(a) < khoa(b) ? 1 : -1));
export const chonLop = (ds, maDaChon) => ds.find((l) => l.maLop === maDaChon) ?? ds[0] ?? null;
export const tenLop = (l) => `Năm học ${l.namHoc.replace('-', '–')}, học kì ${l.hocKi}`;
