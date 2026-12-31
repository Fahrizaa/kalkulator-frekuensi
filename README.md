## Kalkulator Tabel Frekuensi & Pengolah Data Statistik

**Kalkulator Tabel Frekuensi** adalah aplikasi berbasis web interaktif yang dirancang untuk memproses sekumpulan data angka mentah menjadi tabel distribusi frekuensi lengkap, ukuran pemusatan, ukuran letak, ukuran penyimpangan, serta visualisasi grafik statistik secara otomatis.

---

## Fitur Utama

* **Kalkulasi Komponen Dasar Statistik:**
  * Total data ($N$), Nilai Minimum/Maksimum, dan Jangkauan Data ($R$).
  * Jumlah Kelas ($k$) menggunakan **Aturan Sturges**: $k = 1 + 3.322 \log_{10}(N)$.
  * Panjang Kelas ($p$) yang mendukung bilangan bulat maupun desimal dengan jaminan seluruh data tercakup ($\sum f_i = N$).
* **Ringkasan Ukuran Pemusatan Data:**
  * **Rata-Rata Hitung (Mean)** (Data Tunggal & Data Kelompok).
  * **Modus** (Data Tunggal & Data Kelompok).
  * **Rata-Rata Ukur (Geometric Mean)** (Data Tunggal & Data Kelompok).
  * **Rata-Rata Harmonik (Harmonic Mean)** (Data Tunggal & Data Kelompok).
* **Ukuran Letak Data (Data Tunggal & Data Kelompok):**
  * **Kuartil ($Q_1, Q_2, Q_3$)** ditampilkan langsung dalam tabel.
  * **Desil ($D_1$ s.d. $D_9$)** dengan pemilih interaktif (*live*) serta tabel lengkap opsional $D_1$–$D_9$.
  * **Persentil ($P_1$ s.d. $P_{99}$)** dengan input dinamis, validasi real-time, dan tombol preset cepat ($P_{10}, P_{25}, P_{50}, P_{75}, P_{90}$).
* **Ukuran Penyimpangan / Penyebaran (Data Tunggal & Data Kelompok):**
  * **Rentangan / Jangkauan ($R$)**.
  * **Rentangan Kuartil / Hamparan ($H = Q_3 - Q_1$)**.
  * **Simpangan Antar Kuartil ($Q_d = \frac{1}{2}(Q_3 - Q_1)$)**.
  * **Simpangan Rata-Rata ($SR$)**.
  * **Simpangan Baku ($s$ / $\sigma$)** dengan toggle **Sampel ($n-1$)** (default) dan **Populasi ($n$)**.
* **Tabel Distribusi Frekuensi Lengkap:**
  * Interval Kelas dan Nilai Tengah ($x_i$).
  * Frekuensi ($f$) dan Frekuensi Relatif (%).
  * Frekuensi Kumulatif Kurang Dari ($\le$) dan Lebih Dari ($\ge$).
  * Frekuensi Kumulatif Relatif (%).
* **Visualisasi Grafik Interaktif (Chart.js):**
  * **Histogram Frekuensi**
  * **Poligon Frekuensi**
  * **Ogive Positif ($\le$) & Ogive Negatif ($\ge$)**
* **Desain Responsif:** Tampilan antarmuka modern yang nyaman digunakan di perangkat desktop maupun seluler.

---

## Teknologi yang Digunakan

* **HTML5** (Struktur halaman web)
* **CSS3** (Desain antarmuka dengan variabel CSS dan layout responsif)
* **JavaScript (Vanilla JS)** (Logika perhitungan statistik, manipulasi DOM, dan pengolahan array)
* **[Chart.js (v4.4.1)](https://www.chartjs.org/)** (Rendering grafik interaktif: Histogram, Poligon, & Ogive)
* **Google Fonts** (Font *Plus Jakarta Sans*)

---

## Struktur Berkas

```text
kalkulator-frekuensi/
├── index.html    # Struktur HTML utama
├── style.css     # Styling CSS & variabel tema
├── script.js     # Logika kalkulasi statistik & Chart.js
└── README.md     # Dokumentasi repositori
```
