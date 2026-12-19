// Customer emails. Each email is a list of blocks rendered twice: as HTML
// built for email clients (tables, inline styles) and as plain text. Plain
// strings rather than React, so the backend can send them from anywhere.
import { bookingCode, formatTime, KIND, PAYMENT_TYPE } from './admin-labels.js';
import { addDays, formatDate } from './dates.js';
import { formatPrice, SHOP, whatsappUrl } from './options.js';
import { freeUntil } from './requests.js';
import { SITE_URL } from './seo.js';

const INK = '#0b0b0b';
const MUTED = '#5c5c5c';
const LINE = '#dedede';
const PAPER = '#f4f4f4';
const GOLD = '#c8a24a';
const SANS = "'Hanken Grotesk', 'Helvetica Neue', Helvetica, Arial, sans-serif";
const SERIF = "'Bodoni Moda', Didot, 'Bodoni 72', 'Times New Roman', Georgia, serif";

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const absolute = (url) => (url?.startsWith('/') ? SITE_URL + url : url);
const statusUrl = (b) => `${SITE_URL}/cek-pesanan?kode=${bookingCode(b.id)}`;
const firstName = (name) => String(name).split(' ')[0];
const sizes = (b) => b.sizes.map((s) => `${KIND[s.kind]} ${s.size}`).join(', ');
const method = (b) => PAYMENT_TYPE[b.payment?.type] ?? 'metode pembayaran yang Anda pakai';
const ask = (b, text) => whatsappUrl(`Halo LuxSuits, saya ${b.name}, pesanan ${bookingCode(b.id)}. ${text}`);

// Blocks: ['h1', text] ['p', text] ['muted', text] ['suit', b] ['details', rows]
// ['money', rows, totalLabel, total] ['button', label, href] ['link', label, href]
function html(block) {
  const [type, a, b, c] = block;
  const text = `font-family:${SANS};font-size:16px;line-height:1.6;color:${INK};`;
  switch (type) {
    case 'h1':
      return `<h1 style="margin:0 0 16px;font-family:${SERIF};font-weight:800;font-size:32px;line-height:1.1;letter-spacing:-0.5px;color:${INK};">${esc(a)}</h1>`;
    case 'p':
      return `<p style="margin:0 0 16px;${text}">${esc(a)}</p>`;
    case 'muted':
      return `<p style="margin:0 0 16px;${text}font-size:14px;color:${MUTED};">${esc(a)}</p>`;
    case 'suit': {
      const photo = a.suit?.photo
        ? `<td width="88" valign="top" style="padding-right:16px;"><img src="${esc(absolute(a.suit.photo))}" width="88" height="117" alt="" style="display:block;width:88px;height:117px;object-fit:cover;border-radius:8px;"></td>`
        : '';
      return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;"><tr>${photo}<td valign="top" style="${text}">
        <strong style="font-family:${SERIF};font-size:22px;line-height:1.2;">${esc(a.suit?.name)}</strong><br>
        <span style="color:${MUTED};">${esc(sizes(a))}<br>Acara ${esc(formatDate(a.event_date))}</span></td></tr></table>`;
    }
    case 'details':
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;border-top:2px solid ${INK};">${a.map(([label, value]) => `<tr>
        <td width="34%" valign="top" style="${text}padding:10px 12px 10px 0;border-bottom:1px solid ${LINE};color:${MUTED};">${esc(label)}</td>
        <td valign="top" style="${text}padding:10px 0;border-bottom:1px solid ${LINE};font-weight:700;">${esc(value).replace(/\n/g, '<br>')}</td></tr>`).join('')}</table>`;
    case 'money':
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">${a.map(([label, amount]) => `<tr>
        <td style="${text}padding:6px 0;">${esc(label)}</td><td align="right" style="${text}padding:6px 0;white-space:nowrap;">${esc(money(amount))}</td></tr>`).join('')}
        <tr><td style="${text}padding:12px 0 0;border-top:2px solid ${INK};font-weight:800;font-size:18px;">${esc(b)}</td>
        <td align="right" style="${text}padding:12px 0 0;border-top:2px solid ${INK};font-weight:800;font-size:18px;white-space:nowrap;">${esc(formatPrice(c))}</td></tr></table>`;
    case 'button':
      return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;"><tr><td style="border-radius:10px;background:${INK};">
        <a href="${esc(b)}" style="display:inline-block;padding:15px 28px;font-family:${SANS};font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:10px;">${esc(a)}</a></td></tr></table>`;
    case 'link':
      return `<p style="margin:0 0 16px;${text}"><a href="${esc(b)}" style="color:${INK};text-decoration:underline;">${esc(a)}</a></p>`;
    default:
      throw new Error(`Unknown email block ${type}`);
  }
}

const money = (amount) => (amount < 0 ? `− ${formatPrice(-amount)}` : formatPrice(amount));

function text(block) {
  const [type, a, b, c] = block;
  switch (type) {
    case 'h1': return a.toUpperCase();
    case 'p': case 'muted': return a;
    case 'suit': return `${a.suit?.name}\n${sizes(a)}\nAcara ${formatDate(a.event_date)}`;
    case 'details': return a.map(([label, value]) => `${label}: ${value.replace(/\n/g, ', ')}`).join('\n');
    case 'money': return [...a.map(([label, amount]) => `${label}: ${money(amount)}`), `${b}: ${formatPrice(c)}`].join('\n');
    case 'button': case 'link': return `${a}: ${b}`;
    default: return '';
  }
}

function layout({ subject, preheader, blocks }) {
  const footer = [
    `${SHOP.address}`,
    SHOP.hours,
  ];
  const body = `<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:${PAPER};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER};"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:16px;">
<tr><td style="padding:32px 32px 8px;"><a href="${SITE_URL}" style="text-decoration:none;color:${INK};font-family:${SERIF};font-weight:800;font-size:24px;letter-spacing:0.5px;">LUX<span style="border-left:2px solid ${GOLD};margin-left:6px;padding-left:6px;">SUITS</span></a></td></tr>
<tr><td style="padding:24px 32px 16px;">${blocks.map(html).join('\n')}</td></tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;"><tr><td style="padding:20px 32px;font-family:${SANS};font-size:13px;line-height:1.6;color:${MUTED};">
${footer.map(esc).join('<br>')}<br>
<a href="${esc(whatsappUrl('Halo LuxSuits, '))}" style="color:${MUTED};">WhatsApp</a> · <a href="${SITE_URL}/cek-pesanan" style="color:${MUTED};">Cek pesanan</a><br>
Anda menerima email ini karena memesan di LuxSuits.</td></tr></table>
</td></tr></table></body></html>`;
  const plain = [...blocks.map(text), '—', 'LuxSuits', ...footer, `WhatsApp: https://wa.me/${SHOP.whatsapp}`].join('\n\n');
  return { subject, preheader, html: body, text: plain };
}

function bookingDetails(b) {
  const delivery = b.fulfillment === 'delivery';
  const rows = [
    ['Kode pesanan', bookingCode(b.id)],
    [delivery ? 'Diantar' : 'Ambil', formatDate(b.pickup_date)],
    [delivery ? 'Ke alamat' : 'Di toko', delivery ? b.address : `${SHOP.address}\n${SHOP.hours}`],
    ['Kembali', `${formatDate(b.return_date)}\n${b.collection ? 'Kami jemput di alamat Anda' : `Ke toko, ${SHOP.hours}`}`],
  ];
  if (!delivery) rows.push(['Bawa', `Kode ${bookingCode(b.id)} dan kartu identitas`]);
  return ['details', rows];
}

function paidLines(b) {
  const rows = [['Sewa', b.rental_total]];
  if (b.fees) rows.push(['Antar dan jemput', b.fees]);
  rows.push(['Deposit (dikembalikan)', b.deposit_total]);
  return rows;
}
const sum = (rows) => rows.reduce((total, [, amount]) => total + amount, 0);

export function bookingConfirmed(b) {
  const delivery = b.fulfillment === 'delivery';
  const paid = paidLines(b);
  return layout({
    subject: `Pesanan ${bookingCode(b.id)} dikonfirmasi: ${b.suit.name}`,
    preheader: `${delivery ? 'Diantar' : 'Ambil di toko'} ${formatDate(b.pickup_date)}. Simpan email ini.`,
    blocks: [
      ['h1', 'Pesanan Anda dikonfirmasi'],
      ['p', `Terima kasih, ${firstName(b.name)}. Pembayaran sudah kami terima, dan setelan Anda kami siapkan.`],
      ['suit', b],
      bookingDetails(b),
      ['money', paid, 'Total dibayar', sum(paid)],
      ['p', `Kecocokan ukuran kami periksa bersama Anda saat ${delivery ? 'setelan diantar' : 'pengambilan'}. Ganti tanggal gratis sampai ${formatDate(freeUntil(b.event_date))}, selama ukuran Anda masih tersedia.`],
      ['button', 'Lihat pesanan', statusUrl(b)],
      ['muted', 'Di halaman pesanan Anda bisa melihat status sewa, mengganti tanggal, atau membatalkan.'],
    ],
  });
}

export function paymentReminder(b) {
  const due = formatTime(b.hold_expires_at);
  const paid = paidLines(b);
  return layout({
    subject: `Selesaikan pembayaran sebelum ${due} WIB`,
    preheader: `${b.suit.name} masih kami simpan untuk ${formatDate(b.event_date)}.`,
    blocks: [
      ['h1', 'Setelan Anda masih kami simpan'],
      ['p', `${firstName(b.name)}, pembayaran pesanan ${bookingCode(b.id)} belum selesai. Setelan kami simpan sampai ${due} WIB; setelah itu dilepas untuk pelanggan lain.`],
      ['suit', b],
      ['money', paid, 'Total', sum(paid)],
      ['button', 'Lanjutkan pembayaran', b.pay_url ?? statusUrl(b)],
      ['muted', 'Sudah membayar? Abaikan email ini. Konfirmasi menyusul begitu pembayaran kami terima.'],
    ],
  });
}

// decision: 'approved' or 'declined'; note: the shop's optional message.
export function requestAnswered(b, request, decision, note = '') {
  const code = bookingCode(b.id);
  const noteBlock = note ? [['p', `Pesan dari toko: ${note}`]] : [];
  if (request.kind === 'date' && decision === 'approved') {
    const date = request.new_event_date;
    const delivery = b.fulfillment === 'delivery';
    return layout({
      subject: `Tanggal acara diganti ke ${formatDate(date)}`,
      preheader: `Pesanan ${code}: ${delivery ? 'diantar' : 'ambil'} ${formatDate(addDays(date, -1))}.`,
      blocks: [
        ['h1', 'Tanggal acara sudah diganti'],
        ['p', `${firstName(b.name)}, permintaan Anda kami setujui tanpa biaya. Ini jadwal baru Anda:`],
        ['details', [
          ['Kode pesanan', code],
          ['Acara', formatDate(date)],
          [delivery ? 'Diantar' : 'Ambil', formatDate(addDays(date, -1))],
          ['Kembali', formatDate(addDays(date, 1))],
        ]],
        ...noteBlock,
        ['button', 'Lihat pesanan', statusUrl(b)],
      ],
    });
  }
  if (request.kind === 'date') {
    return layout({
      subject: `Tanggal acara pesanan ${code} belum bisa diganti`,
      preheader: `Pesanan Anda tetap untuk ${formatDate(b.event_date)}.`,
      blocks: [
        ['h1', 'Tanggal acara belum bisa diganti'],
        ['p', `${firstName(b.name)}, maaf, kami belum bisa memindahkan pesanan Anda ke ${formatDate(request.new_event_date)}. Pesanan tetap untuk ${formatDate(b.event_date)}.`],
        ...noteBlock,
        ['button', 'Tanya tanggal lain lewat WhatsApp', ask(b, 'Saya ingin mencari tanggal acara lain.')],
        ['link', 'Lihat pesanan', statusUrl(b)],
      ],
    });
  }
  if (decision === 'approved') {
    const rows = [['Sewa', request.refund.rental]];
    if (request.refund.fees) rows.push(['Antar dan jemput', request.refund.fees]);
    rows.push(['Deposit', request.refund.deposit]);
    return layout({
      subject: `Pesanan ${code} dibatalkan`,
      preheader: `${formatPrice(request.refund.total)} kami kembalikan ke ${method(b)}.`,
      blocks: [
        ['h1', 'Pesanan dibatalkan'],
        ['p', `${firstName(b.name)}, pembatalan pesanan ${code} sudah kami proses. Dana ini kami kembalikan ke ${method(b)}:`],
        ['money', rows, 'Dikembalikan', request.refund.total],
        ...(request.refund.kept ? [['muted', `Pembatalan kurang dari 7 hari sebelum acara, jadi ${formatPrice(request.refund.kept)} dari sewa tidak dikembalikan.`]] : []),
        ['p', 'Waktu dana masuk tergantung bank atau penyedia pembayaran Anda.'],
        ...noteBlock,
        ['link', 'Lihat koleksi untuk acara berikutnya', `${SITE_URL}/suits`],
      ],
    });
  }
  return layout({
    subject: `Pesanan ${code} tetap berjalan`,
    preheader: 'Pembatalan belum kami proses. Hubungi kami bila ada pertanyaan.',
    blocks: [
      ['h1', 'Pesanan Anda tetap berjalan'],
      ['p', `${firstName(b.name)}, permintaan pembatalan pesanan ${code} belum kami proses, dan setelan tetap kami siapkan untuk ${formatDate(b.event_date)}.`],
      ...noteBlock,
      ['button', 'Hubungi kami lewat WhatsApp', ask(b, 'Saya ingin bertanya tentang pembatalan.')],
    ],
  });
}

export function returnReminder(b) {
  return layout({
    subject: `Besok, ${formatDate(b.return_date)}: waktunya mengembalikan setelan`,
    preheader: b.collection ? 'Kami jemput di alamat Anda.' : `Kembalikan ke toko, ${SHOP.hours}.`,
    blocks: [
      ['h1', 'Besok waktunya mengembalikan setelan'],
      ['p', `Semoga acaranya lancar, ${firstName(b.name)}. Setelan ${b.suit.name} kembali besok.`],
      ['details', [
        ['Kembali', formatDate(b.return_date)],
        b.collection ? ['Kami jemput di', b.address] : ['Ke toko', `${SHOP.address}\n${SHOP.hours}`],
      ]],
      ['p', 'Tidak perlu dicuci. Kembalikan jas dan celana di gantungan dan sarungnya.'],
      ['p', `Deposit ${formatPrice(b.deposit_total)} kami kembalikan setelah setelan diperiksa. Keterlambatan bisa dipotong dari deposit.`],
      ['link', 'Perlu waktu lebih? Hubungi kami lewat WhatsApp', ask(b, 'Saya ingin mengatur pengembalian setelan.')],
    ],
  });
}

// deductions: [{ label, amount }], amounts positive.
export function depositRefunded(b, deductions = []) {
  const rows = [['Deposit', b.deposit_total], ...deductions.map((d) => [d.label, -d.amount])];
  const total = sum(rows);
  return layout({
    subject: `Deposit ${formatPrice(total)} dikembalikan`,
    preheader: `Pesanan ${bookingCode(b.id)} selesai. Terima kasih sudah menyewa di LuxSuits.`,
    blocks: [
      ['h1', 'Deposit Anda kami kembalikan'],
      ['p', `Terima kasih, ${firstName(b.name)}. Setelan sudah kembali dan kami periksa.`],
      ['money', rows, 'Dikembalikan', total],
      ...(deductions.length ? [['muted', 'Potongan di atas untuk perbaikan atau cuci khusus setelah pemeriksaan. Tanyakan lewat WhatsApp bila ada yang kurang jelas.']] : []),
      ['p', `Dana kami kirim ke ${method(b)}. Waktu dana masuk tergantung bank atau penyedia pembayaran Anda.`],
      ['button', 'Sewa untuk acara berikutnya', `${SITE_URL}/suits`],
    ],
  });
}
