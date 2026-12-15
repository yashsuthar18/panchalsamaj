// Admin panel script.
// ---------- Menu on phones ----------
const body = document.body;
document.querySelector('[data-menu]')?.addEventListener('click', event => {
  const open = body.classList.toggle('menu-open');
  event.currentTarget.setAttribute('aria-expanded', String(open));
});
const closeMenu = () => { body.classList.remove('menu-open'); document.querySelector('[data-menu]')?.setAttribute('aria-expanded', 'false'); };
document.querySelector('[data-menu-close]')?.addEventListener('click', closeMenu);
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });

// ---------- Ask before deleting ----------
document.querySelectorAll('form[data-confirm]').forEach(form => form.addEventListener('submit', event => {
  if (!window.confirm(form.dataset.confirm)) event.preventDefault();
}));

// ---------- Choosing a village shows its families at once ----------
document.querySelectorAll('[data-auto-submit]').forEach(select => select.addEventListener('change', () => select.form.submit()));

// ---------- Quick filter for the village tables ----------
const filter = document.querySelector('[data-row-filter]');
filter?.addEventListener('input', () => {
  const query = filter.value.trim().toLowerCase();
  document.querySelectorAll('[data-row-text]').forEach(row => { row.hidden = !row.dataset.rowText.toLowerCase().includes(query); });
});

// ---------- Family form: add / remove members ----------
const memberRows = document.querySelector('[data-member-rows]');
const memberTemplate = document.querySelector('#member-template');
const renumber = () => memberRows.querySelectorAll('[data-member-no]').forEach((el, i) => { el.textContent = i + 1; });
document.querySelector('[data-add-member]')?.addEventListener('click', () => {
  const row = memberTemplate.content.firstElementChild.cloneNode(true);
  memberRows.append(row);
  renumber();
  row.querySelector('[name="m_name"]').focus();
});
memberRows?.addEventListener('click', event => {
  const button = event.target.closest('[data-remove-member]');
  if (!button) return;
  const row = button.closest('[data-member-row]');
  if (memberRows.querySelectorAll('[data-member-row]').length === 1) { row.querySelectorAll('input:not([type=hidden])').forEach(input => { input.value = ''; }); return; }
  if (row.querySelector('[name="m_name"]').value && !window.confirm('આ સભ્યને દૂર કરવા છે?')) return;
  row.remove();
  renumber();
});

// ---------- Warn before leaving a form with unsaved changes ----------
const editForm = document.querySelector('form[data-edit-form]');
if (editForm) {
  let changed = false;
  editForm.addEventListener('input', () => { changed = true; });
  editForm.addEventListener('submit', () => { changed = false; });
  window.addEventListener('beforeunload', event => { if (changed) event.preventDefault(); });
}

// ---------- Gallery: shrink the chosen photo in the browser, then send it with the form ----------
const photoInput = document.querySelector('[data-photo-input]');
photoInput?.addEventListener('change', async () => {
  const file = photoInput.files[0];
  const target = photoInput.form.querySelector('input[name="photo"]');
  const preview = photoInput.form.querySelector('[data-photo-preview]');
  const submit = photoInput.form.querySelector('button[type="submit"]');
  target.value = '';
  if (!file) return;
  submit.disabled = true;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    target.value = canvas.toDataURL('image/jpeg', 0.82);
    preview.src = target.value;
    preview.hidden = false;
  } catch {
    photoInput.value = '';
    window.alert('આ ફોટો ખૂલતો નથી. JPG અથવા PNG ફોટો પસંદ કરો.');
  } finally {
    submit.disabled = false;
  }
});

// ---------- Restore backup: read the file, show what is in it, send it compressed ----------
const backupInput = document.querySelector('[data-backup-input]');
backupInput?.addEventListener('change', async () => {
  const form = backupInput.form;
  const target = form.querySelector('input[name="backup"]');
  const info = form.querySelector('[data-backup-info]');
  const submit = form.querySelector('button[type="submit"]');
  const file = backupInput.files[0];
  submit.disabled = true;
  target.value = '';
  info.textContent = '';
  if (!file) return;
  try {
    const data = JSON.parse((await file.text()).replace(/^\uFEFF/, ''));
    const members = data.families.reduce((sum, family) => sum + family.members.length, 0);
    const packed = await new Response(file.stream().pipeThrough(new CompressionStream('gzip'))).blob();
    const url = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(packed);
    });
    target.value = url.slice(url.indexOf(',') + 1);
    info.textContent = `આ ફાઇલમાં ${data.families.length} પરિવાર અને ${members} સભ્યો છે.`;
    submit.disabled = false;
  } catch {
    backupInput.value = '';
    info.textContent = 'આ ફાઇલ વાંચી શકાઈ નથી. "Download backup" થી મળેલી .json ફાઇલ પસંદ કરો.';
  }
});
