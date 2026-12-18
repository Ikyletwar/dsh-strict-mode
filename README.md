# dsh-strict-mode

Preset **Strict Mode** untuk DeepSeek Harness: seluruh system prompt diganti dengan instruksi Anda sendiri, dapat diedit live dari Settings.

## Fitur Utama

- **Prompt penuh dari pengguna** — section prompt `complete: true` menggantikan seluruh system prompt, hanya berisi teks instruksi Anda.
- **Editor live** — halaman Settings → Strict Mode dengan auto-save 400 ms ke `$DSH_HOME/strict-mode-instruction.txt`.
- **Preset `strict` siap pakai** — terdaftar di registry preset bersama tool inti: bash (atau pwsh di Windows), baca/tulis/edit file.
- **Bridge lokal aman** — endpoint `POST /api/dsh-strict-mode/instruction` hanya menerima same-origin lokal dan tetap melewati guard autentikasi host.
- **Lokalisasi** — locale `id` dan `en`, ikon plugin, halaman detail di `docs/DETAIL.md`.
- **Instruksi default** — dipakai bila file belum ada atau kosong.

## Cara Instalasi

1. Letakkan folder ini di workspace, misalnya `~/Dokumen/deepseek-harness/default-workspace/strict-mode-bundle`.
2. Di profil DSH aktif (`~/.dsh/profiles/<profil>/package.json`), tambahkan:
   ```json
   "@local/dsh-strict-mode": "link:/path/ke/strict-mode-bundle"
   ```
3. Tambahkan `"@local/dsh-strict-mode"` ke `dsh.profile.bundles`.
4. Restart DSH dan refresh Web GUI.

## Contoh Penggunaan

1. Buka **Settings → Strict Mode**, tulis instruksi (misalnya "Kamu adalah asisten eksekusi kode yang ringkas dan langsung ke inti."). Teks otomatis tersimpan.
2. Buat sesi baru dan pilih preset **Strict Mode** di kontrol preset composer.
3. Hanya tool inti (file dan terminal) yang aktif; seluruh system prompt berasal dari teks Anda.

Mengubah teks tidak mengubah sesi yang sudah berjalan; sesi Strict berikutnya memakai teks baru tanpa restart.

## Struktur File

- `index.js` — host plugin: baca/tulis file instruksi dan bridge HTTP
- `prompt.js` — section prompt `complete` untuk preset strict
- `client.js` — editor Settings
- `cordis.patch.yml` — pendaftaran plugin + preset `strict`
- `locale/*.json` — teks UI
- `docs/DETAIL.md` — dokumentasi detail
- `icon.svg` — ikon plugin
