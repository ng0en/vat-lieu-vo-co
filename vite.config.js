import { globSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// Web là công khai. Nếu ai đó lỡ chép bản có đáp án vào file sinh viên thì dừng build.
const chanDapAn = {
  name: 'chan-dap-an',
  apply: 'build',
  buildStart() {
    for (const f of globSync('noi-dung/tuan-*/ly-thuyet-sinh-vien.md')) {
      if (/đáp án bài|bản có đáp án|bài tập và đáp án/i.test(readFileSync(f, 'utf8').normalize('NFC'))) {
        this.error(`${f} có chứa đáp án. Bỏ đáp án khỏi bản sinh viên rồi build lại.`);
      }
    }
  },
};

// base tương đối: chạy được ở bất kì tên repo nào trên GitHub Pages.
export default defineConfig({ base: './', plugins: [chanDapAn] });
