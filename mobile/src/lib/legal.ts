// shortcut: copy of nota/app/legal/*; keep in sync until content moves to a shared source
export const LEGAL_UPDATED = "26 November 2026";
export const LEGAL_NOTICE =
  "Nota adalah proyek tugas mata kuliah IF350 Universitas Multimedia Nusantara, bukan layanan komersial. Pembayaran berjalan di mode uji (sandbox) Midtrans: tidak ada uang sungguhan yang ditarik.";
export const CONTACT = process.env.EXPO_PUBLIC_CONTACT_EMAIL ?? "";

/** A block is a paragraph (string) or a bullet list (string[]). */
export type Block = string | string[];
export type LegalDoc = { title: string; sections: { heading?: string; blocks: Block[] }[] };
export type LegalSlug = "privasi" | "syarat" | "refund" | "cookie" | "aksesibilitas" | "hapus-akun";

export const LEGAL: Record<LegalSlug, LegalDoc> = {
  privasi: {
    title: "Kebijakan Privasi",
    sections: [
      { blocks: ["Halaman ini menjelaskan data apa yang kami kumpulkan, untuk apa, dengan siapa dibagikan, dan hak kamu atas data tersebut."] },
      {
        heading: "Data yang kami kumpulkan",
        blocks: [
          [
            "Akun: email, nama, username, nomor HP (opsional), dan kata sandi yang disimpan dalam bentuk hash oleh Supabase Auth.",
            "Jika masuk dengan Google: nama dan email dari akun Google kamu.",
            "Transaksi: pesanan, reservasi, catatan pesanan, dan status pembayaran. Kami tidak menyimpan nomor kartu atau rekening pelanggan.",
            "Pemilik restoran: profil restoran, menu, foto menu, meja, dan pengaturan pembayaran (nomor rekening hanya terlihat oleh pemilik).",
            "Teknis: sesi login dan isi keranjang di perangkatmu (lihat Kebijakan Cookie).",
          ],
          "Kami tidak memakai iklan, pelacak analitik, atau AI untuk memproses data kamu.",
        ],
      },
      {
        heading: "Untuk apa data dipakai",
        blocks: [
          [
            "Membuat dan mengamankan akun, serta mengirim kode verifikasi lewat email.",
            "Meneruskan pesanan dan reservasi ke restoran. Restoran melihat nama, username, dan nomor HP (jika diisi), tidak melihat email.",
            "Memproses pembayaran dan mengirim notifikasi status pesanan.",
          ],
        ],
      },
      {
        heading: "Pihak ketiga yang menerima data",
        blocks: [
          [
            "Supabase (database dan login), server di Singapura.",
            "Vercel (hosting aplikasi).",
            "Midtrans (pembayaran, mode sandbox): nama, email, nomor tagihan, dan nominal.",
            "Brevo (pengiriman email kode verifikasi): alamat email.",
            "Google (hanya jika kamu memilih masuk dengan Google).",
          ],
        ],
      },
      { heading: "Penyimpanan", blocks: ["Data akun disimpan selama akun aktif. Saat akun dihapus, profil kamu dihapus permanen; riwayat pesanan di restoran tetap ada tanpa identitas kamu."] },
      {
        heading: "Hak kamu",
        blocks: [["Melihat dan memperbarui data di halaman Akun.", "Menghapus akun kapan saja lewat menu Hapus akun.", "Meminta salinan data atau mengajukan keberatan melalui kontak di bawah."]],
      },
      { heading: "Usia", blocks: ["Nota ditujukan untuk pengguna berusia 18 tahun ke atas. Pengguna di bawah 18 tahun harus memakai Nota dengan izin orang tua atau wali."] },
    ],
  },
  syarat: {
    title: "Syarat Layanan",
    sections: [
      {
        heading: "Tentang layanan",
        blocks: ["Nota menghubungkan pelanggan dengan restoran untuk memesan dari meja, memesan untuk dibawa pulang, dan reservasi. Restoran bertanggung jawab atas makanan, harga, dan pelayanannya."],
      },
      {
        heading: "Akun",
        blocks: [
          [
            "Kamu bertanggung jawab menjaga kerahasiaan kata sandi dan kode verifikasi.",
            "Satu akun bisa dipakai di aplikasi pelanggan (Nota) dan aplikasi restoran (Nota Resto).",
            "Dilarang memakai Nota untuk pesanan palsu, mengganggu restoran, atau mencoba membobol sistem.",
          ],
        ],
      },
      {
        heading: "Harga dan pembayaran",
        blocks: [
          [
            "Harga ditampilkan dalam Rupiah dan dihitung ulang oleh sistem saat pesanan dibuat. Tidak ada biaya tersembunyi.",
            "Deposit reservasi Rp 50.000 dipotong dari tagihan di restoran pada hari yang sama.",
            "Reservasi yang depositnya belum dibayar dalam 15 menit dibatalkan otomatis.",
            "Selama proyek ini, semua pembayaran berjalan di mode uji Midtrans dan tidak menarik uang sungguhan.",
          ],
        ],
      },
      {
        heading: "Biaya",
        blocks: [
          [
            "Gratis untuk pelanggan: tidak ada biaya layanan; harga yang dibayar sama dengan harga menu.",
            "Pemilik restoran: langganan Rp 249.000 per outlet per 30 hari, dengan masa coba gratis 7 hari. Tidak diperpanjang otomatis; pemilik membayar sendiri tiap periode. Jika masa aktif habis, restoran berhenti menerima pesanan dan reservasi baru sampai diperpanjang.",
          ],
        ],
      },
      { heading: "Pembatalan", blocks: ["Lihat Kebijakan Refund."] },
      {
        heading: "Batasan tanggung jawab",
        blocks: [
          [
            "Layanan disediakan apa adanya sebagai proyek pembelajaran, tanpa jaminan ketersediaan atau bebas gangguan.",
            "Sejauh diizinkan hukum, tanggung jawab pengelola Nota atas kerugian apa pun terbatas pada jumlah yang kamu bayarkan melalui Nota untuk transaksi terkait. Selama mode uji, jumlah itu Rp 0.",
            "Kualitas makanan, ketersediaan menu, dan pelayanan adalah tanggung jawab restoran masing-masing.",
          ],
          "Kami dapat mengubah syarat ini; perubahan berlaku sejak tanggal pembaruan di atas.",
        ],
      },
    ],
  },
  refund: {
    title: "Kebijakan Refund",
    sections: [
      {
        heading: "Pesanan",
        blocks: [
          [
            "Pesanan yang belum dibayar dan belum diterima restoran bisa kamu batalkan sendiri tanpa biaya.",
            "Pesanan yang sudah dibayar hanya bisa dibatalkan oleh restoran. Jika restoran membatalkan, dana dikembalikan penuh oleh restoran.",
            "Pesanan yang sudah diproses tidak bisa dibatalkan oleh pelanggan.",
          ],
        ],
      },
      {
        heading: "Deposit reservasi",
        blocks: [
          [
            "Deposit Rp 50.000 dipotong dari tagihan pesanan pertamamu di restoran tersebut pada hari reservasi.",
            "Reservasi yang belum dibayar bisa dibatalkan kapan saja. Setelah deposit dibayar, pembatalan dan pengembalian dana diatur oleh restoran.",
            "Jika restoran membatalkan reservasimu, deposit dikembalikan penuh.",
          ],
        ],
      },
      {
        heading: "Langganan pemilik restoran",
        blocks: ["Pembayaran langganan tidak dapat dikembalikan untuk periode yang sudah berjalan. Jika terjadi tagihan ganda karena kesalahan sistem, hubungi kami untuk pengembalian."],
      },
      { heading: "Mode uji", blocks: ["Selama proyek ini, pembayaran berjalan di mode sandbox Midtrans sehingga tidak ada dana sungguhan yang perlu dikembalikan."] },
    ],
  },
  aksesibilitas: {
    title: "Pernyataan Aksesibilitas",
    sections: [
      { blocks: ["Draf: pernyataan ini belum ditinjau oleh pihak yang berkompeten.", "Nota menargetkan standar WCAG 2.2 level AA untuk web dan aplikasi Android."] },
      {
        heading: "Yang sudah kami lakukan",
        blocks: [
          [
            "Setiap kolom isian punya label, dan tombol ikon punya nama untuk pembaca layar.",
            "Web bisa dipakai penuh dengan keyboard, dengan penanda fokus yang terlihat.",
            "Warna teks dan tombol memenuhi rasio kontras AA. Status tidak hanya ditandai dengan warna.",
            "Kolom wajib ditandai dengan bintang (*).",
          ],
        ],
      },
      {
        heading: "Yang belum sempurna",
        blocks: [["Pengujian manual dengan pembaca layar (TalkBack, NVDA) belum lengkap.", "Halaman pembayaran Midtrans dan login Google dikelola pihak lain."]],
      },
      { heading: "Laporkan kendala", blocks: ["Kalau ada bagian yang sulit dipakai, hubungi kami lewat kontak di bawah. Sebutkan halaman dan perangkat yang kamu pakai."] },
    ],
  },
  cookie: {
    title: "Kebijakan Cookie",
    sections: [
      {
        blocks: [
          "Nota hanya memakai penyimpanan yang wajib agar aplikasi berfungsi. Karena itu kami tidak menampilkan banner persetujuan cookie.",
          [
            "Cookie sesi Supabase (sb-…): menjaga kamu tetap masuk. Dihapus saat kamu keluar.",
            "Penyimpanan lokal keranjang: menyimpan isi keranjang di perangkatmu, tidak dikirim ke server sampai kamu memesan.",
          ],
          "Tidak ada cookie iklan, analitik, atau pelacak pihak ketiga. Halaman pembayaran Midtrans dan login Google memiliki kebijakan cookie masing-masing.",
        ],
      },
    ],
  },
  "hapus-akun": {
    title: "Hapus akun",
    sections: [
      {
        blocks: [
          "Menghapus akun bersifat permanen dan tidak bisa dibatalkan.",
          [
            "Dihapus: email, nama, username, nomor HP, kata sandi, dan notifikasi.",
            "Tetap ada tanpa identitasmu: riwayat pesanan dan reservasi di restoran (untuk catatan transaksi restoran).",
            "Pesanan atau reservasi yang masih berjalan harus selesai atau dibatalkan dulu.",
            "Akun pemilik restoran: hubungi kami untuk menutup restoran terlebih dahulu.",
          ],
        ],
      },
    ],
  },
};

export const isLegalSlug = (s: string | undefined): s is LegalSlug => !!s && s in LEGAL;
