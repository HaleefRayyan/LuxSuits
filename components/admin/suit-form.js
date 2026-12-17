'use client';

import { useEffect, useRef, useState } from 'react';
import { CONDITION, KIND } from '../../lib/admin-labels.js';
import { formatShortDate } from '../../lib/dates.js';
import { COLORS, formatPrice, JACKET_SIZES, OCCASIONS } from '../../lib/options.js';

const TROUSER_SIZES = ['28', '30', '32', '34', '36', '38', '40'];
const EMPTY = {
  name: '', slug: '', description: '', color: COLORS[0], occasions: ['wisuda'],
  rental_price: '', deposit: '', published: false, photos: [], garments: [],
};

const slugify = (text) => text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function validate(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = 'Isi nama setelan.';
  if (!form.slug) errors.slug = 'Isi alamat halaman, misalnya navy-classic.';
  if (!(Number(form.rental_price) > 0)) errors.rental_price = 'Isi harga sewa.';
  if (!(Number(form.deposit) >= 0) || form.deposit === '') errors.deposit = 'Isi deposit, boleh 0.';
  if (!form.occasions.length) errors.occasions = 'Pilih minimal satu acara.';
  if (form.published && !form.photos.length) errors.photos = 'Tambahkan foto sebelum setelan ditampilkan.';
  return errors;
}

// Creates or edits a suit, its photos and its garments. Frontend only: saving
// keeps the changes in this page until it is reloaded.
export function SuitForm({ suit, role = 'owner' }) {
  // Staff may change garment conditions only.
  const locked = role !== 'owner';
  const isNew = !suit;
  const [saved, setSaved] = useState(() => (suit ? { ...EMPTY, ...suit } : EMPTY));
  const [form, setForm] = useState(saved);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('');
  const [newGarment, setNewGarment] = useState({ kind: 'jacket', size: JACKET_SIZES[0] });
  const urls = useRef([]);
  const dirty = JSON.stringify(form) !== JSON.stringify(saved);

  useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value, ...(field === 'name' && isNew && slugify(f.name) === f.slug ? { slug: slugify(value) } : {}) }));
    setStatus('');
  }

  function addPhotos(files) {
    const added = [...files].filter((file) => file.type.startsWith('image/')).map((file) => {
      const url = URL.createObjectURL(file);
      urls.current.push(url);
      return { id: url, url, alt: `Setelan ${form.name}`.trim() };
    });
    set('photos', [...form.photos, ...added]);
  }

  function movePhoto(index, by) {
    const photos = [...form.photos];
    const [photo] = photos.splice(index, 1);
    photos.splice(index + by, 0, photo);
    set('photos', photos);
  }

  function addGarment() {
    const base = `${form.slug || 'setelan'}-${newGarment.kind}-${newGarment.size}`;
    const n = form.garments.filter((g) => g.code.startsWith(`${base}-`)).length + 1;
    set('garments', [...form.garments, { id: `new-${base}-${n}`, code: `${base}-${n}`, ...newGarment, condition: 'available', next_busy: null }]);
  }

  function save(e) {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) {
      setStatus('');
      document.getElementById(`field-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    setSaved(form);
    setStatus(isNew ? 'Setelan dibuat.' : 'Perubahan disimpan.');
  }

  const field = (name) => ({
    id: `field-${name}`,
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `error-${name}` : undefined,
  });
  const error = (name) => errors[name] && <span id={`error-${name}`} className="error">{errors[name]}</span>;
  const sizes = newGarment.kind === 'jacket' ? JACKET_SIZES : TROUSER_SIZES;

  return (
    <form onSubmit={save} noValidate>
      {locked && <p className="note block-note">Anda masuk sebagai staf: hanya kondisi barang yang bisa diubah. Harga, foto, dan tampilan di situs diatur pemilik.</p>}
      <div className="form-cols">
        <div>
          <fieldset className="block" disabled={locked} aria-labelledby="info-title">
            <h2 id="info-title">Info setelan</h2>
            <div className="fields">
              <label className="wide">
                Nama
                <input {...field('name')} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Misalnya Navy Classic" />
                {error('name')}
              </label>
              <label className="wide">
                Alamat halaman
                <input {...field('slug')} value={form.slug} onChange={(e) => set('slug', slugify(e.target.value))} spellCheck={false} />
                <span className="hint-text">/suits/{form.slug || '…'}</span>
                {error('slug')}
              </label>
              <label className="wide">
                Deskripsi
                <textarea value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Satu atau dua kalimat tentang warna, potongan, dan acara yang cocok." />
              </label>
              <label>
                Harga sewa (Rp)
                <input {...field('rental_price')} type="number" min="0" step="5000" inputMode="numeric" value={form.rental_price} onChange={(e) => set('rental_price', e.target.value)} />
                {Number(form.rental_price) > 0 && <span className="hint-text">{formatPrice(Number(form.rental_price))}</span>}
                {error('rental_price')}
              </label>
              <label>
                Deposit (Rp)
                <input {...field('deposit')} type="number" min="0" step="5000" inputMode="numeric" value={form.deposit} onChange={(e) => set('deposit', e.target.value)} />
                {Number(form.deposit) > 0 && <span className="hint-text">{formatPrice(Number(form.deposit))}</span>}
                {error('deposit')}
              </label>
              <label>
                Warna
                <select value={form.color} onChange={(e) => set('color', e.target.value)}>
                  {COLORS.map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
              <fieldset className="checks wide" aria-describedby={errors.occasions ? 'error-occasions' : undefined}>
                <legend>Cocok untuk</legend>
                {Object.entries(OCCASIONS).map(([key, label], i) => (
                  <label key={key}>
                    <input type="checkbox" id={i === 0 ? 'field-occasions' : undefined} checked={form.occasions.includes(key)}
                      onChange={(e) => set('occasions', e.target.checked ? [...form.occasions, key] : form.occasions.filter((o) => o !== key))} />
                    {label}
                  </label>
                ))}
                {error('occasions')}
              </fieldset>
            </div>
          </fieldset>

          <section className="block" aria-labelledby="garments-title">
            <h2 id="garments-title">Barang</h2>
            <p className="hint-text">Setiap jas dan celana fisik, dengan kode di labelnya. Barang dalam perbaikan tidak bisa disewa.</p>
            {form.garments.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th scope="col">Barang</th>
                      <th scope="col" className="hide-narrow">Kode</th>
                      <th scope="col">Kondisi</th>
                      <th scope="col" className="hide-narrow">Dipakai berikutnya</th>
                    </tr>
                  </thead>
                  <tbody>
                    {form.garments.map((g, i) => (
                      <tr key={g.id}>
                        <td>{KIND[g.kind]} {g.size}</td>
                        <td className="hide-narrow muted">{g.code}</td>
                        <td>
                          <select aria-label={`Kondisi ${KIND[g.kind]} ${g.size}, ${g.code}`} value={g.condition}
                            onChange={(e) => set('garments', form.garments.map((x, k) => (k === i ? { ...x, condition: e.target.value } : x)))}>
                            {Object.entries(CONDITION).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                          </select>
                        </td>
                        <td className="hide-narrow">{g.next_busy ? formatShortDate(g.next_busy) : <span className="muted">Belum ada</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="task-empty">Belum ada barang. Tambahkan jas dan celana di bawah.</p>}
            <div className="garment-add">
              <label>
                Jenis
                <select value={newGarment.kind} onChange={(e) => setNewGarment({ kind: e.target.value, size: (e.target.value === 'jacket' ? JACKET_SIZES : TROUSER_SIZES)[0] })}>
                  <option value="jacket">{KIND.jacket}</option>
                  <option value="trousers">{KIND.trousers}</option>
                </select>
              </label>
              <label>
                Ukuran
                <select value={newGarment.size} onChange={(e) => setNewGarment({ ...newGarment, size: e.target.value })}>
                  {sizes.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
              <button type="button" className="button quiet" onClick={addGarment} disabled={locked}>Tambah barang</button>
            </div>
          </section>
        </div>

        <fieldset className="side-stack" disabled={locked}>
          <section className="block" aria-labelledby="publish-title">
            <h2 id="publish-title">Tampil di situs</h2>
            <label className="switch">
              {form.published ? 'Pelanggan bisa melihat dan menyewa' : 'Disembunyikan dari pelanggan'}
              <input type="checkbox" role="switch" checked={form.published} onChange={(e) => set('published', e.target.checked)} />
            </label>
          </section>

          <section className="block" aria-labelledby="photos-title">
            <h2 id="photos-title">Foto</h2>
            <p className="hint-text">Foto pertama dipakai di rak dan katalog. Pakai foto setelan saja, tanpa orang, tegak 3:4.</p>
            <ul className="photo-list" id="field-photos" tabIndex={-1} aria-describedby={errors.photos ? 'error-photos' : undefined}>
              {form.photos.map((p, i) => (
                <li key={p.id} className={i === 0 ? 'first' : undefined}>
                  <img src={p.url} alt={p.alt} />
                  <div>
                    <button type="button" disabled={i === 0} onClick={() => movePhoto(i, -1)} aria-label={`Geser foto ${i + 1} ke kiri`}>← Geser</button>
                    <button type="button" onClick={() => set('photos', form.photos.filter((_, k) => k !== i))} aria-label={`Hapus foto ${i + 1}`}>Hapus</button>
                  </div>
                </li>
              ))}
              <li>
                <label className="upload">
                  <input type="file" accept="image/*" multiple onChange={(e) => { addPhotos(e.target.files); e.target.value = ''; }} />
                  <strong>Tambah foto</strong>
                  <span className="hint-text">JPG atau PNG</span>
                </label>
              </li>
            </ul>
            {error('photos')}
          </section>
        </fieldset>
      </div>

      <div className="save-bar">
        <p aria-live="polite" data-tone={status && !dirty ? 'done' : undefined}>
          {dirty ? 'Ada perubahan yang belum disimpan.' : status || 'Belum ada perubahan.'}
        </p>
        <div>
          {dirty && <button type="button" className="button quiet" onClick={() => { setForm(saved); setErrors({}); }}>Batalkan perubahan</button>}
          <button type="submit" className="button" disabled={!dirty && !isNew}>{isNew ? 'Buat setelan' : 'Simpan perubahan'}</button>
        </div>
      </div>
    </form>
  );
}
