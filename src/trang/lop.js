import { bangTuVanBan, docDanhSach, docThongTinLop, kiemThongTinLop } from '../danh-sach-lop.js';
import { h } from '../h.js';
import { thongBaoLoi } from '../loi.js';
import { tenLop } from '../vai-tro.js';

const bangSV = (ds, xoa) => h('div', { class: 'cuon', tabindex: 0, role: 'region', 'aria-label': 'Danh sách sinh viên' }, h('table', {},
  h('thead', {}, h('tr', {}, ['Mã SV', 'Họ tên', 'Ngày sinh', 'Nhóm', 'Email', xoa && ''].filter((x) => x != null).map((t) => h('th', {}, t)))),
  h('tbody', {}, ds.map((s) => h('tr', {},
    h('td', {}, s.mssv), h('td', {}, s.hoTen), h('td', {}, s.ngaySinh ?? ''), h('td', {}, s.nhom == null ? '–' : String(s.nhom)), h('td', {}, s.email),
    xoa && h('td', {}, h('button', { class: 'phu nho', type: 'button', 'aria-label': `Xoá ${s.hoTen}`, onclick: () => xoa(s) }, 'Xoá')))))));

const dsLoi = (loi, lop) => loi.length > 0 && h('ul', { class: lop }, loi.map((t) => h('li', {}, t)));

export function trangLop(kho, phien) {
  const xemTruoc = h('div', {});
  const hienCo = h('section', {});
  const thongBao = h('p', { class: 'bao', role: 'alert' });

  async function taiHienCo() {
    if (!phien.lop) return hienCo.replaceChildren(h('p', {}, 'Chưa có lớp nào.'));
    const { maLop } = phien.lop;
    hienCo.replaceChildren(h('p', {}, 'Đang tải danh sách…'));
    try {
      const ds = (await kho.docDanhSach(maLop)).sort((a, b) => a.mssv.localeCompare(b.mssv));
      hienCo.replaceChildren(
        h('h2', {}, `Lớp ${maLop}`),
        h('p', {}, `${tenLop(phien.lop)}. ${ds.length} sinh viên.`),
        bangSV(ds, async (s) => {
          if (!confirm(`Xoá ${s.hoTen} (${s.mssv}) khỏi lớp ${maLop}? Sinh viên này sẽ không vào được lớp nữa.`)) return;
          try { await kho.xoaSinhVien(maLop, s); await taiHienCo(); } catch (e) { thongBao.textContent = thongBaoLoi(e); }
        }));
    } catch (e) { hienCo.replaceChildren(h('p', { class: 'bao' }, thongBaoLoi(e))); }
  }

  function hienXemTruoc(bang) {
    thongBao.textContent = '';
    const kq = docDanhSach(bang);
    if (kq.loi.length) {
      return xemTruoc.replaceChildren(h('p', {}, 'Chưa lưu được. Sửa các lỗi sau trong file rồi chọn lại:'), dsLoi(kq.loi, 'loi'));
    }
    const t = docThongTinLop(bang);
    const mac = t.maLop ? t : { ...t, ...phien.lop };
    const o = (nhan, name, value) => h('label', {}, nhan, h('input', { name, value, required: true }));
    const nut = h('button', { type: 'submit' }, `Lưu ${kq.sinhVien.length} sinh viên`);
    xemTruoc.replaceChildren(h('form', {
      async onsubmit(ev) {
        ev.preventDefault();
        thongBao.textContent = '';
        const f = new FormData(ev.target);
        const lop = Object.fromEntries(['maLop', 'namHoc', 'hocKi'].map((k) => [k, f.get(k).trim()]));
        const loi = kiemThongTinLop(lop);
        if (loi) { thongBao.textContent = loi; return; }
        if (t.batDau) Object.assign(lop, { batDau: t.batDau, ketThuc: t.ketThuc });
        nut.disabled = true;
        // Lưu xong, phiên được tải lại và trang này được vẽ lại với lớp vừa nhập.
        try { await kho.luuDanhSach(lop, kq.sinhVien); } catch (e) { thongBao.textContent = thongBaoLoi(e); nut.disabled = false; }
      },
    },
    h('h2', {}, 'Kiểm tra trước khi lưu'),
    h('div', { class: 'hang' }, o('Mã lớp học phần', 'maLop', mac.maLop), o('Năm học', 'namHoc', mac.namHoc), o('Học kì', 'hocKi', mac.hocKi)),
    h('p', { class: 'ghi' }, 'Mỗi mã lớp học phần là một niên khoá riêng. Trùng mã đã có thì danh sách được cập nhật, không tạo lớp mới.'),
    dsLoi(kq.canhBao, 'canh-bao'), bangSV(kq.sinhVien), nut));
  }

  const oDan = h('textarea', { rows: 5, 'aria-label': 'Bảng dán từ Excel' });
  taiHienCo();
  return [
    h('h1', {}, 'Danh sách lớp'),
    h('p', {}, 'Chọn file danh sách của Phòng Đào tạo (.xlsx) hoặc file .csv. Web tự đọc mã lớp, năm học và học kì. Muốn nhập nhóm, thêm một cột tên “Nhóm”.'),
    h('label', {}, 'File danh sách', h('input', {
      type: 'file', accept: '.xlsx,.csv',
      async onchange(ev) {
        const file = ev.target.files[0];
        if (!file) return;
        xemTruoc.replaceChildren();
        try {
          let bang;
          if (/\.csv$/i.test(file.name)) bang = bangTuVanBan(await file.text());
          else bang = await (await import('read-excel-file/browser')).readSheet(file);
          hienXemTruoc(bang);
        } catch (e) { console.error(e); thongBao.textContent = 'Không đọc được file. Hãy lưu lại dưới dạng .xlsx rồi thử lại.'; }
      },
    })),
    h('details', { class: 'gv' }, h('summary', {}, 'Hoặc dán bảng từ Excel'), oDan,
      h('button', { class: 'phu', type: 'button', onclick: () => hienXemTruoc(bangTuVanBan(oDan.value)) }, 'Đọc bảng')),
    thongBao, xemTruoc, hienCo,
  ];
}
