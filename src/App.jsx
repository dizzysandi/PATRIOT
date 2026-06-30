import React, { useState, useEffect } from 'react';
import { 
  ClipboardCopy, 
  CheckCircle2, 
  FileText, 
  Settings2, 
  Cloud, 
  CloudOff, 
  Loader2, 
  LogOut, 
  User 
} from 'lucide-react';

// Firebase Imports
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signOut, 
  onAuthStateChanged, 
  signInAnonymously, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword 
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  collection, 
  onSnapshot, 
  addDoc 
} from 'firebase/firestore';

// Setup Firebase di luar komponen
let app, auth, db, appId, isPreviewEnv = false;
try {
  // Menggunakan konfigurasi Firebase bawaan environment jika tersedia (untuk kompatibilitas Immersive),
  // atau fallback ke konfigurasi kustom Anda.
  let firebaseConfig;
  if (typeof __firebase_config !== 'undefined') {
      firebaseConfig = JSON.parse(__firebase_config);
      isPreviewEnv = true;
  } else {
      firebaseConfig = {
        apiKey: "AIzaSyD6IO17Hr21FYvQvSOD1f68lQbXRB_Tu30",
        authDomain: "nomor-surat-keluar.firebaseapp.com",
        projectId: "nomor-surat-keluar",
        storageBucket: "nomor-surat-keluar.firebasestorage.app",
        messagingSenderId: "24095261807",
        appId: "1:24095261807:web:382b7e598bfc4ffc09b99a",
        measurementId: "G-C8VRLHZGR4"
      };
  }
  
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  appId = typeof __app_id !== 'undefined' ? __app_id : 'nomor-surat-keluar-app';
} catch (error) {
  console.warn("Firebase berjalan dalam mode Offline/Lokal karena config belum lengkap.");
}

// --- Fungsi Helper Path Firestore (Sandbox vs Produksi) ---
const getDbCollection = (colName) => {
  if (isPreviewEnv) return collection(db, 'artifacts', appId, 'public', 'data', colName);
  return collection(db, colName); // Gunakan root collection standar jika dihosting sendiri
};
const getDbDoc = (colName, docId) => {
  if (isPreviewEnv) return doc(db, 'artifacts', appId, 'public', 'data', colName, docId);
  return doc(db, colName, docId);
};

const klasifikasiData = [
  {
    kode: "PR", nama: "PERENCANAAN",
    kategori: [
      { id: "PR 01", nama: "Kebijakan dan Strategis Pembangunan", sub: [ {id: "01.01", nama: "Rencana pembangunan jangka panjang"}, {id: "01.02", nama: "Rencana pembangunan jangka menengah"}, {id: "01.03", nama: "Rencana strategis kementerian"}, {id: "01.04", nama: "Rencana strategis satuan kerja"}, {id: "01.05", nama: "Pertemuan Tiga Pihak (Trilateral Meeting)"}, {id: "01.06", nama: "Rencana kerja"}, {id: "01.07", nama: "Rencana kerja dan anggaran"} ]},
      { id: "PR 02", nama: "Evaluasi Program", sub: [ {id: "02.01", nama: "Evaluasi dan Kinerja Kementerian"}, {id: "02.02", nama: "Evaluasi dan Kinerja Satuan Kerja"} ]},
      { id: "PR 03", nama: "Akuntabilitas Kinerja Instansi Pemerintah", sub: [] },
      { id: "PR 04", nama: "Pelaporan", sub: [ {id: "04.01", nama: "Laporan Tetap Periodik"}, {id: "04.02", nama: "Laporan Tahunan"}, {id: "04.03", nama: "Laporan Insidentil"} ]},
      { id: "PR 05", nama: "Rapat Kerja", sub: [ {id: "05.01", nama: "Rapat Kerja dengan DPR"}, {id: "05.02", nama: "Rapat Kerja Tingkat Kementerian"}, {id: "05.03", nama: "Rapat Kerja Unit Utama/Teknis"}, {id: "05.04", nama: "Rapat Kerja Tingkat Kanwil"}, {id: "05.05", nama: "Rapat Pimpinan"}, {id: "05.06", nama: "Rapat staf"} ]},
      { id: "PR 06", nama: "Sidang Kabinet", sub: [ {id: "06.01", nama: "Sidang kabinet terbatas"}, {id: "06.02", nama: "Sidang Kabinet Paripurna"} ]},
      { id: "PR 07", nama: "Penetapan kinerja", sub: [ {id: "07.01", nama: "Perjanjian Kinerja JPT Utama/Madya"}, {id: "07.02", nama: "Perjanjian Kinerja JPT Pratama ke Bawah"} ]}
    ]
  },
  {
    kode: "KU", nama: "KEUANGAN",
    kategori: [
      { id: "KU 01", nama: "Pelaksanaan Anggaran", sub: [ {id: "01.01", nama: "Pedoman, Petunjuk, Administrasi"}, {id: "01.02", nama: "DIPA"}, {id: "01.03", nama: "PNBP"} ]},
      { id: "KU 02", nama: "Tata Usaha Keuangan", sub: [ {id: "02.01", nama: "Pedoman & Petunjuk Administrasi"}, {id: "02.02", nama: "Penatausahaan Hibah"}, {id: "02.03", nama: "Pejabat Perbendaharaan Negara"}, {id: "02.04", nama: "Penyelesaian Kerugian Negara"}, {id: "02.05", nama: "Penatausahaan Rekening Pemerintah"} ]},
      { id: "KU 03", nama: "Perbendaharaan", sub: [ {id: "03.01", nama: "Pertanggungjawaban Belanja"}, {id: "03.02", nama: "Buku Kas Umum & Pembantu"}, {id: "03.03", nama: "LPJ Bendahara Pengeluaran"}, {id: "03.04", nama: "LPJ Bendahara Penerimaan"}, {id: "03.05", nama: "Penerimaan Negara Pajak"} ]},
      { id: "KU 04", nama: "Akuntansi dan Pelaporan", sub: [ {id: "04.01", nama: "Laporan Keuangan"}, {id: "04.02", nama: "Rekonsiliasi & Data Laporan Keuangan"}, {id: "04.03", nama: "Penyelesaian Temuan BPK & Itjen"} ]}
    ]
  },
  {
    kode: "OT", nama: "ORGANISASI DAN TATA LAKSANA",
    kategori: [
      { id: "OT 01", nama: "Organisasi dan Tata Kerja", sub: [ {id: "01.01", nama: "Kementerian"}, {id: "01.02", nama: "Kantor Wilayah"}, {id: "01.03", nama: "UPT"}, {id: "01.04", nama: "Evaluasi Kelembagaan"} ]},
      { id: "OT 02", nama: "Ketatalaksanaan", sub: [ {id: "02.01", nama: "Standarisasi Sarana Kerja"}, {id: "02.02", nama: "Sistem, Prosedur, dan Metode Kerja"}, {id: "02.03", nama: "Analisa dan Uraian Jabatan"} ]},
      { id: "OT 03", nama: "Reformasi Birokrasi", sub: [ {id: "03.01", nama: "Penilaian Mandiri Pelaksanaan RB"}, {id: "03.02", nama: "Zona Integritas"}, {id: "03.03", nama: "Evaluasi Reformasi Birokrasi"} ]},
      { id: "OT 04", nama: "Instruksi Menteri", sub: [] }
    ]
  },
  {
    kode: "SA", nama: "SUMBER DAYA MANUSIA APARATUR",
    kategori: [
      { id: "SA 01", nama: "Formasi SDM Aparatur", sub: [{id:"01.01", nama:"Inventarisasi/Peta Jabatan"}, {id:"01.02", nama:"Evaluasi Jabatan"}, {id:"01.03", nama:"Usulan Formasi"}, {id:"01.04", nama:"Alokasi Formasi"}] },
      { id: "SA 02", nama: "Penerimaan/Pengadaan SDM Aparatur", sub: [{id:"02.01", nama:"Proses Penerimaan SDM Aparatur"}, {id:"02.02", nama:"Berkas Lamaran Tidak Diterima"}, {id:"02.03", nama:"SK CASN/ASN Kolektif"}, {id:"02.04", nama:"Penerimaan dari Sekolah Kedinasan"}, {id:"02.05", nama:"Ujian Dinas & Penyesuaian Ijazah"}] },
      { id: "SA 03", nama: "Pengangkatan SDM Aparatur", sub: [{id:"03.01", nama:"Pengangkatan CASN"}, {id:"03.02", nama:"Pengangkatan ASN"}, {id:"03.03", nama:"Pengangkatan Jabatan Struktural"}, {id:"03.04", nama:"Pengangkatan Jabatan Fungsional"}] },
      { id: "SA 04", nama: "Mutasi SDM Aparatur", sub: [{id:"04.01", nama:"Alih Tugas/Diperbantukan/Dipekerjakan"}, {id:"04.02", nama:"Pelaksana Harian/Tugas"}, {id:"04.03", nama:"Pencantuman Gelar Akademik"}, {id:"04.04", nama:"Kenaikan Gaji Berkala"}, {id:"04.05", nama:"Kenaikan Pangkat/Golongan"}, {id:"04.06", nama:"Peninjauan Masa Kerja"}, {id:"04.07", nama:"Tim Penilai Kinerja"}, {id:"04.08", nama:"Pengaktifan Kembali/Setelah Pemberhentian"}] },
      { id: "SA 05", nama: "Pembinaan SDM Aparatur", sub: [{id:"05.01", nama:"Penilaian Prestasi Kerja Pegawai"}, {id:"05.02", nama:"Pembinaan Disiplin dan Kode Etik"}, {id:"05.03", nama:"Pemberian Penghargaan dan Tanda Jasa"}] },
      { id: "SA 06", nama: "Pengembangan SDM Aparatur", sub: [{id:"06.01", nama:"Pengembangan Kompetensi JPT & Administrasi"}, {id:"06.02", nama:"Pengembangan Kompetensi Fungsional"}, {id:"06.03", nama:"Pengiriman Peserta Diklat"}, {id:"06.04", nama:"Beasiswa Pegawai"}] },
      { id: "SA 07", nama: "Hukuman Disiplin", sub: [{id:"07.01", nama:"Tingkat Ringan"}, {id:"07.02", nama:"Tingkat Sedang"}, {id:"07.03", nama:"Tingkat Berat"}] },
      { id: "SA 08", nama: "Tata Usaha SDM Aparatur", sub: [{id:"08.01", nama:"Data SDM Aparatur"}, {id:"08.02", nama:"Identitas Pegawai"}, {id:"08.03", nama:"Izin Kepegawaian"}, {id:"08.04", nama:"Keanggotaan Organisasi Sosial"}, {id:"08.05", nama:"Daftar Hadir/Absensi"}] },
      { id: "SA 09", nama: "Kesejahteraan SDM Aparatur", sub: [{id:"09.01", nama:"Kesehatan"}, {id:"09.02", nama:"Tabungan Perumahan"}, {id:"09.03", nama:"Tabungan & Asuransi Pegawai"}, {id:"09.04", nama:"Cuti"}, {id:"09.05", nama:"Uang Duka Tewas"}, {id:"09.06", nama:"Pembekalan Purnabakti"}, {id:"09.07", nama:"Mutasi Keluarga"}, {id:"09.08", nama:"Laporan Kekayaan"}] },
      { id: "SA 10", nama: "Pembinaan Jabatan Non Manajerial", sub: [{id:"10.01", nama:"Jabatan Pelaksana"}, {id:"10.02", nama:"Jabatan Fungsional"}] },
      { id: "SA 11", nama: "Pemberhentian SDM Aparatur", sub: [{id:"11.01", nama:"Atas Permintaan Sendiri"}, {id:"11.02", nama:"Batas Usia Pensiun"}, {id:"11.03", nama:"Keuzuran/Jasmani Rohani/Tewas"}, {id:"11.04", nama:"Karena Hilang"}, {id:"11.05", nama:"Pemberhentian Sementara"}, {id:"11.06", nama:"Pensiun Janda/Duda/Anak"}] },
      { id: "SA 12", nama: "Berkas Perseorangan PNS", sub: [] },
      { id: "SA 13", nama: "Berkas Perseorangan PPPK", sub: [] },
      { id: "SA 14", nama: "Berkas Perseorangan Menteri, Wamen, dll", sub: [] },
      { id: "SA 15", nama: "Berkas Perseorangan Pimpinan Tinggi Madya", sub: [] },
      { id: "SA 16", nama: "Berkas Perseorangan ASN Individual (Berjasa)", sub: [] },
      { id: "SA 17", nama: "Organisasi Non Kedinasan", sub: [{id:"17.01", nama:"KORPRI"}, {id:"17.02", nama:"Dharma Wanita"}, {id:"17.03", nama:"Koperasi"}] }
    ]
  },
  {
    kode: "PB", nama: "PENGELOLAAN BARANG MILIK NEGARA",
    kategori: [
      { id: "PB 01", nama: "Perencanaan Kebutuhan BMN", sub: [{id:"01.01", nama:"Usulan Rencana Kebutuhan"}, {id:"01.02", nama:"Rencana Kebutuhan Aset Kementerian"}, {id:"01.03", nama:"Hasil Analisis Kebutuhan"}, {id:"01.04", nama:"Rencana Kebutuhan Aset Berwujud"}, {id:"01.05", nama:"Rencana Kebutuhan Aset Tak Berwujud"}] },
      { id: "PB 02", nama: "Pengadaan BMN", sub: [{id:"02.01", nama:"Barang Persediaan"}, {id:"02.02", nama:"Barang bukan Persediaan"}, {id:"02.03", nama:"Jasa Lainnya"}, {id:"02.04", nama:"Jasa Konsultasi"}, {id:"02.05", nama:"Teknis Aset Tetap (Tanah)"}, {id:"02.06", nama:"Aset Tidak Berwujud"}, {id:"02.07", nama:"Sewa"}, {id:"02.08", nama:"Modal Peralatan Mesin"}, {id:"02.09", nama:"Konstruksi Bangunan"}, {id:"02.10", nama:"Layanan Pengadaan Elektronik & Data"}, {id:"02.11", nama:"Pembinaan & Konsultasi Pengadaan"}, {id:"02.12", nama:"Tindak Lanjut Hasil Pemeriksaan"}, {id:"02.13", nama:"Laporan Pengadaan"}, {id:"02.14", nama:"Telaahan Permasalahan Pengadaan"}, {id:"02.15", nama:"Unit Kerja Pengadaan Barang dan Jasa"}, {id:"02.16", nama:"Satuan Pelaksana Unit Kerja Pengadaan"}] },
      { id: "PB 03", nama: "Penetapan Status Dan Pengamanan BMN", sub: [{id:"03.01", nama:"Penggunaan BMN"}, {id:"03.02", nama:"BMN Bernilai Sejarah"}, {id:"03.03", nama:"Pemanfaatan BMN"}, {id:"03.04", nama:"Permasalahan BMN & Pemeliharaan"}, {id:"03.05", nama:"Rumah Negara"}] },
      { id: "PB 04", nama: "Penatausahaan BMN", sub: [{id:"04.01", nama:"Pencatataan BMN"}, {id:"04.02", nama:"Inventarisasi"}, {id:"04.03", nama:"Opname Fisik"}, {id:"04.04", nama:"Rekonsiliasi Data BMN"}, {id:"04.05", nama:"Pengawasan dan Pengendalian"}, {id:"04.06", nama:"Laporan BMN"}] },
      { id: "PB 05", nama: "Pemindahtanganan dan Penghapusan", sub: [{id:"05.01", nama:"Penjualan"}, {id:"05.02", nama:"Tukar Menukar"}, {id:"05.03", nama:"Hibah"}, {id:"05.04", nama:"Pemusnahan & Penghapusan BMN Biasa"}, {id:"05.05", nama:"Pemusnahan & Penghapusan BMN Sejarah"}] }
    ]
  },
  {
    kode: "KS", nama: "KERJA SAMA",
    kategori: [
      { id: "KS 01", nama: "Penyusunan Rancangan Kerja Sama", sub: [{id:"01.01", nama:"Lembaga Tinggi Negara"}, {id:"01.02", nama:"Lembaga Pemerintah"}, {id:"01.03", nama:"Organisasi Kemasyarakatan/Swasta"}, {id:"01.04", nama:"Perguruan Tinggi/Sekolah"}] },
      { id: "KS 02", nama: "Nota Kesepahaman/MoU/Kontrak", sub: [] },
      { id: "KS 03", nama: "Permintaan dan Pengelolaan Data Kerja Sama", sub: [] },
      { id: "KS 04", nama: "Audiensi/Kunjungan", sub: [] },
      { id: "KS 05", nama: "Pemantauan dan Evaluasi", sub: [] },
      { id: "KS 06", nama: "Administrasi Kerja Sama", sub: [] }
    ]
  },
  {
    kode: "HK", nama: "HUKUM",
    kategori: [
      { id: "HK 01", nama: "Penyusunan Peraturan Perundang-Undangan", sub: [{id:"01.01", nama:"Rencana Pembentukan"}, {id:"01.02", nama:"Instrumen Hukum Nasional"}, {id:"01.03", nama:"Instrumen Hukum Internal"}] },
      { id: "HK 02", nama: "Layanan Advokasi Hukum", sub: [{id:"02.01", nama:"Advokasi Hukum Litigasi"}, {id:"02.02", nama:"Advokasi Hukum Nonlitigasi"}, {id:"02.03", nama:"Pengaduan Hukum"}, {id:"02.04", nama:"Bantuan Hukum"}, {id:"02.05", nama:"Layanan Aspirasi & Pengaduan (LAPOR)"}, {id:"02.06", nama:"Sistem Informasi Pelayanan Publik"}, {id:"02.07", nama:"Telaah Hukum"}] },
      { id: "HK 03", nama: "Sosialisasi/Penyuluhan dan Pembinaan Hukum", sub: [] }
    ]
  },
  {
    kode: "UM", nama: "UMUM",
    kategori: [
      { id: "UM 01", nama: "Kearsipan", sub: [{id:"01.01", nama:"Penciptaan Arsip"}, {id:"01.02", nama:"Layanan Penggunaan Arsip"}, {id:"01.03", nama:"Pemberkasan Arsip"}, {id:"01.04", nama:"Penataan Arsip"}, {id:"01.05", nama:"Pemeliharaan dan Perawatan Arsip Inaktif"}, {id:"01.06", nama:"Alih Media Arsip"}, {id:"01.07", nama:"Program Arsip Vital dan Terjaga"}, {id:"01.08", nama:"Unggah Informasi SIKN"}, {id:"01.09", nama:"Pemindahan Arsip"}, {id:"01.10", nama:"Pemusnahan Arsip"}, {id:"01.11", nama:"Penyerahan Arsip"}, {id:"01.12", nama:"Pembinaan Kearsipan"}, {id:"01.13", nama:"Pengawasan Kearsipan"}, {id:"01.14", nama:"Monitoring dan Evaluasi"}] },
      { id: "UM 02", nama: "Kerumahtanggaan", sub: [{id:"02.01", nama:"Adm Penggunaan Ruang & Peralatan"}, {id:"02.02", nama:"Adm Peminjaman/Penghunian Rumah Negara"}, {id:"02.03", nama:"Adm Peminjaman Kendaraan Dinas"}, {id:"02.04", nama:"Adm Peminjaman Mesin/Elektronik"}, {id:"02.05", nama:"Adm Pemeliharaan Gedung/Area"}, {id:"02.06", nama:"Adm Pemeliharaan Alat Kesehatan"}, {id:"02.07", nama:"Adm Perjalanan Dinas"}, {id:"02.08", nama:"Adm Penghematan Energi & Air"}] },
      { id: "UM 03", nama: "Keprotokolan", sub: [{id:"03.01", nama:"Penyelenggaraan Upacara Nasional"}, {id:"03.02", nama:"Pelayanan Tamu, Acara, Jamuan"}, {id:"03.03", nama:"Daftar Nama Pejabat dan Alamat"}] },
      { id: "UM 04", nama: "Pengamanan", sub: [{id:"04.01", nama:"Pengamanan Personil"}, {id:"04.02", nama:"Pengamanan Lingkungan, Fisik, Instalasi"}, {id:"04.03", nama:"Pengamanan Dokumen & Info Rahasia"}, {id:"04.04", nama:"Laporan Keamanan"}, {id:"04.05", nama:"Laporan Kejadian"}, {id:"04.06", nama:"Permintaan Bantuan Pengamanan"}] },
      { id: "UM 05", nama: "Pembinaan Sikap Mental & Kesehatan", sub: [{id:"05.01", nama:"Layanan Keagamaan"}, {id:"05.02", nama:"Layanan Kesehatan Jasmani"}, {id:"05.03", nama:"Pelayanan Kesehatan"}] },
      { id: "UM 06", nama: "Kepustakaan", sub: [{id:"06.01", nama:"Akusisi"}, {id:"06.02", nama:"Pegolahan Bahan Pustaka"}, {id:"06.03", nama:"Pangkalan Data Koleksi"}, {id:"06.04", nama:"Layanan Perpustakaan"}, {id:"06.05", nama:"Preservasi Bahan Pustaka"}, {id:"06.06", nama:"Pengembangan Perpustakaan"}, {id:"06.07", nama:"Diklat Perpustakaan"}, {id:"06.08", nama:"Tenaga Perpustakaan"}] }
    ]
  },
  {
    kode: "PW", nama: "PENGAWASAN",
    kategori: [
      { id: "PW 01", nama: "Perencanaan", sub: [{id:"01.01", nama:"Kebijakan Pengawasan"}, {id:"01.02", nama:"Program Kerja Pengawasan Tahunan"}, {id:"01.03", nama:"Program Kerja Administrasi Umum"}, {id:"01.04", nama:"Rapat Koordinasi Pengawasan"}, {id:"01.05", nama:"Ikhtisar Hasil Pengawasan"}] },
      { id: "PW 02", nama: "Pelaksanaan pengawasan", sub: [{id:"02.01", nama:"Audit Kinerja & Informasi, Reviu, Evaluasi"}, {id:"02.02", nama:"Audit Tujuan Tertentu/Khusus"}, {id:"02.03", nama:"Pemantauan/Monitoring"}, {id:"02.04", nama:"Pengawasan Lainnya, Pendampingan"}] },
      { id: "PW 03", nama: "Pelaporan", sub: [{id:"03.01", nama:"Laporan Hasil Audit Kinerja"}, {id:"03.02", nama:"Laporan Hasil Audit Khusus"}, {id:"03.03", nama:"Pelaporan Pemantauan/Monitoring"}, {id:"03.04", nama:"Pelaporan Pengawasan Lainnya"}, {id:"03.05", nama:"Pelaporan Inspektorat Jenderal"}] },
      { id: "PW 04", nama: "Tindak Lanjut", sub: [{id:"04.01", nama:"Tindak Lanjut Audit Kinerja"}, {id:"04.02", nama:"Tindak Lanjut Audit Khusus"}, {id:"04.03", nama:"Tindak Lanjut BPKP, BPK, Itjen"}] },
      { id: "PW 05", nama: "Reviu", sub: [] },
      { id: "PW 06", nama: "Pengaduan", sub: [{id:"06.01", nama:"Whistle Blowing System"}, {id:"06.02", nama:"Gratifikasi"}, {id:"06.03", nama:"Pengaduan Tertulis"}, {id:"06.04", nama:"Pengaduan via Aplikasi/LAPOR"}, {id:"06.05", nama:"Pengaduan Ombusman"}] },
      { id: "PW 07", nama: "Atensi dan Telaahan Disiplin", sub: [{id:"07.01", nama:"Tanggapan Hukuman Disiplin Tdk Ditindaklanjuti"}, {id:"07.02", nama:"Tanggapan Hukuman Disiplin Ditindaklanjuti"}, {id:"07.03", nama:"Daftar Nama Pegawai Dikenakan Sanksi/Kartu Cela"}] }
    ]
  },
  {
    kode: "TI", nama: "TEKNOLOGI DAN INFORMASI",
    kategori: [
      { id: "TI 01", nama: "Perencanaan TI", sub: [{id:"01.01", nama:"Rencana Induk TI"}, {id:"01.02", nama:"Penyusunan Program"}, {id:"01.03", nama:"Pengembangan Aplikasi"}, {id:"01.04", nama:"Pengembangan Database, Web, Email"}] },
      { id: "TI 02", nama: "Pengamanan Data", sub: [{id:"02.01", nama:"Kuesioner & Analisis"}] },
      { id: "TI 03", nama: "Pengamanan Jaringan", sub: [] },
      { id: "TI 04", nama: "Standarisasi", sub: [{id:"04.01", nama:"Pedoman Standarisasi TI"}, {id:"04.02", nama:"Implementasi Aplikasi"}, {id:"04.03", nama:"Implementasi Situs, Portal, Email"}, {id:"04.04", nama:"Uji Coba Infrastruktur"}] },
      { id: "TI 05", nama: "Pengelolaan Sistem TI", sub: [{id:"05.01", nama:"Pengelolaan Jaringan"}, {id:"05.02", nama:"Pengelolaan Jaringan Sistem Informasi"}, {id:"05.03", nama:"Pengelolaan Database"}, {id:"05.04", nama:"Pengelolaan Situs, Portal, Email"}, {id:"05.05", nama:"Pengelolaan Aplikasi"}, {id:"05.06", nama:"Pengelolaan Alat Pendukung"}] },
      { id: "TI 06", nama: "Layanan Sistem TI", sub: [{id:"06.01", nama:"Naskah Layanan Keluhan Pengadaan"}, {id:"06.02", nama:"Tindak Lanjut Keluhan"}, {id:"06.03", nama:"Monitoring Layanan Perangkat"}, {id:"06.04", nama:"Evaluasi TI"}] },
      { id: "TI 07", nama: "Informasi dan Komunikasi Publik", sub: [{id:"07.01", nama:"Media Massa"}, {id:"07.02", nama:"Sosialisasi & Diseminasi"}, {id:"07.03", nama:"Pengelolaan PPID"}, {id:"07.04", nama:"Bakohumas"}, {id:"07.05", nama:"Peliputan"}, {id:"07.06", nama:"Konferensi Pers"}, {id:"07.07", nama:"Siaran Pers"}] },
      { id: "TI 08", nama: "Dokumentasi/Liputan", sub: [{id:"08.01", nama:"Kegiatan Menteri/Wamen"}, {id:"08.02", nama:"Kegiatan Pejabat Madya ke Bawah"}, {id:"08.03", nama:"Rekapitulasi Pemberitaan"}] }
    ]
  },
  {
    kode: "PK", nama: "PEMASYARAKATAN",
    kategori: [
      { id: "PK 01", nama: "Perumusan Kebijakan dan Standardisasi Pemasyarakatan", sub: [] },
      { id: "PK 02", nama: "Pelayanan Pemasyarakatan", sub: [{id: "02.01", nama: "Registrasi Tahanan dan Anak"}, {id: "02.02", nama: "Registrasi Narapidana dan Anak Binaan"}, {id: "02.03", nama: "Registrasi Klien Pemasyarakatan"}, {id: "02.04", nama: "Registrasi Titipan"}, {id: "02.05", nama: "Administrasi Pelayanan Tahanan di luar Rutan"}, {id: "02.06", nama: "Peminjaman/Bon Narapidana dan Anak Binaan"}] },
      { id: "PK 03", nama: "Program Asesmen Dan Klasifikasi", sub: [{id: "03.01", nama: "Admisi Orientasi"}, {id: "03.02", nama: "Asesmen dan Klasifikasi"}] },
      { id: "PK 04", nama: "Mutasi", sub: [{id: "04.01", nama: "Mutasi Tahanan dan Anak"}, {id: "04.02", nama: "Mutasi Narapidana dan Anak Binaan"}, {id: "04.03", nama: "Mutasi Klien Pemasyarakatan"}] },
      { id: "PK 05", nama: "Bimbingan Kemasyarakatan Dan Pengentasan Anak", sub: [{id: "05.01", nama: "Layanan Kepribadian"}, {id: "05.02", nama: "Layanan Kemandirian"}, {id: "05.03", nama: "Layanan Pelindungan Hukum Tahanan dan Anak"}, {id: "05.04", nama: "Pengeluaran Tahanan dan Anak"}, {id: "05.05", nama: "Pertimbangan Pemasyarakatan Pelayanan Tahanan dan Anak"}] },
      { id: "PK 06", nama: "Pembinaan Narapidana Dan Anak Binaan", sub: [{id: "06.01", nama: "Pembinaan Kepribadian"}, {id: "06.02", nama: "Pembinaan Kemandirian"}, {id: "06.03", nama: "Asimilasi dan Integrasi"}, {id: "06.04", nama: "Pengeluaran Narapidana/Anak Binaan"}, {id: "06.05", nama: "Pertimbangan Pemasyarakatan Pembinaan"}] },
      { id: "PK 07", nama: "Pembimbingan Kemasyarakatan", sub: [{id: "07.01", nama: "Penelitian Kemasyarakatan"}, {id: "07.02", nama: "Pendampingan Klien & Restorative Justice"}, {id: "07.03", nama: "Pembimbingan Klien Pemasyarakatan"}, {id: "07.04", nama: "Pengawasan Klien Pemasyarakatan"}, {id: "07.05", nama: "Pertimbangan Pembimbingan Klien"}] },
      { id: "PK 08", nama: "Perawatan Kesehatan Dan Rehabilitasi", sub: [{id: "08.01", nama: "Perawatan Kesehatan Dasar"}, {id: "08.02", nama: "Perawatan Kesehatan Lanjutan"}, {id: "08.03", nama: "Perawatan Kesehatan Khusus"}, {id: "08.04", nama: "Kebutuhan Dasar dan Kesling"}] },
      { id: "PK 09", nama: "Pengamanan dan Intelijen", sub: [{id: "09.01", nama: "Intelijen Pemasyarakatan"}, {id: "09.02", nama: "Pencegahan Gangguan Keamanan"}, {id: "09.03", nama: "Penindakan dan Pemulihan"}] },
      { id: "PK 10", nama: "Kepatuhan Internal", sub: [{id: "10.01", nama: "Pencegahan dan Pengendalian"}, {id: "10.02", nama: "Fasilitasi Advokasi dan Investigasi"}] },
      { id: "PK 11", nama: "Pengelolaan Data Dan Informasi Pemasyarakatan", sub: [{id: "11.01", nama: "Pengelolaan Data Dan Informasi"}, {id: "11.02", nama: "Pengelolaan Data Pidana Khusus & Berat"}] }
    ]
  },
  {
    kode: "GR", nama: "KEIMIGRASIAN",
    kategori: [
      { id: "GR 01", nama: "Perumusan Kebijakan Dan Standardisasi", sub: [] },
      { id: "GR 02", nama: "Visa dan Dokumen Perjalanan", sub: [{id:"02.01", nama:"Dokumen Perjalanan RI"}, {id:"02.02", nama:"Buku Paspor Habis Masa Berlaku/Gagal Cetak"}, {id:"02.03", nama:"Surat Pejalanan Laksana Paspor WNA"}, {id:"02.04", nama:"Fasilitas Keimigrasian (APEC Card, Smart Card)"}, {id:"02.05", nama:"Persetujuan Visa"}, {id:"02.06", nama:"Bebas Visa Kunjungan"}, {id:"02.07", nama:"Rekomendasi Work and Holiday Visa"}, {id:"02.08", nama:"Pengelolaan Dokumen Blangko"}] },
      { id: "GR 03", nama: "Izin Tinggal Dan Status Keimigrasian", sub: [{id:"03.01", nama:"Izin Tinggal Kunjungan"}, {id:"03.02", nama:"Izin Tinggal Terbatas"}, {id:"03.03", nama:"Izin Tinggal Tetap"}, {id:"03.04", nama:"Izin Tinggal Peralihan"}, {id:"03.05", nama:"Alih Status (Konversi) Izin Tinggal"}, {id:"03.06", nama:"Surat Keterangan Keimigrasian (SKIM)"}, {id:"03.07", nama:"Pengambilan Data Biometrik"}, {id:"03.08", nama:"Penelaahan Status Keimigrasian"}, {id:"03.09", nama:"Pengelolaan Dokumen Izin Tinggal"}, {id:"03.10", nama:"Golden Visa"}, {id:"03.11", nama:"Diaspora"}, {id:"03.12", nama:"Permohonan Exit Permit Only"}, {id:"03.13", nama:"Permohonan Izin Masuk Kembali"}, {id:"03.14", nama:"Anak Berkewarganegaraan Ganda"}] },
      { id: "GR 04", nama: "Pengawasan dan Penindakan", sub: [{id:"04.01", nama:"Penyelidikan"}, {id:"04.02", nama:"Penyidikan Keimigrasian"}, {id:"04.03", nama:"Pencegahan"}, {id:"04.04", nama:"Pencegahan Seseorang Memiliki Kasus"}, {id:"04.05", nama:"Penangkalan"}, {id:"04.06", nama:"Penangkalan Seseorang Memiliki Kasus"}, {id:"04.07", nama:"Imigran Ilegal"}, {id:"04.08", nama:"Pencabutan/Pembatalan Dokumen"}, {id:"04.09", nama:"Pengawasan WNI"}, {id:"04.10", nama:"Pengawasan WNA"}, {id:"04.11", nama:"Penanganan Pengungsi Luar Negeri"}, {id:"04.12", nama:"Tindakan Administratif Keimigrasian"}, {id:"04.13", nama:"Daftar Pencarian Orang"}, {id:"04.14", nama:"Administrasi Pedentensian"}] },
      { id: "GR 05", nama: "Intelijen Keimigrasian", sub: [{id:"05.01", nama:"Penyelidikan & Operasi Intelijen"}, {id:"05.02", nama:"Pengamanan Keimigrasian"}, {id:"05.03", nama:"Laporan Hasil Kerja Sama Intelijen"}, {id:"05.04", nama:"Produk Intelijen Keimigrasian"}] },
      { id: "GR 06", nama: "Kerja Sama Keimigrasian Dan Bina Perwakilan", sub: [{id:"06.01", nama:"Kerja Sama Antar Lembaga (Dalam Negeri)"}, {id:"06.02", nama:"Kerja Sama Antar Negara"}, {id:"06.03", nama:"Kerja Sama Organisasi Internasional"}, {id:"06.04", nama:"Pembinaan Perwakilan RI Luar Negeri"}] },
      { id: "GR 07", nama: "Teknologi Informasi Keimigrasian", sub: [{id:"07.01", nama:"Lintas Informasi Internal"}, {id:"07.02", nama:"Lintas Informasi Eksternal"}, {id:"07.03", nama:"Data Keimigrasian"}, {id:"07.04", nama:"Permohonan Data Keimigrasian"}, {id:"07.05", nama:"Data Permohonan Ditolak Sistem"}] },
      { id: "GR 08", nama: "Kepatuhan Internal", sub: [{id:"08.01", nama:"Pencegahan"}, {id:"08.02", nama:"Pengendalian"}, {id:"08.03", nama:"Advokasi"}, {id:"08.04", nama:"Investigasi"}, {id:"08.05", nama:"Tindak Lanjut Pemeriksaan Itjen"}, {id:"08.06", nama:"Monitoring Dan Evaluasi"}] },
      { id: "GR 09", nama: "Tempat Pemeriksaan Imigrasi", sub: [{id:"09.01", nama:"Produk TPI"}, {id:"09.02", nama:"Monitoring dan Supervisi TPI"}, {id:"09.03", nama:"Pembinaan TPI"}, {id:"09.04", nama:"Pengelolaan TPI"}, {id:"09.05", nama:"Pemeriksaan Imigrasi Laut"}, {id:"09.06", nama:"Pemeriksaan Imigrasi Udara"}, {id:"09.07", nama:"Pemeriksaan Imigrasi Darat"}, {id:"09.08", nama:"Tanda Masuk dan Tanda Keluar"}] }
    ]
  },
  {
    kode: "SM", nama: "SUMBER DAYA MANUSIA IMIGRASI DAN PEMASYARAKATAN",
    kategori: [
      { id: "SM 01", nama: "Standar dan Program Pengembangan Kompetensi", sub: [{id:"01.01", nama:"Standar Kompetensi"}, {id:"01.02", nama:"Program Pelatihan"}] },
      { id: "SM 02", nama: "Pengembangan Kompetensi", sub: [{id:"02.01", nama:"Perencanaan Program"}, {id:"02.02", nama:"Penyelenggaraan Program"}, {id:"02.03", nama:"Evaluasi dan Pelaporan"}, {id:"02.04", nama:"Penjaminan Mutu"}, {id:"02.05", nama:"Pangkalan Data Peserta"}] },
      { id: "SM 03", nama: "Penilaian Kompetensi", sub: [{id:"03.01", nama:"Perencanaan Program"}, {id:"03.02", nama:"Pelaksanaan Program"}, {id:"03.03", nama:"Evaluasi dan Pelaporan"}, {id:"03.04", nama:"Penjaminan Mutu"}, {id:"03.05", nama:"Pangkalan Data Penilaian"}] }
    ]
  },
  {
    kode: "PS", nama: "PUSAT STRATEGI KEBIJAKAN",
    kategori: [
      { id: "PS 01", nama: "Kajian Kebijakan", sub: [{id:"01.01", nama:"Agenda Setting"}, {id:"01.02", nama:"Formulasi Kebijakan"}, {id:"01.03", nama:"Implementasi Kebijakan"}, {id:"01.04", nama:"Evaluasi Kebijakan"}] },
      { id: "PS 02", nama: "Survei Kepuasan Masyarakat", sub: [{id:"02.01", nama:"Penggalian Data Survei"}, {id:"02.02", nama:"Pelaporan dan Evaluasi"}] }
    ]
  }
];

// Daftar nama konseptor yang diurutkan secara abjad
const daftarKonseptor = [
  "Agung Helmi Astriana",
  "Anita Carolina",
  "Cassis Merinthia Ariapramuda",
  "Djoko Setiawan",
  "Djumadi Arya",
  "Fiqih Putra Ananda",
  "Herry Mukti Irwanda",
  "Heru Saprudin",
  "Hikmah Nurkhasanah",
  "Indah Purnamasari Simamora",
  "Kamesworo",
  "Kania Aulia Utami Putri",
  "M Rizky Nugraha Pratama",
  "Mardella Galih Pratama",
  "Priska Novia Ayu Hapsari",
  "Ranisa Diati",
  "Rifal Anugrah Hasbillah",
  "Rizky Syahid Jamaludin",
  "Sandi Kristiawan",
  "Satya Bimantara",
  "Sayuti Malik",
  "Sela Nur Andini",
  "Uus Sunandar",
  "Wawan Luvianto",
  "Yosa Perdana Putra",
  "Zulfadli Zudo Ario Putra"
];

export default function App() {
  const [user, setUser] = useState(null);
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  
  // State indikator loading saat proses login berlangsung
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  
  // State untuk menyimpan pesan error saat login
  const [loginError, setLoginError] = useState("");

  // State baru untuk Email & Password
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegisterMode, setIsRegisterMode] = useState(false); // Toggle antara Login / Daftar

  // Perubahan Struktur State Naskah Dinas
  const [grupKlasifikasi, setGrupKlasifikasi] = useState("");
  const [kategoriUtama, setKategoriUtama] = useState("");
  const [subKategori, setSubKategori] = useState("");
  
  const [nomorUrut, setNomorUrut] = useState(1);
  const [kodeInstansi, setKodeInstansi] = useState("WP.11.PAS.42");
  const [tanggal, setTanggal] = useState("");
  const [formatType, setFormatType] = useState("dinas");
  
  // State Tambahan Baru
  const [sifatSurat, setSifatSurat] = useState("Biasa");
  const [perihal, setPerihal] = useState("");
  const [konseptor, setKonseptor] = useState("");

  const [isCopied, setIsCopied] = useState(false);
  const [riwayat, setRiwayat] = useState([]);
  const [dbCounters, setDbCounters] = useState({});

  useEffect(() => {
    const today = new Date();
    setTanggal(today.toISOString().split('T')[0]);
  }, []);

  useEffect(() => {
    if (!auth) {
      setInitialLoading(false);
      return;
    }

    // Hanya memantau state login, tidak lagi memaksa login anonim di awal
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setInitialLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // FUNGSI LOGIN ANONIM SEBAGAI TAMU (FALLBACK)
  const handleLoginGuest = async () => {
    if (!auth) {
        setLoginError("Firebase Auth tidak diinisialisasi.");
        return;
    }
    setIsLoggingIn(true);
    setLoginError("");
    try {
      await signInAnonymously(auth);
      // user state otomatis di-update oleh onAuthStateChanged
    } catch (error) {
      console.error("Error saat login tamu:", error);
      setLoginError("Gagal masuk sebagai tamu: " + error.message);
      setIsLoggingIn(false);
    }
  };

  // FUNGSI LOGIN / DAFTAR DENGAN EMAIL & PASSWORD
  const handleEmailAuth = async (e) => {
    e.preventDefault();
    if (isPreviewEnv) {
        setLoginError("Anda berada di Mode Pratinjau (Sandbox). Login Email dinonaktifkan di lingkungan ini. Silakan klik 'Masuk sebagai Tamu' di bawah, ATAU ekspor/deploy kode ini ke hosting Anda (seperti Vercel) agar fitur email berfungsi.");
        return;
    }
    if (!auth) {
        setLoginError("Firebase Auth tidak diinisialisasi.");
        return;
    }
    if (!email || !password) {
        setLoginError("Email dan password wajib diisi.");
        return;
    }
    
    setIsLoggingIn(true);
    setLoginError("");
    
    try {
      if (isRegisterMode) {
        // Proses Pendaftaran Akun Baru
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        // Proses Login
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (error) {
      console.error("Error Email Auth:", error);
      if (error.code === 'auth/operation-not-allowed') {
         setLoginError("Fitur Login Email/Password belum diaktifkan. Silakan aktifkan di Firebase Console (Authentication > Sign-in method) atau gunakan tombol 'Masuk sebagai Tamu'.");
      } else if (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
         setLoginError("Email atau password salah.");
      } else if (error.code === 'auth/email-already-in-use') {
         setLoginError("Email ini sudah terdaftar. Silakan login.");
      } else if (error.code === 'auth/weak-password') {
         setLoginError("Password terlalu lemah (minimal 6 karakter).");
      } else {
         setLoginError("Gagal: " + error.message);
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  // FUNGSI LOGOUT
  const handleLogout = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      // Reset state terkait user jika diperlukan
    } catch (error) {
      console.error("Error saat logout:", error);
    }
  };

  useEffect(() => {
    // Listener db hanya jalan kalau user sudah login
    if (!db || !user) {
      setIsCloudSyncing(false);
      // Kosongkan riwayat lokal jika logout
      if(!user && !initialLoading) {
          setRiwayat([]);
          setDbCounters({});
      }
      return;
    }

    setIsCloudSyncing(true);

    try {
      const countersRef = getDbCollection('counters');
      const unsubCounters = onSnapshot(countersRef, (snapshot) => {
        const newCounters = {};
        snapshot.forEach(d => {
          newCounters[d.id] = d.data().currentNumber;
        });
        setDbCounters(newCounters);
        setInitialLoading(false);
      }, (err) => {
        console.warn("Gagal terhubung ke Counters Cloud, beralih ke Lokal.", err);
        setIsCloudSyncing(false);
        setInitialLoading(false);
      });

      const riwayatRef = getDbCollection('riwayat');
      const unsubRiwayat = onSnapshot(riwayatRef, (snapshot) => {
        const data = [];
        snapshot.forEach(d => {
          data.push({ id: d.id, ...d.data() });
        });
        data.sort((a, b) => b.timestamp - a.timestamp);
        setRiwayat(data);
        setIsCloudSyncing(true); // Internet kembali stabil
      }, (err) => {
        console.warn("Gagal terhubung ke Riwayat Cloud, beralih ke Lokal.", err);
        setIsCloudSyncing(false);
      });

      return () => {
        unsubCounters();
        unsubRiwayat();
      };
    } catch (error) {
       console.error(error);
       setIsCloudSyncing(false);
       setInitialLoading(false);
    }
  }, [user]); // Effect bergantung pada status user

  // Efek Reset berjenjang saat dropdown diubah
  useEffect(() => {
    setKategoriUtama("");
    setSubKategori("");
  }, [grupKlasifikasi]);

  useEffect(() => {
    setSubKategori("");
  }, [kategoriUtama]);

  // Mendapatkan objek berdasarkan pilihan
  const selectedGrup = klasifikasiData.find(g => g.kode === grupKlasifikasi);
  const selectedKategori = selectedGrup?.kategori.find(k => k.id === kategoriUtama);
  const selectedSub = selectedKategori?.sub.find(s => s.id === subKategori);
  
  const dateObj = new Date(tanggal);
  const tahun = isNaN(dateObj) ? "" : dateObj.getFullYear();

  // Membentuk kode final (Contoh: PK 01 -> PK.01, 01.01 -> PK.01.01)
  let kodeKlasifikasiFinal = "";
  if (kategoriUtama) {
    const prefix = kategoriUtama.replace(" ", ".");
    if (subKategori) {
       const sub = subKategori.split('.')[1]; 
       kodeKlasifikasiFinal = `${prefix}.${sub}`;
    } else {
       kodeKlasifikasiFinal = prefix;
    }
  }

  // Sinkronisasi nomor urut dengan database atau state lokal
  useEffect(() => {
    if (kodeKlasifikasiFinal) {
      const currentCloudNum = dbCounters[kodeKlasifikasiFinal] || 1;
      setNomorUrut(currentCloudNum);
    } else {
      setNomorUrut(1);
    }
  }, [kodeKlasifikasiFinal, dbCounters]);

  let nomorSurat = "";
  if (kodeKlasifikasiFinal) {
    if (formatType === "dinas") {
      nomorSurat = `${kodeInstansi}-${kodeKlasifikasiFinal}-${nomorUrut}`;
    } else if (formatType === "keputusan") {
      nomorSurat = `${kodeInstansi}-${nomorUrut} ${kodeKlasifikasiFinal} Tahun ${tahun}`;
    }
  }

  const handleAmbilNomor = async () => {
    if (!nomorSurat) return;
    
    // Trik copy text murni tanpa bergantung pada browser APIs terbaru yang kadang diblokir
    const textArea = document.createElement("textarea");
    textArea.value = nomorSurat;
    document.body.appendChild(textArea);
    textArea.select();
    
    try {
      document.execCommand('copy');
      setIsCopied(true);
      
      const nextNumber = Number(nomorUrut) + 1;
      
      // MENGGUNAKAN NAMA DARI EMAIL ATAU DEFAULT KE ANONIM
      const namaPengguna = user?.email ? user.email.split('@')[0] : (user?.isAnonymous ? 'Tamu (Lokal)' : 'Pegawai');

      const dataRiwayatBaru = {
        nomor: nomorSurat,
        waktu: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        tanggal: new Date().toLocaleDateString('id-ID'),
        timestamp: Date.now(),
        grup: selectedGrup?.nama || '',
        kategori: selectedKategori?.nama || '',
        subKategori: subKategori ? selectedSub?.nama : '-',
        sifat: sifatSurat,
        perihal: perihal || '-',
        konseptor: konseptor || '-',
        pengguna: namaPengguna
      };

      if (db && isCloudSyncing && user) {
        // Mode CLOUD (Tersimpan ke Server)
        const counterDocRef = getDbDoc('counters', kodeKlasifikasiFinal);
        await setDoc(counterDocRef, { currentNumber: nextNumber });

        const riwayatRef = getDbCollection('riwayat');
        await addDoc(riwayatRef, dataRiwayatBaru);
      } else {
        // Mode LOKAL OFFLINE (Tersimpan sementara di browser pengguna)
        setNomorUrut(nextNumber);
        
        // Update memori lokal (dbCounters tiruan)
        setDbCounters(prev => ({
           ...prev,
           [kodeKlasifikasiFinal]: nextNumber
        }));

        setRiwayat(prev => [dataRiwayatBaru, ...prev]);
      }

      // Opsional: Kosongkan perihal & konseptor setelah disalin agar siap untuk surat berikutnya
      // setPerihal("");
      // setKonseptor("");

      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error('Gagal menyalin atau menyimpan data:', err);
    }
    
    document.body.removeChild(textArea);
  };

  if (initialLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center font-sans">
        <Loader2 className="w-10 h-10 text-blue-500 animate-spin mb-4" />
        <p className="text-slate-600 font-medium text-center">
          Menyiapkan Lingkungan Penomoran...<br/>
        </p>
      </div>
    );
  }

  // JIKA USER BELUM LOGIN, TAMPILKAN HALAMAN LOGIN
  if (!user) {
      return (
          <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
              <div className="bg-white max-w-md w-full p-8 rounded-2xl shadow-lg border border-slate-200 text-center space-y-6">
                  <div className="mx-auto bg-gradient-to-br from-blue-700 to-blue-900 w-20 h-20 flex items-center justify-center rounded-2xl shadow-inner mb-4 relative overflow-hidden">
                      <div className="absolute inset-0 bg-black/10"></div>
                      <span className="text-white font-black text-3xl tracking-wider relative z-10">P.</span>
                  </div>
                  <div>
                      <h1 className="text-3xl font-black text-slate-800 tracking-tight">PATRIOT</h1>
                      <h2 className="text-sm font-bold text-blue-700 mt-1">BAPAS KELAS II BEKASI</h2>
                      <p className="text-slate-500 text-xs mt-2 leading-relaxed px-4">
                      Penomoran Arsip Terpadu & Registrasi Informasi Otomatis
                  </p>
              </div>
              
              {isPreviewEnv && (
                  <div className="bg-blue-50 border border-blue-200 text-blue-700 text-xs p-3 rounded-lg text-left leading-relaxed">
                      <strong>Mode Pratinjau Aktif:</strong> Login menggunakan Email diblokir di layar ini. Silakan gunakan tombol <strong>Masuk sebagai Tamu</strong> di bawah untuk menguji penomoran surat.
                  </div>
              )}

              {/* Tampilkan pesan error jika login gagal */}
              {loginError && (
                      <div className="text-amber-600 text-xs bg-amber-50 p-3 rounded-lg border border-amber-200 text-left font-medium leading-relaxed">
                          {loginError}
                      </div>
                  )}
                  
                  {/* Form Email & Password */}
                  <form onSubmit={handleEmailAuth} className="space-y-4 text-left">
                      <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                          <input 
                              type="email" 
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                              placeholder="pegawai@upt.go.id"
                          />
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
                          <input 
                              type="password" 
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                              placeholder="••••••••"
                          />
                      </div>
                      <button 
                          type="submit"
                          disabled={isLoggingIn}
                          className="w-full flex items-center justify-center space-x-2 bg-blue-600 text-white hover:bg-blue-700 hover:shadow-md py-3 px-4 rounded-xl font-medium transition-all"
                      >
                          {isLoggingIn ? (
                              <Loader2 className="w-5 h-5 animate-spin" />
                          ) : (
                              <span>{isRegisterMode ? 'Daftar Akun Baru' : 'Masuk'}</span>
                          )}
                      </button>
                  </form>

                  {/* Toggle Daftar / Login */}
                  <div className="text-xs text-slate-500">
                      {isRegisterMode ? 'Sudah punya akun? ' : 'Belum punya akun? '}
                      <button 
                          onClick={() => {
                              setIsRegisterMode(!isRegisterMode);
                              setLoginError("");
                          }}
                          className="text-blue-600 font-bold hover:underline"
                      >
                          {isRegisterMode ? 'Login di sini' : 'Daftar di sini'}
                      </button>
                  </div>

                  <div className="relative">
                      <div className="absolute inset-0 flex items-center">
                          <div className="w-full border-t border-slate-200"></div>
                      </div>
                      <div className="relative flex justify-center text-sm">
                          <span className="px-2 bg-white text-slate-500">Atau</span>
                      </div>
                  </div>

                  <button 
                      onClick={handleLoginGuest}
                      disabled={isLoggingIn}
                      className="w-full flex items-center justify-center space-x-2 bg-slate-800 text-white hover:bg-slate-700 hover:shadow-md py-3 px-4 rounded-xl font-medium transition-all"
                  >
                      <User className="w-5 h-5" />
                      <span>Masuk sebagai Tamu (Mode Lokal)</span>
                  </button>
              </div>
          </div>
      )
  }

  // TAMPILAN UTAMA JIKA SUDAH LOGIN
  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Header dan Status Koneksi */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="bg-gradient-to-br from-blue-700 to-blue-900 w-14 h-14 flex items-center justify-center rounded-xl shadow-inner relative overflow-hidden shrink-0">
               <div className="absolute inset-0 bg-black/10"></div>
               <span className="text-white font-black text-2xl tracking-wider relative z-10">P.</span>
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-800 tracking-tight">PATRIOT</h1>
              <p className="text-slate-500 text-xs sm:text-sm font-medium">Penomoran Arsip Terpadu & Registrasi Informasi Otomatis (Bapas Bekasi)</p>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
             <div className={`flex items-center justify-center space-x-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider ${isCloudSyncing ? 'bg-green-100 text-green-700 ring-1 ring-green-300' : 'bg-amber-100 text-amber-700 ring-1 ring-amber-300'}`}>
                {isCloudSyncing ? <Cloud size={16} /> : <CloudOff size={16} />}
                <span>{isCloudSyncing ? 'Sync Aktif' : 'Mode Lokal'}</span>
             </div>
             
             {/* Info User & Tombol Keluar */}
             <div className="flex items-center space-x-3 pl-3 sm:border-l border-slate-200">
                <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs uppercase shadow-sm">
                    {user.email ? user.email.charAt(0) : 'T'}
                </div>
                <div className="flex flex-col hidden sm:block">
                   <span className="text-xs font-bold text-slate-700">{user.email ? user.email.split('@')[0] : 'Tamu (Lokal)'}</span>
                   <span className="text-[10px] text-slate-500 max-w-[100px] truncate">{user.email || 'Tanpa email'}</span>
                </div>
                <button 
                    onClick={handleLogout}
                    className="p-2 text-slate-500 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    title="Keluar"
                >
                    <LogOut className="w-5 h-5" />
                </button>
             </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Kolom Kiri: Form Input Data Surat */}
          <div className="md:col-span-2 space-y-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h2 className="text-lg font-semibold text-slate-800 mb-5 flex items-center border-b border-slate-100 pb-3">
                <Settings2 className="mr-2 w-5 h-5 text-slate-400" />
                Parameter Naskah Dinas
              </h2>
              
              <div className="space-y-5">
                {/* 1. Grup Klasifikasi */}
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">1. Grup Klasifikasi Arsip</label>
                  <select 
                    value={grupKlasifikasi} 
                    onChange={(e) => setGrupKlasifikasi(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-slate-50 text-slate-700 font-medium shadow-sm hover:border-blue-300"
                  >
                    <option value="">-- Silakan Pilih Grup Utama --</option>
                    {klasifikasiData.map(item => (
                      <option key={item.kode} value={item.kode}>
                        {item.kode} - {item.nama}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. Kategori Utama */}
                {selectedGrup && (
                  <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                    <label className="block text-sm font-bold text-slate-700 mb-1.5">2. Kategori Surat</label>
                    <select 
                      value={kategoriUtama} 
                      onChange={(e) => setKategoriUtama(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-slate-50 text-slate-700 font-medium shadow-sm hover:border-blue-300"
                    >
                      <option value="">-- Pilih Kategori --</option>
                      {selectedGrup.kategori.map(item => (
                        <option key={item.id} value={item.id}>
                          {item.id} - {item.nama}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* 3. Sub Kategori */}
                {selectedKategori && selectedKategori.sub.length > 0 && (
                  <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                    <label className="block text-sm font-bold text-slate-700 mb-1.5">3. Sub Kategori (Rincian)</label>
                    <select 
                      value={subKategori} 
                      onChange={(e) => setSubKategori(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-slate-50 text-slate-700 font-medium shadow-sm hover:border-blue-300"
                    >
                      <option value="">-- Pilih Rincian Sub Kategori (Opsional) --</option>
                      {selectedKategori.sub.map(subItem => (
                        <option key={subItem.id} value={subItem.id}>
                          {subItem.id} - {subItem.nama}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-3 border-t border-slate-100">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1.5 flex justify-between">
                      Nomor Urut 
                      {!isCloudSyncing && <span className="text-amber-500 text-xs font-normal bg-amber-100 px-1.5 rounded">Lokal</span>}
                    </label>
                    <input 
                      type="number"
                      min="1"
                      value={nomorUrut}
                      onChange={(e) => setNomorUrut(e.target.value)}
                      className="w-full border border-blue-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500 outline-none bg-blue-50/50 font-bold text-blue-700 text-lg shadow-sm"
                      title="Nomor ini akan bertambah otomatis. Edit manual hanya jika perlu melompati urutan."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1.5">Kode Instansi (UPT)</label>
                    <input 
                      type="text" 
                      value={kodeInstansi}
                      onChange={(e) => setKodeInstansi(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl p-3 focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 font-medium shadow-sm"
                    />
                  </div>
                </div>

                {/* --- BARIS BARU UNTUK SIFAT, PERIHAL, DAN KONSEPTOR --- */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-3 border-t border-slate-100">
                   <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1.5">Sifat Surat</label>
                    <select 
                      value={sifatSurat} 
                      onChange={(e) => setSifatSurat(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl p-3 focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 shadow-sm"
                    >
                      <option value="Biasa">Biasa</option>
                      <option value="Penting">Penting</option>
                      <option value="Rahasia">Rahasia</option>
                      <option value="Sangat Rahasia">Sangat Rahasia</option>
                      <option value="Segera">Segera</option>
                      <option value="Sangat Segera">Sangat Segera</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1.5">Konseptor Surat</label>
                    <select 
                      value={konseptor}
                      onChange={(e) => setKonseptor(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl p-3 focus:ring-2 focus:ring-blue-500 outline-none bg-white font-medium shadow-sm"
                    >
                      <option value="">-- Pilih Nama Konseptor --</option>
                      {daftarKonseptor.map((nama, idx) => (
                        <option key={idx} value={nama}>{nama}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                   <label className="block text-sm font-bold text-slate-700 mb-1.5">Perihal</label>
                   <input 
                     type="text" 
                     value={perihal}
                     onChange={(e) => setPerihal(e.target.value)}
                     placeholder="Ringkasan isi surat..."
                     className="w-full border border-slate-300 rounded-xl p-3 focus:ring-2 focus:ring-blue-500 outline-none bg-white font-medium shadow-sm"
                   />
                </div>
                {/* --- SELESAI BARIS BARU --- */}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-3 border-t border-slate-100">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1.5">Tanggal Surat</label>
                    <input 
                      type="date" 
                      value={tanggal}
                      onChange={(e) => setTanggal(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl p-3 focus:ring-2 focus:ring-blue-500 outline-none text-slate-700 font-medium shadow-sm bg-slate-50"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-3">Format Penomoran</label>
                    <div className="flex flex-col space-y-3">
                      <label className="flex items-center cursor-pointer group">
                        <div className="relative flex items-center justify-center">
                          <input 
                            type="radio" 
                            name="format" 
                            value="dinas" 
                            checked={formatType === "dinas"}
                            onChange={() => setFormatType("dinas")}
                            className="peer appearance-none w-5 h-5 border-2 border-slate-300 rounded-full checked:border-blue-600 transition-all cursor-pointer"
                          />
                          <div className="absolute w-2.5 h-2.5 bg-blue-600 rounded-full scale-0 peer-checked:scale-100 transition-all pointer-events-none"></div>
                        </div>
                        <span className="ml-3 text-sm font-medium text-slate-600 group-hover:text-slate-900 transition-colors">Format Surat Dinas</span>
                      </label>
                      <label className="flex items-center cursor-pointer group">
                         <div className="relative flex items-center justify-center">
                          <input 
                            type="radio" 
                            name="format" 
                            value="keputusan" 
                            checked={formatType === "keputusan"}
                            onChange={() => setFormatType("keputusan")}
                            className="peer appearance-none w-5 h-5 border-2 border-slate-300 rounded-full checked:border-blue-600 transition-all cursor-pointer"
                          />
                          <div className="absolute w-2.5 h-2.5 bg-blue-600 rounded-full scale-0 peer-checked:scale-100 transition-all pointer-events-none"></div>
                        </div>
                        <span className="ml-3 text-sm font-medium text-slate-600 group-hover:text-slate-900 transition-colors">Format Keputusan (SK)</span>
                      </label>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>

          {/* Kolom Kanan: Hasil & Riwayat */}
          <div className="md:col-span-1 space-y-6">
            <div className="bg-slate-800 p-6 rounded-2xl shadow-xl border border-slate-700 text-white sticky top-8 z-10 overflow-hidden relative">
              {/* Efek Cahaya Dekoratif Latar Belakang */}
              <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 rounded-full bg-blue-500 blur-3xl opacity-20 pointer-events-none"></div>

              <h2 className="text-lg font-bold text-white mb-4 tracking-wide">Hasil Penomoran</h2>
              
              <div className="bg-slate-900 p-5 rounded-xl border border-slate-600 min-h-[110px] flex items-center justify-center break-all text-center relative overflow-hidden group shadow-inner">
                {nomorSurat ? (
                  <span className="text-xl sm:text-2xl font-mono font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-300 to-cyan-200 select-all tracking-tight leading-tight">
                    {nomorSurat}
                  </span>
                ) : (
                  <span className="text-slate-500 text-sm font-medium flex flex-col items-center">
                    <Settings2 className="w-6 h-6 mb-2 opacity-50" />
                    Pilih Kategori Surat
                  </span>
                )}
              </div>

              <button
                onClick={handleAmbilNomor}
                disabled={!nomorSurat}
                className={`w-full mt-5 py-3.5 px-4 rounded-xl flex items-center justify-center font-bold transition-all duration-300 ${
                  !nomorSurat
                    ? 'bg-slate-700/50 text-slate-500 cursor-not-allowed border border-slate-700' 
                    : isCopied 
                      ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-[0_0_20px_rgba(16,185,129,0.3)] ring-2 ring-emerald-400 ring-offset-2 ring-offset-slate-800' 
                      : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-[0_0_20px_rgba(79,70,229,0.4)]'
                }`}
              >
                {isCopied ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 mr-2 animate-in zoom-in duration-200" />
                    Tersalin ke Clipboard!
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" />
                    Ambil & Salin Nomor
                  </>
                )}
              </button>
            </div>

            {/* Riwayat Pengambilan */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
                <h2 className="text-[15px] font-bold text-slate-800 flex items-center">
                  Buku Agenda / Riwayat
                </h2>
                <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wide ${isCloudSyncing ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>
                  {isCloudSyncing ? 'Live' : 'Lokal'}
                </span>
              </div>
              
              {riwayat.length === 0 ? (
                <div className="py-8 flex flex-col items-center justify-center text-slate-400">
                  <FileText className="w-8 h-8 mb-2 opacity-20" />
                  <p className="text-sm italic">Belum ada agenda surat</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[450px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
                  {riwayat.map((item, idx) => (
                    <div key={item.id || idx} className="p-4 bg-slate-50 border border-slate-200/60 rounded-xl text-sm relative group hover:bg-blue-50/30 hover:border-blue-200 transition-colors">
                      <div className="flex justify-between items-start mb-1.5">
                         <div className="font-mono font-bold text-blue-700 text-[14px] tracking-tight">{item.nomor}</div>
                         <div className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                             item.sifat === 'Biasa' ? 'bg-slate-200 text-slate-600' :
                             item.sifat === 'Rahasia' || item.sifat === 'Sangat Rahasia' ? 'bg-rose-100 text-rose-700' :
                             'bg-amber-100 text-amber-700'
                         }`}>
                           {item.sifat}
                         </div>
                      </div>
                      
                      <div className="text-slate-800 text-sm font-semibold mb-1 leading-snug">
                        {item.perihal !== '-' ? item.perihal : '(Tanpa Perihal)'}
                      </div>

                      <div className="text-slate-500 text-[11px] leading-relaxed mb-3">
                        <span className="font-semibold text-slate-600">{item.grup}</span> 
                        {item.subKategori !== '-' ? ` > ${item.subKategori}` : ` > ${item.kategori}`}
                      </div>

                      <div className="flex justify-between items-center pt-2.5 border-t border-slate-200/80">
                        <div className="flex flex-col space-y-1">
                           <span className="text-[10px] text-slate-500 font-semibold flex items-center space-x-1">
                              <span className="bg-slate-200/70 px-1.5 py-0.5 rounded flex items-center space-x-1">
                                <User className="w-3 h-3"/> <span className="max-w-[80px] truncate">{item.pengguna}</span>
                              </span>
                           </span>
                           <span className="text-[10px] text-slate-400">Konseptor: <span className="text-slate-600 font-medium">{item.konseptor}</span></span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-medium whitespace-nowrap ml-2 text-right">
                          {item.tanggal}<br/>{item.waktu}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}