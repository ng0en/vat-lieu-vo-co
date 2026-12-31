import 'katex/dist/katex.min.css';
import lich from '../../du-lieu/lich-hoc.json';
import { coBai, taiBai, taiHinh } from '../bai-hoc.js';
import { congThuc } from '../chi-so.js';
import { h } from '../h.js';
import { hienBaiHoc } from '../hien-thi.js';

const tuHtml = (the, thuocTinh, html) => { const e = h(the, thuocTinh); e.innerHTML = html; return e; };

function danhSach() {
  return [
    h('h1', {}, 'Bài học'),
    h('p', { class: 'dan' }, 'Lí thuyết, ví dụ có lời giải và bài tập của các buổi lí thuyết.'),
    h('ol', { class: 'buoi' }, lich.buoi.filter((b) => b.loai === 'ly-thuyet' || coBai(b.so)).map((b) => {
      const ruot = [h('span', { class: 'so' }, String(b.so)), h('span', { class: 'nd' }, congThuc(b.noiDung), !coBai(b.so) && h('span', { class: 'chua' }, 'Chưa có nội dung'))];
      return h('li', { class: b.loai, value: b.so }, coBai(b.so) ? h('a', { class: 'dong', href: `#/bai-hoc/${b.so}` }, ruot) : h('div', { class: 'dong mo-nhat' }, ruot));
    })),
  ];
}

export async function trangBaiHoc(thamSo) {
  if (!thamSo) return danhSach();
  const so = Number(thamSo);
  if (!coBai(so)) return [h('h1', {}, 'Chưa có bài này'), h('p', {}, 'Nội dung buổi này chưa được đăng. ', h('a', { href: '#/bai-hoc' }, 'Xem các bài đã có'))];
  const [nguon, hinh] = await Promise.all([taiBai(so), taiHinh(so)]);
  const bai = hienBaiHoc(nguon, { hinh });
  const mucLuc = h('details', { class: 'muc-luc', open: matchMedia('(min-width: 64rem)').matches },
    h('summary', {}, 'Mục lục'),
    h('nav', { 'aria-label': 'Mục lục bài học' }, h('ol', {}, bai.mucLuc.map((m) =>
      h('li', { class: `cap-${m.cap}` }, tuHtml('a', { href: `#/bai-hoc/${so}/${m.id}` }, m.html))))));
  return [
    h('div', { class: 'dau-bai' },
      h('a', { href: '#/bai-hoc' }, 'Tất cả bài học'),
      h('button', { class: 'phu', type: 'button', onclick: () => print() }, 'In hoặc lưu PDF')),
    h('h1', {}, bai.tieuDe),
    h('div', { class: 'khung-bai' }, mucLuc, tuHtml('article', { class: 'bai' }, bai.html)),
  ];
}
