import Link from 'next/link';
import { SHOP, whatsappUrl } from '../lib/options.js';

const FAQ = [
  ['Kapan setelan diambil dan dikembalikan?', 'Diambil atau diantar sehari sebelum acara, lalu dikembalikan sehari setelahnya.'],
  ['Apakah deposit dikembalikan?', 'Ya. Deposit dibayar bersama sewa dan dikembalikan setelah setelan diperiksa, dikurangi biaya kerusakan atau keterlambatan bila ada.'],
  ['Bagaimana kalau ukurannya kurang pas?', 'Ukuran jas dan celana bisa dipilih terpisah. Kecocokannya diperiksa saat pengambilan.'],
  ['Bisakah mengganti tanggal?', 'Bisa tanpa biaya sampai 7 hari sebelum acara, selama setelan masih tersedia. Setelah itu pembatalan mendapat pengembalian sebagian.'],
  ['Apakah perlu mencuci sendiri?', 'Tidak. Pencucian sudah kami urus.'],
  ['Di mana saya bisa melihat status pesanan?', <>Buka <Link href="/cek-pesanan">Cek pesanan</Link>, lalu masukkan kode pesanan dan nomor WhatsApp Anda.</>],
];

export function Faq() {
  return (
    <div className="faq">
      {FAQ.map(([question, answer], i) => (
        <details key={question} open={i < 2}>
          <summary>{question}</summary>
          <p>{answer}</p>
        </details>
      ))}
      <p>
        Masih ada pertanyaan? <a href={whatsappUrl('Halo LuxSuits, saya ingin bertanya.')}>Tanya lewat WhatsApp</a>, {SHOP.hours}.
      </p>
    </div>
  );
}
