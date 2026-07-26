// Gọi Claude API sinh nội dung; nếu không có API key thì dùng thư viện mẫu.

import { getSettings, uid, CATEGORY_LABELS } from './state.js';
import { templateIdeas, templateScript } from './templates.js';

const API_URL = 'https://api.anthropic.com/v1/messages';

export function hasApiKey() {
  return Boolean((getSettings().apiKey || '').trim());
}

async function callClaude(prompt, schema) {
  const { apiKey, model } = getSettings();
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey.trim(),
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: model || 'claude-opus-5',
      max_tokens: 8000,
      output_config: { format: { type: 'json_schema', schema } },
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.error?.message || `Lỗi API (${res.status})`);
  }
  const data = await res.json();
  if (data.stop_reason === 'refusal') {
    throw new Error('AI từ chối yêu cầu này, hãy thử điều chỉnh nội dung.');
  }
  const text = (data.content || []).find(b => b.type === 'text')?.text;
  if (!text) throw new Error('AI không trả về nội dung.');
  return JSON.parse(text);
}

function productBrief(product) {
  return [
    `Tên sản phẩm: ${product.name}`,
    `Ngành hàng: ${CATEGORY_LABELS[product.category] || product.category}`,
    product.price ? `Giá: ${product.price}` : '',
    product.features ? `Điểm nổi bật:\n${product.features}` : '',
    product.audience ? `Khách hàng mục tiêu: ${product.audience}` : '',
    product.pain ? `Nỗi đau sản phẩm giải quyết: ${product.pain}` : '',
  ].filter(Boolean).join('\n');
}

// ---------- Sinh ý tưởng ----------

const IDEAS_SCHEMA = {
  type: 'object',
  properties: {
    ideas: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          angle: { type: 'string' },
          hook: { type: 'string' },
          outline: { type: 'string' },
        },
        required: ['title', 'angle', 'hook', 'outline'],
        additionalProperties: false,
      },
    },
  },
  required: ['ideas'],
  additionalProperties: false,
};

export async function generateIdeas(product) {
  if (!hasApiKey()) return templateIdeas(product);

  const prompt = `Bạn là chuyên gia content video ngắn (Facebook Reels) ngách Mẹ & Bé tại Việt Nam, chuyên video review sản phẩm gắn link affiliate Shopee.

Thông tin sản phẩm:
${productBrief(product)}

Hãy đề xuất 6 ý tưởng video review khác nhau cho sản phẩm này. Mỗi ý tưởng gồm:
- title: tiêu đề video hấp dẫn (tiếng Việt, giọng mẹ bỉm gần gũi)
- angle: góc tiếp cận ngắn gọn (VD: "Trải nghiệm thực tế", "Giải quyết nỗi đau", "Đập hộp"...)
- hook: câu mở đầu 3 giây đầu tiên giữ chân người xem
- outline: mô tả ngắn mạch nội dung video (2-3 câu)

Yêu cầu: đa dạng góc tiếp cận, tự nhiên như mẹ bỉm chia sẻ thật, tránh giọng quảng cáo lộ liễu, phù hợp thuật toán Facebook Reels.`;

  const out = await callClaude(prompt, IDEAS_SCHEMA);
  return out.ideas.map(i => ({ id: uid(), ...i }));
}

// ---------- Sinh kịch bản ----------

const SCRIPT_SCHEMA = {
  type: 'object',
  properties: {
    sections: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          duration: { type: 'integer' },
          voiceover: { type: 'string' },
          onScreen: { type: 'string' },
          visual: { type: 'string' },
        },
        required: ['name', 'duration', 'voiceover', 'onScreen', 'visual'],
        additionalProperties: false,
      },
    },
    caption: { type: 'string' },
  },
  required: ['sections', 'caption'],
  additionalProperties: false,
};

export async function generateScript(product, idea) {
  if (!hasApiKey()) return templateScript(product, idea);

  const prompt = `Bạn là biên kịch video ngắn (Facebook Reels 30-60 giây) ngách Mẹ & Bé tại Việt Nam, chuyên video review sản phẩm gắn link affiliate Shopee.

Thông tin sản phẩm:
${productBrief(product)}

Ý tưởng đã chọn:
- Tiêu đề: ${idea.title}
- Góc tiếp cận: ${idea.angle}
- Hook: ${idea.hook}
- Mạch nội dung: ${idea.outline}

Hãy viết kịch bản chi tiết chia theo phân cảnh (7-10 cảnh, tổng 35-55 giây). Mỗi cảnh gồm:
- name: tên phân cảnh (VD: "Hook (0-3s)", "Vấn đề", "Demo tính năng 1", "CTA"...)
- duration: thời lượng giây (số nguyên, 3-8)
- voiceover: lời thoại đọc trong cảnh — giọng mẹ bỉm Việt Nam tự nhiên, thân thiện, chân thật, không sáo rỗng
- onScreen: chữ hiện trên màn hình (ngắn gọn, có thể xuống dòng bằng \\n, dùng emoji hợp lý)
- visual: gợi ý quay/dựng cho cảnh đó

Cấu trúc bắt buộc: hook mạnh 3s đầu → nỗi đau/bối cảnh → giới thiệu sản phẩm → demo điểm nổi bật → đánh giá thật (có thể nêu 1 điểm trừ nhỏ để đáng tin) → CTA kêu người xem lấy link Shopee ở bình luận/giỏ hàng và follow kênh.

Đồng thời viết "caption": bài đăng Facebook kèm video — mở đầu hấp dẫn, tóm tắt điểm nổi bật bằng gạch đầu dòng emoji, chèn dòng "🛒 Mua tại Shopee: ${product.link || '[link]'}", kết thúc bằng 6-8 hashtag ngách mẹ và bé.`;

  const out = await callClaude(prompt, SCRIPT_SCHEMA);
  return {
    sections: out.sections.map(s => ({ id: uid(), ...s })),
    caption: out.caption,
  };
}
