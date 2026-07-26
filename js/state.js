// Quản lý dự án + lưu localStorage

const STORE_KEY = 'mebe-studio-projects-v1';
const SETTINGS_KEY = 'mebe-studio-settings-v1';

export const CATEGORY_LABELS = {
  'sua-bim': 'Sữa & Bỉm tã',
  'an-dam': 'Ăn dặm & Dinh dưỡng',
  'do-dung': 'Đồ dùng cho bé',
  'do-choi': 'Đồ chơi & Giáo dục sớm',
  'cham-soc-be': 'Chăm sóc bé',
  'me-bau': 'Mẹ bầu & Sau sinh',
  'thoi-trang': 'Thời trang mẹ & bé',
  'khac': 'Khác',
};

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function newProject(name) {
  return {
    id: uid(),
    name: name || 'Dự án mới',
    createdAt: Date.now(),
    product: {
      name: '', category: 'do-dung', price: '', link: '',
      features: '', audience: '', pain: '', images: [],
    },
    ideas: [],
    selectedIdeaId: null,
    script: { sections: [] },
    caption: '',
    storyboard: [],
  };
}

let data = load();

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && Array.isArray(d.projects) && d.projects.length) return d;
    }
  } catch (e) { console.warn('Không đọc được dữ liệu đã lưu:', e); }
  const p = newProject('Dự án đầu tiên');
  return { projects: [p], currentId: p.id };
}

export function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    console.error('Lưu thất bại (có thể đầy bộ nhớ):', e);
    return false;
  }
}

export function getProjects() { return data.projects; }

export function getProject() {
  return data.projects.find(p => p.id === data.currentId) || data.projects[0];
}

export function setCurrent(id) {
  if (data.projects.some(p => p.id === id)) {
    data.currentId = id;
    save();
  }
}

export function addProject(name) {
  const p = newProject(name);
  data.projects.push(p);
  data.currentId = p.id;
  save();
  return p;
}

export function deleteCurrent() {
  data.projects = data.projects.filter(p => p.id !== data.currentId);
  if (!data.projects.length) data.projects.push(newProject('Dự án mới'));
  data.currentId = data.projects[0].id;
  save();
}

// ---- Cài đặt AI ----
export function getSettings() {
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
  } catch { return {}; }
}

export function saveSettings(s) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

// ---- Nén ảnh thành dataURL JPEG ----
export function compressImage(file, maxSide = 1080, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      const scale = Math.min(1, maxSide / Math.max(width, height));
      width = Math.round(width * scale);
      height = Math.round(height * scale);
      const c = document.createElement('canvas');
      c.width = width; c.height = height;
      c.getContext('2d').drawImage(img, 0, 0, width, height);
      resolve(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Không đọc được ảnh')); };
    img.src = url;
  });
}
