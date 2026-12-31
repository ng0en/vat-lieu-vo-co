// Markdown + công thức -> HTML. HTML thô trong nội dung bị vô hiệu (html: false).
import MarkdownIt from 'markdown-it';
import katex from 'katex';
import { tachChiSo } from './chi-so.js';
import { boDau } from './danh-sach-lop.js';

// Khung nhấn mạnh: > [!ghi-nho] nội dung. Riêng tu-kiem-tra: đoạn đầu là câu hỏi, phần sau là trả lời, bấm mới hiện.
const KHUNG = { 'ghi-nho': 'Ghi nhớ', 'vi-sao': 'Vì sao?', 'cach-lam': 'Cách làm', 'nham-lan': 'Dễ nhầm', 'tu-kiem-tra': 'Tự kiểm tra' };

function gopKhung(s) {
  const mo = [];
  s.tokens.forEach((t, i) => {
    if (t.type === 'blockquote_open') {
      const m = /^\[!([a-z-]+)\]\s*/.exec(s.tokens[i + 2]?.content ?? '');
      if (m && !KHUNG[m[1]]) throw new Error(`Không có loại khung "${m[1]}"`);
      mo.push(m?.[1]);
      if (!m) return;
      const dau = s.tokens[i + 2];
      dau.children[0].content = dau.children[0].content.slice(m[0].length);
      if (!dau.children[0].content && dau.children[1]?.type === 'softbreak') dau.children.splice(0, 2);
      t.type = 'khung_mo'; t.info = m[1];
      if (m[1] === 'tu-kiem-tra') { s.tokens[i + 1].type = 'cau_hoi_mo'; s.tokens[i + 3].type = 'cau_hoi_dong'; }
    } else if (t.type === 'blockquote_close') {
      const loai = mo.pop();
      if (loai) { t.type = 'khung_dong'; t.info = loai; }
    }
  });
}

/** hinh(duongDan) trả về { svg } (mã SVG của mình, chèn thẳng) hoặc { url } (ảnh chụp). */
function taoBo({ nghiemNgat = false, hinh = () => null } = {}) {
  const md = new MarkdownIt({ html: false, linkify: false });
  const toan = (tex, khoi) => katex.renderToString(tex, { displayMode: khoi, throwOnError: nghiemNgat, strict: nghiemNgat ? 'error' : 'ignore' });

  // $...$ trong dòng
  md.inline.ruler.before('escape', 'cong_thuc', (s, im) => {
    if (s.src[s.pos] !== '$') return false;
    const m = /^\$(?![\s$])((?:\\.|[^$\\])+?)(?<!\s)\$(?!\d)/.exec(s.src.slice(s.pos));
    if (!m) return false;
    if (!im) s.push('cong_thuc', '', 0).content = m[1];
    s.pos += m[0].length;
    return true;
  });
  md.renderer.rules.cong_thuc = (t, i) => toan(t[i].content, false);

  // Khối ```latex
  const fenceGoc = md.renderer.rules.fence;
  md.renderer.rules.fence = (t, i, ...r) => (/^(latex|math|tex)$/.test(t[i].info.trim())
    ? `<div class="cong-thuc" tabindex="0">${toan(t[i].content.trim(), true)}</div>\n` : fenceGoc(t, i, ...r));

  md.renderer.rules.table_open = () => '<div class="cuon" tabindex="0"><table>\n';
  md.renderer.rules.table_close = () => '</table></div>\n';

  md.core.ruler.push('khung', gopKhung);
  md.renderer.rules.khung_mo = (t, i) => (t[i].info === 'tu-kiem-tra' ? '<details class="khung tu-kiem-tra">\n'
    : `<aside class="khung ${t[i].info}"><p class="ten-khung">${KHUNG[t[i].info]}</p>\n`);
  md.renderer.rules.khung_dong = (t, i) => (t[i].info === 'tu-kiem-tra' ? '</details>\n' : '</aside>\n');
  md.renderer.rules.cau_hoi_mo = () => `<summary><span class="ten-khung">${KHUNG['tu-kiem-tra']}</span> `;
  md.renderer.rules.cau_hoi_dong = () => '</summary>\n';

  // Đoạn chỉ có một ảnh -> <figure>. Chữ trong [] là chú thích hiện dưới hình.
  md.core.ruler.push('hinh', (s) => {
    s.tokens.forEach((t, i) => {
      if (t.type !== 'inline' || t.children.length !== 1 || t.children[0].type !== 'image' || s.tokens[i - 1].type !== 'paragraph_open') return;
      s.tokens[i - 1].hidden = s.tokens[i + 1].hidden = true;
      t.type = 'hinh';
    });
  });
  md.renderer.rules.hinh = (t, i, tc, env) => {
    const anh = t[i].children[0];
    const src = anh.attrGet('src');
    const f = hinh(src);
    if (!f) {
      if (nghiemNgat) throw new Error(`Thiếu hình ${src}`);
      return `<p class="nhac">Chưa có hình ${md.utils.escapeHtml(src)}</p>\n`;
    }
    const ruot = f.svg ?? `<img src="${md.utils.escapeHtml(f.url)}" alt="${md.utils.escapeHtml(anh.content)}" loading="lazy">`;
    return `<figure>${ruot}<figcaption>${md.renderer.renderInline(anh.children, tc, env)}</figcaption></figure>\n`;
  };

  md.core.ruler.push('chi_so_duoi', (s) => {
    const ha = (ds) => ds.flatMap((t) => {
      if (t.type === 'image') t.children = ha(t.children);
      if (t.type !== 'text') return [t];
      return tachChiSo(t.content).map((d) => {
        const n = new s.Token(d.duoi ? 'chi_so' : 'text', '', 0);
        n.content = d.chu;
        return n;
      });
    });
    for (const k of s.tokens) if (k.children) k.children = ha(k.children);
  });
  md.renderer.rules.chi_so = (t, i) => `<sub>${md.utils.escapeHtml(t[i].content)}</sub>`;
  return md;
}

/** Bài học -> { tieuDe, html, mucLuc: [{ cap, id, html }] } */
export function hienBaiHoc(nguon, tuyChon) {
  const md = taoBo(tuyChon);
  const env = {};
  let tk = md.parse(nguon.replace(/^\uFEFF/, ''), env);
  let tieuDe = '';
  if (tk[0]?.type === 'heading_open' && tk[0].tag === 'h1') { tieuDe = tk[1].content; tk = tk.slice(3); }
  // Dòng "31 thg 12, 2026 · @ten" do công cụ soạn thảo tự thêm.
  if (tk[0]?.type === 'paragraph_open' && /^\d+ thg \d+, \d{4}/.test(tk[1].content)) tk = tk.slice(3);

  const mucLuc = [], daDung = new Set();
  tk.forEach((t, i) => {
    if (t.type !== 'heading_open') return;
    let id = boDau(tk[i + 1].content).replaceAll(' ', '-') || 'muc';
    for (let n = 2, goc = id; daDung.has(id); n++) id = `${goc}-${n}`;
    daDung.add(id);
    t.attrSet('id', id);
    if (t.tag === 'h2' || t.tag === 'h3') mucLuc.push({ cap: Number(t.tag[1]), id, html: md.renderer.renderInline(tk[i + 1].children, md.options, env) });
  });
  return { tieuDe, html: md.renderer.render(tk, md.options, env), mucLuc };
}
