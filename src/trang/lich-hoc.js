import lich from '../../du-lieu/lich-hoc.json';
import duAn from '../../du-lieu/nhom-de-tai.json';
import { coBai } from '../bai-hoc.js';
import { congThuc } from '../chi-so.js';
import { h } from '../h.js';
import { tenLop } from '../vai-tro.js';

const PHAN = [
  { ten: 'Xi măng Portland', tu: 1, den: 4 },
  { ten: 'Gốm sứ', tu: 5, den: 9 },
  { ten: 'Vật liệu tiên tiến', tu: 10, den: 11 },
  { ten: 'Thuyết trình dự án', tu: 12, den: 15 },
];
const LOAI = { 'ly-thuyet': 'Lí thuyết', 'tham-quan': 'Tham quan', 'thuc-hanh': 'Thực hành', 'thuyet-trinh': 'Thuyết trình' };

// Dữ liệu ghi "Như buổi 12": lấy câu hỏi của buổi được nhắc tới.
function cauHoi(b) {
  const m = /^Như buổi (\d+)$/.exec(b.cauHoiVanDe);
  return m ? lich.buoi.find((x) => x.so === Number(m[1])).cauHoiVanDe : b.cauHoiVanDe;
}

function theNhom(phien) {
  if (phien.vaiTro !== 'sinh-vien' || !phien.lop) return null;
  const n = duAn.nhom.find((x) => x.so === phien.sinhVien?.nhom);
  return h('section', { class: 'cua-toi' },
    h('p', { class: 'chao' }, `Chào ${phien.sinhVien?.hoTen ?? 'bạn'}`),
    n
      ? h('p', {}, `Nhóm ${n.so} thuyết trình ở buổi ${n.buoiThuyetTrinh}, lượt ${n.thuTuTrongBuoi}, và phản biện nhóm ${n.phanBienNhom}.`)
      : h('p', {}, 'Bạn chưa có nhóm. Nhóm được chia ở buổi 1.'));
}

export function trangLichHoc(phien) {
  const nhom = duAn.nhom.find((x) => x.so === phien.sinhVien?.nhom);
  const l = phien.lop;
  return [
    h('h1', {}, 'Vật liệu vô cơ'),
    h('p', { class: 'dan' }, '15 buổi, từ clinker xi măng đến men gốm và điện cực pin.',
      l && ` ${tenLop(l)}${l.batDau ? `, từ ${l.batDau} đến ${l.ketThuc}` : ''}.`),
    theNhom(phien),
    phien.vaiTro === 'giang-vien' && h('section', { class: 'cua-toi' },
      h('p', { class: 'chao' }, 'Bạn đang ở vai giảng viên'),
      l
        ? h('p', {}, h('a', { href: '#/lop' }, `Danh sách lớp ${l.maLop}`))
        : h('p', {}, 'Chưa có lớp nào. ', h('a', { href: '#/lop' }, 'Nhập danh sách lớp'), ' để bắt đầu niên khoá.')),
    PHAN.map((p) => h('section', { class: 'phan' },
      h('h2', {}, p.ten),
      h('ol', { class: 'buoi' }, lich.buoi.filter((b) => b.so >= p.tu && b.so <= p.den).map((b) =>
        h('li', { class: b.loai, value: b.so },
          h('details', {},
            h('summary', {},
              h('span', { class: 'so' }, String(b.so)),
              h('span', { class: 'nd' }, congThuc(b.noiDung),
                nhom?.buoiThuyetTrinh === b.so && h('strong', { class: 'nhan' }, 'Nhóm bạn trình bày'))),
            h('div', { class: 'ct' },
              h('p', {}, `${LOAI[b.loai]}. ${b.ngay ? `Ngày ${b.ngay}.` : 'Chưa có ngày học.'}`),
              h('p', { class: 'hoi' }, congThuc(cauHoi(b))),
              coBai(b.so) && h('p', {}, h('a', { href: `#/bai-hoc/${b.so}` }, 'Mở bài học')),
              b.giaoViec.length > 0 && h('ul', {}, b.giaoViec.map((g) => h('li', {}, g)))))))))),
  ];
}
