import { initializeApp } from 'firebase/app';
import {
  connectAuthEmulator, createUserWithEmailAndPassword, getAuth, getIdToken, getIdTokenResult, onAuthStateChanged, reload,
  sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signOut,
} from 'firebase/auth';
import {
  addDoc, collection, connectFirestoreEmulator, deleteDoc, deleteField, doc, getDoc, getDocs, getFirestore,
  onSnapshot, query, serverTimestamp, setDoc, where, writeBatch,
} from 'firebase/firestore';
import { lapLenhGhi } from './danh-sach-lop.js';
import { chonLop, sapXepLop, xacDinhVaiTro } from './vai-tro.js';

const KHOA_LOP = 'vlvc.lop';

export function taoKho(cauHinh) {
  const app = initializeApp(cauHinh);
  const auth = getAuth(app);
  auth.languageCode = 'vi';
  const db = getFirestore(app);
  if (import.meta.env.DEV && import.meta.env.VITE_GIA_LAP) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  const lay = async (...duong) => {
    const d = await getDoc(doc(db, ...duong));
    return d.exists() ? d.data() : null;
  };
  const veTrang = () => ({ url: location.origin + location.pathname });
  let bao = () => {};
  let luot = 0;

  async function taiPhien() {
    const cua = ++luot;
    const nd = auth.currentUser;
    let phien;
    if (!nd) phien = { vaiTro: 'khach' };
    else {
      bao({ vaiTro: 'dang-tai' });
      try {
        const email = (nd.email ?? '').toLowerCase();
        // Vừa xác minh xong thì token cũ vẫn ghi "chưa xác minh", Rules sẽ từ chối: lấy token mới.
        if (nd.emailVerified && !(await getIdTokenResult(nd)).claims.email_verified) await getIdToken(nd, true);
        const gv = await lay('giangVien', nd.uid);
        const docEmail = !gv && nd.emailVerified && email ? await lay('emailSV', email) : null;
        const vaiTro = xacDinhVaiTro(nd, gv, docEmail);
        phien = { vaiTro, email, uid: nd.uid, mssvTheoLop: docEmail?.lop ?? {}, dsLop: [], lop: null, sinhVien: null };
        if (vaiTro === 'giang-vien') {
          phien.dsLop = (await getDocs(collection(db, 'lop'))).docs.map((d) => ({ ...d.data(), maLop: d.id }));
        } else if (vaiTro === 'sinh-vien') {
          const ds = await Promise.all(Object.keys(docEmail.lop).map(async (m) => ({ ...(await lay('lop', m)), maLop: m })));
          phien.dsLop = ds.filter((l) => l.namHoc);
        }
        phien.dsLop = sapXepLop(phien.dsLop);
        phien.lop = chonLop(phien.dsLop, localStorage.getItem(KHOA_LOP));
        if (vaiTro === 'sinh-vien' && phien.lop) {
          phien.sinhVien = await lay('lop', phien.lop.maLop, 'sinhVien', docEmail.lop[phien.lop.maLop]);
        }
      } catch (e) {
        console.error(e);
        phien = { vaiTro: 'loi', loi: e };
      }
    }
    if (cua === luot) bao(phien);
  }

  function theoDoiLoc(ten, maLop, loc, nhan, loi) {
    const dk = Object.entries(loc).map(([k, v]) => where(k, '==', v));
    return onSnapshot(query(collection(db, 'lop', maLop, ten), ...dk),
      (d) => nhan(d.docs.map((x) => ({ ...x.data({ serverTimestamps: 'estimate' }), id: x.id, chuaXacNhan: x.metadata.hasPendingWrites }))), loi);
  }

  return {
    theoDoi(f) { bao = f; onAuthStateChanged(auth, taiPhien); },
    taiLai: taiPhien,
    async doiLop(maLop) { localStorage.setItem(KHOA_LOP, maLop); await taiPhien(); },

    dangNhap: (email, matKhau) => signInWithEmailAndPassword(auth, email, matKhau),
    async taoTaiKhoan(email, matKhau) {
      const { user } = await createUserWithEmailAndPassword(auth, email, matKhau);
      // Gửi lỗi (mất mạng, hết hạn mức) thì tài khoản vẫn có; trang xác minh có nút gửi lại.
      await sendEmailVerification(user, veTrang()).catch((e) => console.error(e));
    },
    guiXacMinh: () => sendEmailVerification(auth.currentUser, veTrang()),
    async kiemXacMinh() {
      await reload(auth.currentUser);
      if (!auth.currentUser.emailVerified) return false;
      await taiPhien();
      return true;
    },
    datLaiMatKhau: (email) => sendPasswordResetEmail(auth, email, veTrang()),
    dangXuat: () => signOut(auth),

    async docDanhSach(maLop) {
      const d = await getDocs(collection(db, 'lop', maLop, 'sinhVien'));
      return d.docs.map((x) => ({ ...x.data(), mssv: x.id }));
    },
    async luuDanhSach(lop, moi) {
      const { maLop, ...thongTin } = lop;
      const lenh = lapLenhGhi(moi, await this.docDanhSach(maLop));
      const b = writeBatch(db);
      b.set(doc(db, 'lop', maLop), thongTin, { merge: true });
      for (const e of lenh.xoaEmail) b.set(doc(db, 'emailSV', e), { lop: { [maLop]: deleteField() } }, { merge: true });
      for (const { mssv, ...sv } of lenh.sinhVien) {
        b.set(doc(db, 'lop', maLop, 'sinhVien', mssv), sv, { merge: true });
        b.set(doc(db, 'emailSV', sv.email), { lop: { [maLop]: mssv } }, { merge: true });
      }
      await b.commit();
      localStorage.setItem(KHOA_LOP, maLop);
      await taiPhien();
      return lenh;
    },
    // --- Điểm danh. theoDoi* trả về hàm ngừng theo dõi.
    theoDoiCacBuoi: (maLop, nhan, loi) => onSnapshot(collection(db, 'lop', maLop, 'buoi'),
      (d) => nhan(new Map(d.docs.map((x) => [Number(x.id), x.data()]))), loi),
    theoDoiDiemDanh: (maLop, loc, nhan, loi) => theoDoiLoc('diemDanh', maLop, loc, nhan, loi),
    theoDoiDiemCong: (maLop, loc, nhan, loi) => theoDoiLoc('diemCong', maLop, loc, nhan, loi),
    datBuoi: (maLop, so, giaTri) => setDoc(doc(db, 'lop', maLop, 'buoi', String(so)), giaTri, { merge: true }),
    datMa: (maLop, so, ma, truoc) => setDoc(doc(db, 'lop', maLop, 'buoi', String(so), 'ma', 'hienTai'), { ma, truoc, luc: serverTimestamp() }),
    async ghiTrangThai(maLop, so, dsMssv, trangThai) {
      const b = writeBatch(db);
      for (const mssv of dsMssv) {
        const d = doc(db, 'lop', maLop, 'diemDanh', `${so}-${mssv}`);
        if (trangThai) b.set(d, { mssv, buoi: so, trangThai, luc: serverTimestamp() }, { merge: true });
        else b.delete(d);
      }
      await b.commit();
    },
    async diemDanhBangMa(maLop, so, mssv, ma) {
      const { nhan } = (await lay('lop', maLop, 'buoi', String(so))) ?? {};
      await setDoc(doc(db, 'lop', maLop, 'diemDanh', `${so}-${mssv}`), {
        mssv, buoi: so, trangThai: nhan ?? 'co-mat', luc: serverTimestamp(), ma,
      });
      return nhan;
    },
    daDiemDanh: async (maLop, so, mssv) => (await getDocs(query(collection(db, 'lop', maLop, 'diemDanh'),
      where('mssv', '==', mssv)))).docs.map((x) => x.data()).find((x) => x.buoi === so) ?? null,
    congDiem: (maLop, mssv, buoi) => addDoc(collection(db, 'lop', maLop, 'diemCong'), { mssv, buoi, luc: serverTimestamp() }),
    xoaDiemCong: (maLop, id) => deleteDoc(doc(db, 'lop', maLop, 'diemCong', id)),
    async luuQuyDoi(maLop, quyDoi) {
      await setDoc(doc(db, 'lop', maLop), { quyDoi }, { merge: true });
      await taiPhien();
    },

    async xoaSinhVien(maLop, sv) {
      const b = writeBatch(db);
      b.delete(doc(db, 'lop', maLop, 'sinhVien', sv.mssv));
      b.set(doc(db, 'emailSV', sv.email), { lop: { [maLop]: deleteField() } }, { merge: true });
      await b.commit();
    },
  };
}
