// Điều khiển chính của ứng dụng

import * as state from './state.js';
import { generateIdeas, generateScript, hasApiKey } from './ai.js';
import * as video from './video.js';

const $ = (sel) => document.querySelector(sel);

// ---------- Toast ----------
let toastTimer = null;
function toast(msg, ms = 2600) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), ms);
}

// ---------- Điều hướng bước ----------
const STEPS = ['product', 'ideas', 'script', 'storyboard', 'video'];

function showStep(step) {
  STEPS.forEach(s => {
    $(`#panel-${s}`).classList.toggle('hidden', s !== step);
  });
  document.querySelectorAll('.step').forEach(b =>
    b.classList.toggle('active', b.dataset.step === step));
  if (step === 'ideas') renderIdeas();
  if (step === 'script') renderScript();
  if (step === 'storyboard') renderStoryboard();
  if (step === 'video') renderVideoStep();
  window.scrollTo({ top: 0 });
}

document.querySelectorAll('.step').forEach(btn =>
  btn.addEventListener('click', () => { saveProductForm(); showStep(btn.dataset.step); }));

// ---------- Dự án ----------
function renderProjectSelect() {
  const sel = $('#project-select');
  sel.innerHTML = '';
  for (const p of state.getProjects()) {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = p.product.name || p.name;
    if (p.id === state.getProject().id) opt.selected = true;
    sel.appendChild(opt);
  }
}

$('#project-select').addEventListener('change', (e) => {
  state.setCurrent(e.target.value);
  loadProductForm();
  showStep('product');
});

$('#btn-new-project').addEventListener('click', () => {
  const name = prompt('Tên dự án mới (VD: Review máy hâm sữa):', 'Dự án mới');
  if (name === null) return;
  state.addProject(name || 'Dự án mới');
  renderProjectSelect();
  loadProductForm();
  showStep('product');
});

$('#btn-delete-project').addEventListener('click', () => {
  if (!confirm('Xoá dự án hiện tại? Hành động này không hoàn tác được.')) return;
  state.deleteCurrent();
  renderProjectSelect();
  loadProductForm();
  showStep('product');
});

// ---------- Bước 1: Sản phẩm ----------
function loadProductForm() {
  const p = state.getProject().product;
  $('#p-name').value = p.name;
  $('#p-category').value = p.category;
  $('#p-price').value = p.price;
  $('#p-link').value = p.link;
  $('#p-features').value = p.features;
  $('#p-audience').value = p.audience;
  $('#p-pain').value = p.pain;
  renderImages();
}

function saveProductForm() {
  const p = state.getProject().product;
  p.name = $('#p-name').value.trim();
  p.category = $('#p-category').value;
  p.price = $('#p-price').value.trim();
  p.link = $('#p-link').value.trim();
  p.features = $('#p-features').value;
  p.audience = $('#p-audience').value.trim();
  p.pain = $('#p-pain').value.trim();
  state.save();
  renderProjectSelect();
}

function renderImages() {
  const list = $('#image-list');
  list.querySelectorAll('.image-item').forEach(el => el.remove());
  const addBtn = $('#btn-add-images');
  for (const img of state.getProject().product.images) {
    const div = document.createElement('div');
    div.className = 'image-item';
    div.innerHTML = `<img src="${img.dataUrl}" alt=""/><button class="del" title="Xoá ảnh">✕</button>`;
    div.querySelector('.del').addEventListener('click', () => {
      const p = state.getProject();
      p.product.images = p.product.images.filter(i => i.id !== img.id);
      p.storyboard.forEach(s => { if (s.imageId === img.id) s.imageId = null; });
      state.save();
      renderImages();
    });
    list.insertBefore(div, addBtn);
  }
}

$('#btn-add-images').addEventListener('click', () => $('#p-images').click());
$('#p-images').addEventListener('change', async (e) => {
  const files = [...e.target.files];
  e.target.value = '';
  if (!files.length) return;
  toast('Đang xử lý ảnh...');
  const p = state.getProject();
  for (const f of files) {
    try {
      const dataUrl = await state.compressImage(f);
      p.product.images.push({ id: state.uid(), dataUrl });
    } catch { toast('Có ảnh không đọc được, đã bỏ qua.'); }
  }
  if (!state.save()) toast('⚠️ Bộ nhớ trình duyệt đầy — hãy xoá bớt ảnh hoặc dự án cũ.');
  renderImages();
});

$('#btn-save-product').addEventListener('click', () => {
  saveProductForm();
  const p = state.getProject().product;
  if (!p.name) { toast('Hãy nhập tên sản phẩm trước nhé!'); return; }
  if (!p.link) toast('Mẹo: dán link affiliate Shopee để tự chèn vào caption.');
  showStep('ideas');
});

// ---------- Bước 2: Ý tưởng ----------
function renderIdeas() {
  const proj = state.getProject();
  const list = $('#idea-list');
  list.innerHTML = '';
  if (!proj.ideas.length) {
    list.innerHTML = `<p class="hint">Chưa có ý tưởng nào. Bấm "✨ Sinh ý tưởng" để bắt đầu${hasApiKey() ? ' (dùng AI)' : ' (dùng thư viện mẫu — vào ⚙️ để thêm API key nếu muốn dùng AI)'}.</p>`;
    return;
  }
  for (const idea of proj.ideas) {
    const card = document.createElement('div');
    card.className = 'idea-card' + (idea.id === proj.selectedIdeaId ? ' selected' : '');
    card.innerHTML = `
      <span class="idea-angle"></span>
      <h4></h4>
      <p class="idea-hook"></p>
      <p class="idea-outline"></p>
      <div class="selected-badge">✓ Đã chọn — sang bước Kịch bản</div>`;
    card.querySelector('.idea-angle').textContent = idea.angle;
    card.querySelector('h4').textContent = idea.title;
    card.querySelector('.idea-hook').textContent = `Hook: “${idea.hook}”`;
    card.querySelector('.idea-outline').textContent = idea.outline;
    card.addEventListener('click', () => {
      proj.selectedIdeaId = idea.id;
      state.save();
      renderIdeas();
    });
    list.appendChild(card);
  }
}

$('#btn-gen-ideas').addEventListener('click', async () => {
  saveProductForm();
  const proj = state.getProject();
  if (!proj.product.name) { toast('Hãy điền thông tin sản phẩm ở bước 1 trước.'); showStep('product'); return; }
  const btn = $('#btn-gen-ideas'), status = $('#ideas-status');
  btn.disabled = true;
  status.textContent = hasApiKey() ? 'AI đang nghĩ ý tưởng... (10–30s)' : 'Đang tạo từ thư viện mẫu...';
  try {
    proj.ideas = await generateIdeas(proj.product);
    proj.selectedIdeaId = null;
    state.save();
    renderIdeas();
    status.textContent = '';
    toast(`Đã tạo ${proj.ideas.length} ý tưởng — chọn 1 cái ưng nhất nhé!`);
  } catch (err) {
    status.textContent = '';
    toast('Lỗi: ' + err.message, 4500);
  } finally {
    btn.disabled = false;
  }
});

// ---------- Bước 3: Kịch bản ----------
function renderScript() {
  const proj = state.getProject();
  const wrap = $('#script-sections');
  wrap.innerHTML = '';
  if (!proj.script.sections.length) {
    wrap.innerHTML = '<p class="hint">Chưa có kịch bản. Chọn 1 ý tưởng ở bước 2 rồi bấm "✨ Viết kịch bản".</p>';
  }
  proj.script.sections.forEach((sec, idx) => {
    const card = document.createElement('div');
    card.className = 'section-card';
    card.innerHTML = `
      <div class="section-head">
        <input class="sec-name" title="Tên phân cảnh"/>
        <input class="sec-duration" type="number" min="1" max="20" title="Thời lượng (giây)"/> <span style="font-size:12px;color:var(--muted)">giây</span>
        <button class="icon-btn mv-up" title="Chuyển lên">▲</button>
        <button class="icon-btn mv-down" title="Chuyển xuống">▼</button>
        <button class="icon-btn del" title="Xoá phân cảnh">🗑</button>
      </div>
      <div class="grid-2">
        <label>🎙 Lời thoại (voiceover)<textarea class="sec-voiceover" rows="3"></textarea></label>
        <label>🔤 Chữ trên màn hình<textarea class="sec-onscreen" rows="3"></textarea></label>
      </div>
      <label>🎥 Gợi ý quay / dựng<input class="sec-visual"/></label>`;
    card.querySelector('.sec-name').value = sec.name;
    card.querySelector('.sec-duration').value = sec.duration;
    card.querySelector('.sec-voiceover').value = sec.voiceover;
    card.querySelector('.sec-onscreen').value = sec.onScreen;
    card.querySelector('.sec-visual').value = sec.visual;

    const bind = (sel, key, isNum) => {
      card.querySelector(sel).addEventListener('input', (e) => {
        sec[key] = isNum ? Number(e.target.value) : e.target.value;
        state.save();
      });
    };
    bind('.sec-name', 'name');
    bind('.sec-duration', 'duration', true);
    bind('.sec-voiceover', 'voiceover');
    bind('.sec-onscreen', 'onScreen');
    bind('.sec-visual', 'visual');

    card.querySelector('.del').addEventListener('click', () => {
      proj.script.sections.splice(idx, 1);
      state.save(); renderScript();
    });
    card.querySelector('.mv-up').addEventListener('click', () => {
      if (idx === 0) return;
      const arr = proj.script.sections;
      [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
      state.save(); renderScript();
    });
    card.querySelector('.mv-down').addEventListener('click', () => {
      const arr = proj.script.sections;
      if (idx === arr.length - 1) return;
      [arr[idx + 1], arr[idx]] = [arr[idx], arr[idx + 1]];
      state.save(); renderScript();
    });
    wrap.appendChild(card);
  });
  $('#fb-caption').value = proj.caption || '';
}

$('#fb-caption').addEventListener('input', (e) => {
  state.getProject().caption = e.target.value;
  state.save();
});

$('#btn-gen-script').addEventListener('click', async () => {
  const proj = state.getProject();
  const idea = proj.ideas.find(i => i.id === proj.selectedIdeaId);
  if (!idea) { toast('Hãy chọn 1 ý tưởng ở bước 2 trước nhé!'); showStep('ideas'); return; }
  const btn = $('#btn-gen-script'), status = $('#script-status');
  btn.disabled = true;
  status.textContent = hasApiKey() ? 'AI đang viết kịch bản... (20–60s)' : 'Đang tạo từ thư viện mẫu...';
  try {
    const out = await generateScript(proj.product, idea);
    proj.script.sections = out.sections;
    proj.caption = out.caption;
    state.save();
    renderScript();
    status.textContent = '';
    toast('Đã có kịch bản! Đọc lại và chỉnh cho hợp giọng của bạn nhé.');
  } catch (err) {
    status.textContent = '';
    toast('Lỗi: ' + err.message, 4500);
  } finally {
    btn.disabled = false;
  }
});

$('#btn-add-section').addEventListener('click', () => {
  state.getProject().script.sections.push({
    id: state.uid(), name: 'Phân cảnh mới', duration: 5,
    voiceover: '', onScreen: '', visual: '',
  });
  state.save(); renderScript();
});

function copyCaption() {
  const text = state.getProject().caption || '';
  if (!text) { toast('Chưa có caption.'); return; }
  navigator.clipboard.writeText(text)
    .then(() => toast('Đã copy caption — dán vào bài đăng Facebook nhé!'))
    .catch(() => toast('Không copy được, hãy bôi đen và copy thủ công.'));
}
$('#btn-copy-caption').addEventListener('click', copyCaption);
$('#btn-copy-caption-2').addEventListener('click', copyCaption);

$('#btn-to-storyboard').addEventListener('click', () => {
  const proj = state.getProject();
  if (!proj.script.sections.length) { toast('Chưa có kịch bản để tạo storyboard.'); return; }
  if (proj.storyboard.length &&
      !confirm('Storyboard hiện tại sẽ được tạo lại từ kịch bản. Tiếp tục?')) {
    showStep('storyboard'); return;
  }
  const images = proj.product.images;
  proj.storyboard = proj.script.sections.map((sec, i) => ({
    id: state.uid(),
    imageId: images.length ? images[i % images.length].id : null,
    title: (sec.onScreen || sec.name).split('\n')[0],
    caption: sec.voiceover,
    duration: sec.duration || 5,
    effect: ['zoom-in', 'zoom-out', 'pan-left', 'pan-right'][i % 4],
  }));
  state.save();
  showStep('storyboard');
});

// ---------- Bước 4: Storyboard ----------
function renderStoryboard() {
  const proj = state.getProject();
  const list = $('#scene-list');
  list.innerHTML = '';
  if (!proj.storyboard.length) {
    list.innerHTML = '<p class="hint">Chưa có cảnh nào. Quay lại bước Kịch bản và bấm "Tạo storyboard từ kịch bản", hoặc thêm cảnh thủ công.</p>';
    return;
  }
  const imgById = Object.fromEntries(proj.product.images.map(i => [i.id, i.dataUrl]));
  proj.storyboard.forEach((scene, idx) => {
    const card = document.createElement('div');
    card.className = 'scene-card';
    card.innerHTML = `
      <div class="scene-thumb" title="Bấm để chọn ảnh">
        <span class="scene-no">Cảnh ${idx + 1}</span>
        ${scene.imageId && imgById[scene.imageId] ? `<img src="${imgById[scene.imageId]}" alt=""/>` : 'Bấm để chọn ảnh'}
      </div>
      <div class="scene-body">
        <label>Chữ trên màn hình<input class="sc-title"/></label>
        <label>Lời thoại / phụ đề<textarea class="sc-caption" rows="2"></textarea></label>
        <div class="row">
          <label>Giây<input class="sc-duration" type="number" min="1" max="20"/></label>
          <label>Hiệu ứng
            <select class="sc-effect">
              <option value="zoom-in">Zoom vào</option>
              <option value="zoom-out">Zoom ra</option>
              <option value="pan-left">Lướt trái</option>
              <option value="pan-right">Lướt phải</option>
            </select>
          </label>
        </div>
      </div>
      <div class="scene-foot">
        <span>
          <button class="mv-up" title="Chuyển lên trước">◀</button>
          <button class="mv-down" title="Chuyển ra sau">▶</button>
        </span>
        <button class="del" title="Xoá cảnh">🗑</button>
      </div>`;
    card.querySelector('.sc-title').value = scene.title;
    card.querySelector('.sc-caption').value = scene.caption;
    card.querySelector('.sc-duration').value = scene.duration;
    card.querySelector('.sc-effect').value = scene.effect;

    card.querySelector('.scene-thumb').addEventListener('click', () => pickImage(scene));
    const bind = (sel, key, isNum) => {
      card.querySelector(sel).addEventListener('input', (e) => {
        scene[key] = isNum ? Number(e.target.value) : e.target.value;
        state.save();
      });
    };
    bind('.sc-title', 'title');
    bind('.sc-caption', 'caption');
    bind('.sc-duration', 'duration', true);
    bind('.sc-effect', 'effect');
    card.querySelector('.del').addEventListener('click', () => {
      proj.storyboard.splice(idx, 1);
      state.save(); renderStoryboard();
    });
    card.querySelector('.mv-up').addEventListener('click', () => {
      if (idx === 0) return;
      const a = proj.storyboard;
      [a[idx - 1], a[idx]] = [a[idx], a[idx - 1]];
      state.save(); renderStoryboard();
    });
    card.querySelector('.mv-down').addEventListener('click', () => {
      const a = proj.storyboard;
      if (idx === a.length - 1) return;
      [a[idx + 1], a[idx]] = [a[idx], a[idx + 1]];
      state.save(); renderStoryboard();
    });
    list.appendChild(card);
  });
}

function pickImage(scene) {
  const proj = state.getProject();
  const overlay = document.createElement('div');
  overlay.className = 'img-picker';
  const box = document.createElement('div');
  box.className = 'img-picker-box';
  box.innerHTML = '<h3>Chọn ảnh cho cảnh</h3><div class="img-picker-grid"></div>';
  const grid = box.querySelector('.img-picker-grid');

  const noneBtn = document.createElement('button');
  noneBtn.className = 'pick';
  noneBtn.textContent = 'Không dùng ảnh';
  noneBtn.addEventListener('click', () => {
    scene.imageId = null; state.save(); overlay.remove(); renderStoryboard();
  });
  grid.appendChild(noneBtn);

  for (const img of proj.product.images) {
    const b = document.createElement('button');
    b.className = 'pick';
    b.innerHTML = `<img src="${img.dataUrl}" alt=""/>`;
    b.addEventListener('click', () => {
      scene.imageId = img.id; state.save(); overlay.remove(); renderStoryboard();
    });
    grid.appendChild(b);
  }
  overlay.appendChild(box);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
}

$('#btn-add-scene').addEventListener('click', () => {
  state.getProject().storyboard.push({
    id: state.uid(), imageId: null, title: '', caption: '', duration: 4, effect: 'zoom-in',
  });
  state.save(); renderStoryboard();
});

$('#btn-to-video').addEventListener('click', () => {
  if (!state.getProject().storyboard.length) { toast('Chưa có cảnh nào trong storyboard.'); return; }
  showStep('video');
});

// ---------- Bước 5: Video ----------
let musicFile = null;

function renderVideoStep() {
  const canvas = $('#video-canvas');
  const proj = state.getProject();
  video.buildTimeline(proj).then(scenes => {
    if (scenes.length) {
      video.drawFrame(canvas.getContext('2d'), scenes[0], 0, { captions: $('#show-captions').checked });
    } else {
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#1c1417';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#fff';
      ctx.font = '44px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Chưa có cảnh nào', canvas.width / 2, canvas.height / 2);
    }
  });
}

$('#bg-music').addEventListener('change', (e) => {
  musicFile = e.target.files[0] || null;
  $('#music-name').textContent = musicFile ? `🎵 ${musicFile.name}` : 'Chưa chọn nhạc';
});

$('#btn-preview').addEventListener('click', async () => {
  const scenes = await video.buildTimeline(state.getProject());
  if (!scenes.length) { toast('Chưa có cảnh nào.'); return; }
  video.playPreview($('#video-canvas'), scenes, { captions: $('#show-captions').checked });
});

$('#btn-stop-preview').addEventListener('click', () => video.stopPreview());

$('#btn-export').addEventListener('click', async () => {
  const proj = state.getProject();
  const scenes = await video.buildTimeline(proj);
  if (!scenes.length) { toast('Chưa có cảnh nào để xuất.'); return; }
  const btn = $('#btn-export');
  const progressBox = $('#export-progress'), bar = $('#export-bar'), label = $('#export-label');
  btn.disabled = true;
  progressBox.classList.remove('hidden');
  label.textContent = 'Đang xuất... Giữ tab này mở nhé.';
  try {
    const { blob, ext } = await video.exportVideo($('#video-canvas'), scenes, {
      musicFile,
      musicVolume: Number($('#music-volume').value) / 100,
      captions: $('#show-captions').checked,
      onProgress: (p) => { bar.style.width = Math.round(p * 100) + '%'; },
    });
    const name = (proj.product.name || 'video-review').replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase();
    video.downloadBlob(blob, `${name}.${ext}`);
    label.textContent = 'Xong! Video đã được tải xuống.';
    toast('🎉 Xuất video thành công!');
  } catch (err) {
    label.textContent = '';
    toast('Lỗi xuất video: ' + err.message, 5000);
  } finally {
    btn.disabled = false;
    setTimeout(() => progressBox.classList.add('hidden'), 3000);
  }
});

$('#btn-export-voiceover').addEventListener('click', () => {
  const proj = state.getProject();
  const lines = proj.storyboard.map((s, i) =>
    `[Cảnh ${i + 1} — ${s.duration}s]\n${s.caption || '(không lời thoại)'}\n`);
  if (!lines.length) { toast('Chưa có storyboard.'); return; }
  const text = `LỜI THOẠI VIDEO: ${proj.product.name}\n${'='.repeat(40)}\n\n` + lines.join('\n');
  video.downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), 'loi-thoai.txt');
});

let speaking = false;
$('#btn-tts-preview').addEventListener('click', () => {
  if (!('speechSynthesis' in window)) { toast('Trình duyệt không hỗ trợ đọc giọng máy.'); return; }
  if (speaking) { speechSynthesis.cancel(); speaking = false; return; }
  const text = state.getProject().storyboard.map(s => s.caption).filter(Boolean).join('. ');
  if (!text) { toast('Chưa có lời thoại.'); return; }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'vi-VN';
  const viVoice = speechSynthesis.getVoices().find(v => v.lang.startsWith('vi'));
  if (viVoice) u.voice = viVoice;
  u.onend = () => { speaking = false; };
  speaking = true;
  speechSynthesis.speak(u);
  toast('Đang đọc thử — bấm lại để dừng. (Giọng máy chỉ để nghe thử, video dùng phụ đề)');
});

// ---------- Cài đặt ----------
$('#btn-settings').addEventListener('click', () => {
  const s = state.getSettings();
  $('#api-key').value = s.apiKey || '';
  $('#api-model').value = s.model || 'claude-opus-5';
  $('#settings-modal').classList.remove('hidden');
});
$('#btn-close-settings').addEventListener('click', () => $('#settings-modal').classList.add('hidden'));
$('#btn-save-settings').addEventListener('click', () => {
  state.saveSettings({ apiKey: $('#api-key').value.trim(), model: $('#api-model').value });
  $('#settings-modal').classList.add('hidden');
  toast(hasApiKey() ? 'Đã lưu — nội dung sẽ được sinh bằng AI ✨' : 'Đã lưu — dùng thư viện mẫu (không AI).');
});
$('#settings-modal').addEventListener('click', (e) => {
  if (e.target === $('#settings-modal')) $('#settings-modal').classList.add('hidden');
});

// Tự lưu form sản phẩm khi gõ
['#p-name', '#p-category', '#p-price', '#p-link', '#p-features', '#p-audience', '#p-pain']
  .forEach(sel => $(sel).addEventListener('change', saveProductForm));

// ---------- Khởi động ----------
renderProjectSelect();
loadProductForm();
showStep('product');
