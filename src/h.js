// Tạo phần tử DOM. Chuỗi luôn thành text node, nên dữ liệu người dùng không chèn được HTML.
export function h(the, thuocTinh = {}, ...con) {
  const e = document.createElement(the);
  for (const [k, v] of Object.entries(thuocTinh ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...con.flat(Infinity).filter((c) => c != null && c !== false));
  return e;
}
