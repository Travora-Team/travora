/**
 * Real TF-IDF + Cosine Similarity Recommendation Engine
 * Supports Arabic & English tourism text normalization, implicit user preference
 * vector construction (Cold-Start elimination without long surveys), and instant
 * cosine similarity ranking across reels and tourism services.
 */

const ARABIC_STOP_WORDS = new Set([
  'في', 'من', 'على', 'الي', 'عن', 'مع', 'هذا', 'هذه', 'ذلك', 'تلك',
  'التي', 'الذي', 'الذين', 'كان', 'كانت', 'يكون', 'تكون', 'هو', 'هي',
  'هم', 'نحن', 'انت', 'انتم', 'او', 'ثم', 'لكن', 'بل', 'حتى', 'منذ',
  'عند', 'بين', 'فوق', 'تحت', 'امام', 'خلف', 'حول', 'خلال', 'عبر', 'كل',
  'بعض', 'اكثر', 'اقل', 'جدا', 'فقط', 'ايضا', 'حيث', 'كما', 'لذا', 'لان',
  'ما', 'لا', 'لم', 'لن', 'قد', 'لقد', 'ان', 'انها', 'انه', 'بها', 'به',
  'فيها', 'فيه', 'عليها', 'عليه', 'منها', 'منه', 'لها', 'له', 'معها', 'معه',
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'your', 'into', 'are',
]);

const ACTION_WEIGHTS = {
  watch: 1.2,
  like: 2.0,
  save: 3.0,
  plan: 3.5,
};

function normalizeArabic(text = '') {
  return String(text || '')
    .toLowerCase()
    // Remove Arabic tashkeel / diacritics
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    // Normalize Alef, Teh Marbuta, Alef Maksura
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    // Keep Arabic letters, English letters, numbers, and spaces
    .replace(/[^\u0600-\u06FFa-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(text = '') {
  const normalized = normalizeArabic(text);
  if (!normalized) return [];
  return normalized
    .split(' ')
    .map((tok) => {
      // Strip common Arabic definite article "ال" for better root matching
      if (tok.length > 4 && tok.startsWith('ال')) {
        return tok.slice(2);
      }
      return tok;
    })
    .filter((tok) => tok.length >= 2 && !ARABIC_STOP_WORDS.has(tok));
}

function buildReelDocumentText(reel) {
  // Weight tags, category, and place keywords slightly higher by repeating key semantic fields
  const parts = [
    reel.title_ar || '',
    reel.place_name_ar || '',
    reel.city_name_ar || '',
    reel.category_ar || '',
    reel.category_ar || '',
    reel.short_info_ar || '',
    reel.caption_ar || '',
    reel.tags_ar || '',
    reel.tags_ar || '',
    reel.vibe_keywords || '',
    reel.vibe_keywords || '',
  ];
  return parts.join(' ');
}

function computeTermFrequency(tokens) {
  const tf = new Map();
  if (!tokens.length) return tf;
  for (const t of tokens) {
    tf.set(t, (tf.get(t) || 0) + 1);
  }
  const len = tokens.length;
  for (const [term, count] of tf.entries()) {
    tf.set(term, count / len);
  }
  return tf;
}

function buildTfidfCorpus(reels) {
  const docs = reels.map((reel) => {
    const tokens = tokenize(buildReelDocumentText(reel));
    return {
      id: reel.id,
      tokens,
      tf: computeTermFrequency(tokens),
    };
  });

  const df = new Map();
  for (const doc of docs) {
    const uniqueTerms = new Set(doc.tokens);
    for (const term of uniqueTerms) {
      df.set(term, (df.get(term) || 0) + 1);
    }
  }

  const N = Math.max(1, docs.length);
  const idf = new Map();
  for (const [term, count] of df.entries()) {
    // Smooth IDF formula: ln((N + 1) / (df + 1)) + 1
    idf.set(term, Math.log((N + 1) / (count + 1)) + 1);
  }

  const vectors = new Map();
  for (const doc of docs) {
    const vec = new Map();
    for (const [term, tfVal] of doc.tf.entries()) {
      vec.set(term, tfVal * (idf.get(term) || 1));
    }
    vectors.set(doc.id, vec);
  }

  return { idf, vectors };
}

function vectorizeTextWithIdf(text, idf) {
  const tokens = tokenize(text);
  const tf = computeTermFrequency(tokens);
  const vec = new Map();
  for (const [term, tfVal] of tf.entries()) {
    const idfVal = idf.get(term) || 1.25;
    vec.set(term, tfVal * idfVal);
  }
  return vec;
}

function cosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.size === 0 || vecB.size === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const [term, valA] of vecA.entries()) {
    normA += valA * valA;
    const valB = vecB.get(term);
    if (valB !== undefined) {
      dot += valA * valB;
    }
  }
  for (const valB of vecB.values()) {
    normB += valB * valB;
  }

  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function getSharedTopTerms(vecA, vecB, limit = 4) {
  if (!vecA || !vecB) return [];
  const shared = [];
  for (const [term, valA] of vecA.entries()) {
    const valB = vecB.get(term);
    if (valB !== undefined) {
      shared.push({ term, score: valA * valB });
    }
  }
  shared.sort((a, b) => b.score - a.score);
  return shared.slice(0, limit).map((s) => s.term);
}

/**
 * Builds an implicit User Preference Vector from interaction history
 * (views, likes, saves, plan builds) — eliminating onboarding surveys.
 */
function buildUserPreferenceVector(interactions, corpusVectors, focusReelId = null) {
  const profileVec = new Map();
  let totalWeight = 0;

  for (const item of interactions) {
    const reelVec = corpusVectors.get(item.reel_id);
    if (!reelVec) continue;
    const baseWeight = ACTION_WEIGHTS[item.action] || 1.0;
    const durationBoost =
      item.action === 'watch' && Number(item.watch_seconds) >= 8 ? 1.4 : 1.0;
    const weight = baseWeight * durationBoost;
    totalWeight += weight;

    for (const [term, val] of reelVec.entries()) {
      profileVec.set(term, (profileVec.get(term) || 0) + val * weight);
    }
  }

  // If a specific reel is focused/selected, blend its vector for instant similarity pivot
  if (focusReelId && corpusVectors.has(focusReelId)) {
    const focusVec = corpusVectors.get(focusReelId);
    const focusWeight = totalWeight > 0 ? Math.max(1.5, totalWeight * 0.45) : 3.0;
    totalWeight += focusWeight;
    for (const [term, val] of focusVec.entries()) {
      profileVec.set(term, (profileVec.get(term) || 0) + val * focusWeight);
    }
  }

  if (totalWeight > 0) {
    for (const [term, val] of profileVec.entries()) {
      profileVec.set(term, val / totalWeight);
    }
  }

  return profileVec;
}

function inferPersonaAndCategories(reels, interactions, profileVec, corpusVectors) {
  const topTerms = [...profileVec.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7)
    .map(([term, weight]) => ({
      term,
      weight: Number(weight.toFixed(3)),
    }));

  const categoryScores = new Map();
  for (const reel of reels) {
    const cat = reel.category_ar || 'معالم وتجارب';
    const vec = corpusVectors.get(reel.id);
    const sim = profileVec.size > 0 ? cosineSimilarity(profileVec, vec) : 0.25;
    const current = categoryScores.get(cat) || { sum: 0, count: 0 };
    categoryScores.set(cat, { sum: current.sum + sim, count: current.count + 1 });
  }

  const categories = [...categoryScores.entries()]
    .map(([category, info]) => ({
      category,
      affinityPercent: Math.min(99, Math.max(18, Math.round((info.sum / info.count) * 100))),
    }))
    .sort((a, b) => b.affinityPercent - a.affinityPercent)
    .slice(0, 5);

  const topCat = categories[0]?.category || 'مستكشف متوازن';
  const personaMap = {
    'آثار وحضارة': 'مستكشف التاريخ والحضارة الفرعونية',
    'بحر وغوص': 'عاشق البحر الأحمر والمغامرات البحرية',
    'فخامة وضيافة': 'مسافر الرفاهية والضيافة الملكية VIP',
    'تراث وثقافة': 'محب الثقافة الأصيلة والأسواق التراثية',
    'نيل واستجمام': 'باحث عن الهدوء والرحلات النيلية الساحرة',
  };

  const signals = {
    watches: interactions.filter((i) => i.action === 'watch').length,
    likes: interactions.filter((i) => i.action === 'like').length,
    saves: interactions.filter((i) => i.action === 'save').length,
    plans: interactions.filter((i) => i.action === 'plan').length,
  };

  const totalSignals = signals.watches + signals.likes + signals.saves + signals.plans;

  return {
    personaTitle:
      totalSignals === 0
        ? 'جاري استكشاف ذوقك تلقائياً أثناء المشاهدة...'
        : personaMap[topCat] || `مهتم بـ ${topCat}`,
    totalSignals,
    signals,
    topTerms,
    categories,
    algorithm: 'TF-IDF + Cosine Similarity',
  };
}

module.exports = {
  ACTION_WEIGHTS,
  normalizeArabic,
  tokenize,
  buildTfidfCorpus,
  vectorizeTextWithIdf,
  cosineSimilarity,
  getSharedTopTerms,
  buildUserPreferenceVector,
  inferPersonaAndCategories,
};
