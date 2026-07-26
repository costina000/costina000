// Dựng video 9:16 trên canvas: xem trước + xuất file (MediaRecorder)

const W = 1080, H = 1920, FPS = 30;

// ---------- Chuẩn bị timeline ----------

function loadImage(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

export async function buildTimeline(project) {
  const imgById = Object.fromEntries((project.product.images || []).map(i => [i.id, i.dataUrl]));
  const scenes = [];
  for (const s of project.storyboard) {
    const dataUrl = s.imageId ? imgById[s.imageId] : null;
    scenes.push({
      img: dataUrl ? await loadImage(dataUrl) : null,
      title: s.title || '',
      caption: s.caption || '',
      duration: Math.max(1, Number(s.duration) || 4),
      effect: s.effect || 'zoom-in',
    });
  }
  return scenes;
}

export function totalDuration(scenes) {
  return scenes.reduce((a, s) => a + s.duration, 0);
}

// ---------- Vẽ 1 frame ----------

function drawCover(ctx, img, scale, dx, dy) {
  const r = Math.max(W / img.width, H / img.height) * scale;
  const w = img.width * r, h = img.height * r;
  ctx.drawImage(img, (W - w) / 2 + dx * (w - W) / 2, (H - h) / 2 + dy * (h - H) / 2, w, h);
}

function wrapText(ctx, text, maxWidth) {
  const lines = [];
  for (const rawLine of String(text).split('\n')) {
    const words = rawLine.split(' ');
    let line = '';
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    lines.push(line);
  }
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawFrame(ctx, scene, t, opts = {}) {
  // t: 0..1 trong cảnh
  ctx.save();
  ctx.clearRect(0, 0, W, H);

  // Nền
  if (scene.img) {
    let scale = 1, dx = 0, dy = 0;
    const k = 0.12; // biên độ hiệu ứng
    switch (scene.effect) {
      case 'zoom-in': scale = 1 + k * t; break;
      case 'zoom-out': scale = 1 + k * (1 - t); break;
      case 'pan-left': scale = 1 + k; dx = 1 - 2 * t; break;
      case 'pan-right': scale = 1 + k; dx = -1 + 2 * t; break;
      default: scale = 1 + k * t;
    }
    drawCover(ctx, scene.img, scale, dx, dy);
  } else {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#ffd9df');
    g.addColorStop(1, '#ffeede');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.font = '200px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🍼', W / 2, H / 2);
  }

  // Overlay tối nhẹ trên/dưới để chữ nổi
  const top = ctx.createLinearGradient(0, 0, 0, 500);
  top.addColorStop(0, 'rgba(0,0,0,0.45)');
  top.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, W, 500);
  const bot = ctx.createLinearGradient(0, H - 650, 0, H);
  bot.addColorStop(0, 'rgba(0,0,0,0)');
  bot.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = bot;
  ctx.fillRect(0, H - 650, W, 650);

  // Tiêu đề (chữ trên màn hình)
  if (scene.title) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = '700 64px "Segoe UI", system-ui, sans-serif';
    const lines = wrapText(ctx, scene.title, W - 160);
    const appear = Math.min(1, t * 6); // hiện nhanh đầu cảnh
    ctx.globalAlpha = appear;
    let y = 120 - (1 - appear) * 30;
    for (const line of lines) {
      ctx.lineWidth = 12;
      ctx.strokeStyle = 'rgba(0,0,0,0.65)';
      ctx.strokeText(line, W / 2, y);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(line, W / 2, y);
      y += 82;
    }
    ctx.globalAlpha = 1;
  }

  // Phụ đề (lời thoại)
  if (opts.captions !== false && scene.caption) {
    ctx.font = '400 46px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const lines = wrapText(ctx, scene.caption, W - 220);
    const lh = 62;
    const blockH = lines.length * lh + 40;
    const y0 = H - 260 - blockH;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, 70, y0, W - 140, blockH, 24);
    ctx.fill();
    ctx.fillStyle = '#fff';
    lines.forEach((line, i) => ctx.fillText(line, W / 2, y0 + 20 + i * lh));
  }

  // Thanh tiến độ cảnh
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(0, H - 14, W, 14);
  ctx.fillStyle = '#f26d85';
  ctx.fillRect(0, H - 14, W * t, 14);

  ctx.restore();
}

function sceneAt(scenes, time) {
  let acc = 0;
  for (const s of scenes) {
    if (time < acc + s.duration) return { scene: s, t: (time - acc) / s.duration };
    acc += s.duration;
  }
  const last = scenes[scenes.length - 1];
  return { scene: last, t: 1 };
}

// ---------- Xem trước ----------

let previewRaf = null;

export function stopPreview() {
  if (previewRaf) cancelAnimationFrame(previewRaf);
  previewRaf = null;
}

export function playPreview(canvas, scenes, opts = {}) {
  stopPreview();
  const ctx = canvas.getContext('2d');
  const total = totalDuration(scenes);
  const start = performance.now();
  const tick = (now) => {
    const time = (now - start) / 1000;
    if (time >= total) {
      const { scene } = sceneAt(scenes, total - 0.01);
      drawFrame(ctx, scene, 1, opts);
      previewRaf = null;
      opts.onEnd && opts.onEnd();
      return;
    }
    const { scene, t } = sceneAt(scenes, time);
    drawFrame(ctx, scene, t, opts);
    previewRaf = requestAnimationFrame(tick);
  };
  previewRaf = requestAnimationFrame(tick);
}

// ---------- Xuất video ----------

function pickMimeType() {
  const candidates = [
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  return candidates.find(c => window.MediaRecorder && MediaRecorder.isTypeSupported(c)) || '';
}

export async function exportVideo(canvas, scenes, { musicFile, musicVolume = 0.6, captions = true, onProgress } = {}) {
  stopPreview();
  const ctx = canvas.getContext('2d');
  const total = totalDuration(scenes);
  const mimeType = pickMimeType();
  if (!mimeType) throw new Error('Trình duyệt không hỗ trợ ghi video. Hãy dùng Chrome/Edge mới nhất.');

  const stream = canvas.captureStream(FPS);

  // Nhạc nền (nếu có)
  let audioCtx = null;
  if (musicFile) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const buf = await audioCtx.decodeAudioData(await musicFile.arrayBuffer());
    const dest = audioCtx.createMediaStreamDestination();
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const gain = audioCtx.createGain();
    gain.gain.value = musicVolume;
    src.connect(gain).connect(dest);
    src.start();
    dest.stream.getAudioTracks().forEach(tr => stream.addTrack(tr));
  }

  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8_000_000 });
  const chunks = [];
  recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };

  const done = new Promise((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType.split(';')[0] }));
    recorder.onerror = (e) => reject(e.error || new Error('Ghi video thất bại'));
  });

  recorder.start(250);
  const start = performance.now();

  await new Promise((resolve) => {
    const tick = (now) => {
      const time = (now - start) / 1000;
      if (time >= total) { resolve(); return; }
      const { scene, t } = sceneAt(scenes, time);
      drawFrame(ctx, scene, t, { captions });
      onProgress && onProgress(time / total);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  recorder.stop();
  const blob = await done;
  if (audioCtx) audioCtx.close();
  onProgress && onProgress(1);

  const ext = mimeType.startsWith('video/mp4') ? 'mp4' : 'webm';
  return { blob, ext };
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
