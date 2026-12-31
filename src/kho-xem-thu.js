// Chỉ dùng khi chạy `npm run dev`: xem giao diện từng vai trò mà không cần Firebase.
// Dữ liệu nằm trong bộ nhớ, tải lại trang là mất. Không có mặt trong bản build.
import { lapLenhGhi } from './danh-sach-lop.js';
import { chonLop, sapXepLop } from './vai-tro.js';

export function taoKhoXemThu(vaiTro) {
  let bao, daChon, stt = 0;
  let dsLop = [
    { maLop: 'XEM-THU-2', namHoc: '2027-2028', hocKi: '2' },
    { maLop: 'XEM-THU-1', namHoc: '2026-2027', hocKi: '2' },
  ];
  const sv = {
    'XEM-THU-2': [1, 2, 3, 4, 5, 6].map((n) => ({ mssv: `THU-${n}`, hoTen: `Sinh viên thử ${n}`, ngaySinh: null, email: `thu${n}@vi.du`, nhom: n < 4 ? 6 : 7 })),
    'XEM-THU-1': [],
  };
  const bang = { buoi: {}, diemDanh: {}, diemCong: {} };
  if (vaiTro === 'sinh-vien') bang.buoi['XEM-THU-2'] = [{ id: 3, diemDanhMo: true, nhan: 'co-mat' }];
  const nghe = new Set();
  const doi = (ten, ma, f) => { bang[ten][ma] = f(bang[ten][ma] ?? []); nghe.forEach((g) => g()); };
  const theoDoi = (ten, ma, loc, nhan) => {
    const g = () => nhan((bang[ten][ma] ?? []).filter((d) => Object.entries(loc).every(([k, v]) => d[k] === v)));
    nghe.add(g); queueMicrotask(g);
    return () => nghe.delete(g);
  };
  const phat = () => {
    if (vaiTro === 'khach') return bao({ vaiTro });
    if (vaiTro === 'chua-xac-minh') return bao({ vaiTro, email: 'xem-thu', dsLop: [], lop: null });
    const ds = sapXepLop(dsLop);
    const lop = chonLop(ds, daChon);
    bao({
      vaiTro, email: 'xem-thu', dsLop: ds, lop, mssvTheoLop: { 'XEM-THU-1': 'THU-1', 'XEM-THU-2': 'THU-1' },
      sinhVien: vaiTro === 'sinh-vien' ? { hoTen: 'Sinh viên xem thử', nhom: lop.maLop === 'XEM-THU-2' ? 6 : null } : null,
    });
  };
  return {
    theoDoi(f) { bao = f; phat(); },
    taiLai: async () => phat(),
    async doiLop(m) { daChon = m; phat(); },
    dangNhap: async () => { vaiTro = 'giang-vien'; phat(); },
    taoTaiKhoan: async () => { vaiTro = 'chua-xac-minh'; phat(); },
    guiXacMinh: async () => {},
    kiemXacMinh: async () => false,
    datLaiMatKhau: async () => {},
    dangXuat: async () => { vaiTro = 'khach'; phat(); },
    docDanhSach: async (m) => [...(sv[m] ?? [])],
    async luuDanhSach(lop, moi) {
      const lenh = lapLenhGhi(moi, sv[lop.maLop] ?? []);
      sv[lop.maLop] = [...lenh.sinhVien, ...lenh.vang];
      dsLop = [...dsLop.filter((l) => l.maLop !== lop.maLop), lop];
      daChon = lop.maLop;
      phat();
      return lenh;
    },
    async xoaSinhVien(m, s) { sv[m] = sv[m].filter((x) => x.mssv !== s.mssv); },

    theoDoiCacBuoi: (m, nhan) => theoDoi('buoi', m, {}, (d) => nhan(new Map(d.map((b) => [b.id, b])))),
    theoDoiDiemDanh: (m, loc, nhan) => theoDoi('diemDanh', m, loc, nhan),
    theoDoiDiemCong: (m, loc, nhan) => theoDoi('diemCong', m, loc, nhan),
    async datBuoi(m, so, v) { doi('buoi', m, (d) => [...d.filter((b) => b.id !== so), { ...d.find((b) => b.id === so), id: so, ...v }]); },
    datMa: async () => {},
    async ghiTrangThai(m, so, ds, trangThai) {
      doi('diemDanh', m, (d) => [...d.filter((x) => x.buoi !== so || !ds.includes(x.mssv)), ...(trangThai ? ds.map((mssv) => ({ mssv, buoi: so, trangThai })) : [])]);
    },
    async diemDanhBangMa(m, so, mssv) { await this.ghiTrangThai(m, so, [mssv], 'co-mat'); return 'co-mat'; },
    daDiemDanh: async (m, so, mssv) => (bang.diemDanh[m] ?? []).find((x) => x.buoi === so && x.mssv === mssv) ?? null,
    async congDiem(m, mssv, buoi) { doi('diemCong', m, (d) => [...d, { id: ++stt, mssv, buoi }]); },
    async xoaDiemCong(m, id) { doi('diemCong', m, (d) => d.filter((x) => x.id !== id)); },
    async luuQuyDoi(m, quyDoi) { dsLop = dsLop.map((l) => (l.maLop === m ? { ...l, quyDoi } : l)); phat(); },
  };
}
