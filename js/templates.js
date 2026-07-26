// Thư viện mẫu nội dung tiếng Việt cho ngách Mẹ & Bé (dùng khi không có API key)

import { uid, CATEGORY_LABELS } from './state.js';

function featureList(product) {
  return (product.features || '')
    .split('\n').map(s => s.trim()).filter(Boolean);
}

function firstFeature(product, fallback = 'dùng rất tiện') {
  return featureList(product)[0] || fallback;
}

const IDEA_ARCHETYPES = [
  {
    angle: 'Trải nghiệm thực tế',
    title: p => `Review thật lòng ${p.name} sau 2 tuần mẹ dùng cho con`,
    hook: p => `Nói thật là lúc đầu mình không định mua ${p.name} đâu, nhưng mà...`,
    outline: p => `Kể lại hành trình dùng thử: lý do mua → ấn tượng ban đầu → điểm thích nhất (${firstFeature(p)}) → điểm chưa ưng → chốt có đáng tiền không.`,
  },
  {
    angle: 'Giải quyết nỗi đau',
    title: p => `${p.pain ? 'Hết cảnh "' + p.pain.slice(0, 40) + '..."' : 'Cứu tinh của mẹ bỉm'} nhờ ${p.name}`,
    hook: p => p.pain
      ? `Mẹ nào đang khổ sở vì ${p.pain.toLowerCase()} thì dừng lại xem ngay nhé!`
      : `Món đồ này đúng kiểu sinh ra để giải cứu mẹ bỉm sữa luôn á!`,
    outline: p => `Mở đầu bằng cảnh nỗi đau quen thuộc của mẹ bỉm → giới thiệu ${p.name} là giải pháp → demo cách dùng → so sánh trước/sau khi có → kêu gọi lấy link ở giỏ hàng.`,
  },
  {
    angle: 'Đập hộp + Đánh giá nhanh',
    title: p => `Đập hộp ${p.name} giá ${p.price || 'hạt dẻ'} trên Shopee — có đáng mua?`,
    hook: p => `${p.price ? 'Chỉ ' + p.price + ' thôi' : 'Giá này'} mà được hẳn thế này thì mẹ nào cũng nên có một cái!`,
    outline: p => `Đập hộp, soi chi tiết từng món trong hộp → chấm điểm chất liệu, hoàn thiện → thử dùng ngay tại chỗ → chốt điểm 1-10 và ai nên mua.`,
  },
  {
    angle: 'Top tính năng',
    title: p => `${Math.min(5, Math.max(3, featureList(p).length || 3))} lý do ${p.name} đáng từng đồng`,
    hook: p => `Nếu bạn còn phân vân về ${p.name} thì đây là những lý do mình chốt đơn không hối hận!`,
    outline: p => `Liệt kê nhanh từng tính năng kèm cảnh demo: ${featureList(p).slice(0, 4).join(' • ') || 'các điểm nổi bật của sản phẩm'} → mỗi ý 1 cảnh ngắn → chốt bằng giá và link.`,
  },
  {
    angle: 'Sai lầm thường gặp',
    title: p => `Đừng mua ${p.name} nếu chưa biết 3 điều này!`,
    hook: p => `Khoan chốt đơn ${p.name}! Xem hết video này đã rồi quyết định nhé các mẹ.`,
    outline: p => `Giữ chân người xem bằng cấu trúc "cảnh báo": 3 điều cần biết (chọn phân loại nào, dùng sao cho đúng, giá ở đâu tốt nhất) → mỗi điều lồng khéo ưu điểm sản phẩm → chốt link Shopee giá tốt.`,
  },
  {
    angle: 'Một ngày của mẹ và bé',
    title: p => `Một ngày của 2 mẹ con từ khi có ${p.name}`,
    hook: p => `Từ ngày có em này, một ngày của 2 mẹ con mình nhàn hơn hẳn!`,
    outline: p => `Kể chuyện theo mốc thời gian sáng → trưa → tối, mỗi mốc là 1 tình huống sản phẩm phát huy tác dụng → cảm nhận chân thật → nhắc nhẹ link ở giỏ hàng.`,
  },
];

export function templateIdeas(product) {
  return IDEA_ARCHETYPES.map(a => ({
    id: uid(),
    angle: a.angle,
    title: a.title(product),
    hook: a.hook(product),
    outline: a.outline(product),
  }));
}

// ---- Kịch bản mẫu ----

export function templateScript(product, idea) {
  const feats = featureList(product);
  const cat = CATEGORY_LABELS[product.category] || 'Mẹ & Bé';
  const pain = product.pain || 'chăm con vất vả, thiếu thời gian';
  const price = product.price || 'giá cực tốt';

  const sections = [
    {
      id: uid(), name: 'Hook (0–3s)', duration: 3,
      voiceover: idea?.hook || `Mẹ bỉm ơi, món này đáng sắm lắm nè: ${product.name}!`,
      onScreen: idea?.title || `Review ${product.name}`,
      visual: 'Cận cảnh sản phẩm + mặt ngạc nhiên. Chữ to, màu nổi. Vào thẳng vấn đề, không chào hỏi dài dòng.',
    },
    {
      id: uid(), name: 'Vấn đề của mẹ', duration: 6,
      voiceover: `Chắc nhiều mẹ giống mình: ${pain}. Mình cũng từng loay hoay đủ cách mà không ổn.`,
      onScreen: 'Nỗi khổ quen thuộc của mẹ bỉm 😮‍💨',
      visual: 'Cảnh minh hoạ vấn đề (quay thực tế hoặc ảnh chụp tình huống). Nhạc chậm lại một nhịp.',
    },
    {
      id: uid(), name: 'Giới thiệu sản phẩm', duration: 6,
      voiceover: `Cho đến khi mình biết đến ${product.name} — ngành hàng ${cat.toLowerCase()} bên Shopee, đang bán ${price}.`,
      onScreen: `${product.name}\n${price}`,
      visual: 'Đập hộp / xoay sản phẩm 360 độ. Zoom vào logo, chi tiết hoàn thiện.',
    },
  ];

  const featScenes = (feats.length ? feats : ['Dùng tiện, thao tác đơn giản', 'Chất liệu an toàn cho bé']).slice(0, 4);
  featScenes.forEach((f, i) => {
    sections.push({
      id: uid(), name: `Điểm cộng ${i + 1}`, duration: 6,
      voiceover: `${i === 0 ? 'Điều mình ưng nhất là' : i === 1 ? 'Thứ hai là' : 'Chưa hết,'} ${f.toLowerCase()}.`,
      onScreen: `✔ ${f}`,
      visual: `Demo cận cảnh tính năng: ${f}. Mỗi ý 1 cảnh ngắn, cắt nhanh.`,
    });
  });

  sections.push(
    {
      id: uid(), name: 'Đánh giá thật', duration: 6,
      voiceover: `Tất nhiên không có gì hoàn hảo, nhưng với mức giá ${price} thì mình thấy quá ổn so với những gì nhận được. Chấm 9/10 nha các mẹ.`,
      onScreen: '9/10 — Đáng tiền! ⭐⭐⭐⭐⭐',
      visual: 'Quay cảnh mẹ/bé dùng sản phẩm vui vẻ. Overlay điểm số.',
    },
    {
      id: uid(), name: 'CTA (kêu gọi)', duration: 5,
      voiceover: `Mình để link Shopee ở phần bình luận và giỏ hàng rồi đó. Săn lúc có mã giảm giá là hời lắm luôn. Theo dõi mình để xem thêm đồ hay cho mẹ và bé nhé!`,
      onScreen: '👉 Link Shopee ở bình luận\n❤️ Follow để xem thêm',
      visual: 'Cầm sản phẩm vẫy chào + mũi tên chỉ xuống. Đặt nhạc chốt vui tươi.',
    },
  );

  return { sections, caption: templateCaption(product, idea) };
}

export function templateCaption(product, idea) {
  const feats = featureList(product).slice(0, 4).map(f => `✔️ ${f}`).join('\n');
  return [
    `${idea?.title || 'Review ' + product.name} 🍼`,
    '',
    product.pain ? `Mẹ nào đang gặp cảnh "${product.pain}" thì xem ngay nhé!` : 'Món đồ đáng sắm cho mẹ và bé đây ạ!',
    '',
    feats,
    '',
    product.price ? `💰 Giá tham khảo: ${product.price}` : '',
    `🛒 Mua tại Shopee: ${product.link || '(dán link affiliate của bạn vào đây)'}`,
    '',
    '#mevabe #dochobe #mebimsua #reviewdotot #shopee #giadinh',
  ].filter(l => l !== null).join('\n').replace(/\n{3,}/g, '\n\n');
}
