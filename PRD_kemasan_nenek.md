# PRD: Aplikasi Pencatatan Penjualan "Kemasan Nenek"

Versi 0.1 (draf untuk diskusi), 25 Desember 2026

## 1. Tujuan

Pemilik toko bisa mencatat penjualan dari HP dan melihat laporan harian, bulanan, dan tahunan. Aplikasi tetap bisa dipakai tanpa internet setelah dibuka pertama kali.

## 2. Pengguna dan perangkat

- Satu pengguna (pemilik atau penjaga toko) di satu HP Android.
- Browser utama Chrome, dipasang ke layar utama sebagai PWA.
- Satu PIN lokal 6 digit, diminta setiap kali aplikasi dimuat ulang; PIN dapat diubah dari Profil.
- Tanpa akun, pemulihan email, dan server; PIN yang terlupa tidak dapat dipulihkan.
- Jumlah produk di bawah 100, termasuk varian ukuran.

## 3. Ruang lingkup versi 1

Masuk:
- Kunci aplikasi dengan PIN 6 digit dan ubah PIN dari Profil
- Daftar produk (tambah, ubah, nonaktifkan)
- Pencatatan transaksi penjualan
- Riwayat dan pembatalan transaksi
- Laporan harian, bulanan, tahunan
- Cadangkan dan pulihkan data

Tidak masuk: stok, hutang pelanggan, retur sebagian, buka/tutup kas, cetak struk, sinkronisasi antar perangkat.

## 4. Kebutuhan fungsional

### 4.1 Produk
| Kolom | Keterangan |
|---|---|
| Nama | Wajib, contoh: "Plastik PE 1 kg" |
| Kategori | Jenis barang, contoh: Plastik, Bahan Kue |
| Satuan | pcs, pak, kg, dan lain-lain |
| Harga jual | Wajib, rupiah bulat |
| Harga pokok (HPP) | Diketik manual oleh pemilik |

Produk yang pernah terjual tidak dihapus, hanya dinonaktifkan.

### 4.2 Kasir
1. Cari atau pilih produk, lalu isi jumlah.
2. Total dihitung otomatis.
3. Isi uang diterima dengan format rupiah. Kembalian muncul otomatis.
4. Simpan. Setiap transaksi mendapat ID unik.

Transaksi tidak bisa disimpan jika keranjang kosong atau uang diterima kurang dari total.

### 4.3 Riwayat
- Daftar transaksi per tanggal.
- Rincian berisi barang, jumlah, harga, HPP, laba, uang diterima, dan kembalian.
- Transaksi bisa dibatalkan pada hari yang sama. Statusnya menjadi "batal", tetap terlihat, dan tidak dihitung di laporan.

### 4.4 Laporan
| Laporan | Isi |
|---|---|
| Harian | Jumlah transaksi, omzet, total HPP, laba kotor, produk terjual |
| Bulanan | Ringkasan yang sama, rincian per hari, produk terlaris |
| Tahunan | Ringkasan yang sama, rincian per bulan, produk terlaris |

Laba kotor = omzet dikurangi HPP. Biaya seperti listrik atau sewa belum dihitung.

### 4.5 Cadangan data
- Ekspor seluruh data ke satu file JSON.
- Impor dari file tersebut, dengan konfirmasi sebelum data lama diganti.
- Pengingat jika cadangan terakhir sudah lebih dari 7 hari.
- Ekspor laporan ke CSV.

## 5. Model data (IndexedDB)

Nama database: `kemasan-nenek-db`

- `products`: id, name, category, unit, sellPrice, costPrice, active
- `sales`: id, createdAt, localDate, items[], total, totalCost, paid, change, status
- `items[]`: productId, name, qty, sellPrice, costPrice
- `meta`: schemaVersion, lastBackupAt

Aturan:
- Nama, harga jual, dan HPP disalin ke transaksi, sehingga perubahan harga tidak mengubah laporan lama.
- Uang disimpan sebagai bilangan bulat rupiah.
- `localDate` (YYYY-MM-DD) diambil dari waktu HP. Jangan memakai `toISOString()`, karena UTC membuat transaksi sebelum pukul 07.00 WIB tercatat di hari sebelumnya.

## 6. Teknis

- HTML, CSS, dan JavaScript murni tanpa proses build.
- IndexedDB untuk data, service worker untuk mode offline, `manifest.webmanifest` untuk pemasangan.
- Hosting GitHub Pages. Semua path relatif karena aplikasi berada di `/nama-repo/`.
- Minta penyimpanan permanen lewat `navigator.storage.persist()`.
- Versi cache service worker dinaikkan setiap rilis, dengan tombol "Perbarui aplikasi".

```
index.html
manifest.webmanifest
sw.js
css/style.css
js/db.js, products.js, pos.js, history.js, reports.js, backup.js, app.js
icons/
.github/copilot-instructions.md
```

## 7. Kebutuhan non-fungsional

- Antarmuka Bahasa Indonesia, tombol minimal 48 px, teks mudah dibaca.
- Satu transaksi berisi 3 barang selesai dalam waktu kurang dari 30 detik.
- Tidak ada data penjualan yang dikirim ke luar HP atau disimpan di repo.

## 8. Risiko

| Risiko | Penanganan |
|---|---|
| Data hilang karena data browser dihapus, HP rusak, atau hilang | Cadangan JSON disimpan di luar HP, misalnya Google Drive |
| Kode terlihat publik di GitHub Pages | Tidak menaruh data atau rahasia di kode |
| Orang lain memegang HP dan melihat HPP | PIN mengunci tampilan aplikasi; tetap gunakan kunci layar karena PIN tidak mengenkripsi data browser |
| PIN terlupa | Tidak ada pemulihan email; pengguna harus menyimpan PIN dengan aman |

## 9. Tahapan untuk Copilot

1. Kerangka PWA, `db.js`, dan deploy ke GitHub Pages.
2. Produk.
3. Kasir.
4. Riwayat dan pembatalan.
5. Laporan.
6. Cadangan, pulihkan, dan uji offline di HP.

Setiap tahap diuji di HP sebelum lanjut.

## 10. Kriteria diterima

- Aplikasi terpasang di layar utama dan bisa mencatat penjualan dalam mode pesawat.
- Data tetap ada setelah aplikasi ditutup dan HP dinyalakan ulang.
- Total laporan harian dalam sebulan sama dengan laporan bulanan, dan total bulanan setahun sama dengan tahunan.
- Perubahan harga produk tidak mengubah angka transaksi lama.
- Cadangan bisa dipulihkan di HP lain dengan angka laporan yang sama.
