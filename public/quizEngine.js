/**
 * Amrutveni Hair Care — Conditional quiz engine and SKU product mapping.
 * Shared across server, browser client, and unit tests.
 */

export const QUESTIONS = [
  {
    id: 'audience',
    stepLabel: 'Hair Profile',
    title: 'Who is this Amrutveni routine for?',
    subtitle: 'Our phyto-bioactive formulas are tailored by age and physiology.',
    options: [
      {
        value: 'women',
        label: 'Women (18+)',
        description: 'Parting density, hair fall & overnight root nourishment',
        badge: 'Women',
      },
      {
        value: 'men',
        label: 'Men (18+)',
        description: 'Crown thinning, receding hairline & botanical DHT defense',
        badge: 'Men',
      },
      {
        value: 'teen',
        label: 'Teenagers (13–19 yrs)',
        description: 'Scalp cooling, study-stress care & healthy growth',
        badge: 'Teen',
      },
      {
        value: 'junior',
        label: 'Children (3–12 yrs)',
        description: 'Tear-free gentle cleansing & preventive scalp care',
        badge: 'Junior',
      },
      {
        value: 'couple',
        label: 'Couple / Shared Home',
        description: 'His & Hers Elixirs + shared Hair Cleansing Nectar',
        badge: 'Couple',
      },
    ],
  },
  {
    id: 'junior_need',
    stepLabel: 'Junior Scalp Need',
    title: "What does your child's scalp need right now?",
    subtitle: 'Conditional pediatric track for safe, tear-free care.',
    condition: (answers) => answers.audience === 'junior',
    options: [
      {
        value: 'lice',
        label: 'Lice & Nit Defense',
        description: 'Safe botanical oil + tear-free wash without harsh chemicals',
      },
      {
        value: 'daily_wash',
        label: 'Gentle Daily Tear-Free Wash',
        description: 'Hydrolyzed milk proteins & chamomile for soft scalp care',
      },
    ],
  },
  {
    id: 'concern',
    stepLabel: 'Primary Concern',
    title: 'What is your #1 scalp or hair concern?',
    subtitle: 'Determines your core bioactive treatment and cleansing protocol.',
    condition: (answers) => answers.audience !== 'junior',
    options: [
      {
        value: 'hair_fall',
        label: 'Hair Fall & Thinning Density',
        description: 'Strengthen roots, reduce shedding & support regrowth',
      },
      {
        value: 'dandruff',
        label: 'Dandruff, Flakes & Itchy Scalp',
        description: 'Danapala, Tea Tree & Neem targeted clarifying relief',
      },
      {
        value: 'lice',
        label: 'Lice & Nit Removal',
        description: 'Custard apple seed & Neem botanical lipid treatment',
      },
      {
        value: 'daily_cleanse',
        label: 'Gentle Daily Cleansing (Hard-Water Care)',
        description: 'Reetha & Shikakai bio-chelators without stripping lipids',
      },
    ],
  },
  {
    id: 'scalp_condition',
    stepLabel: 'Scalp Condition',
    title: 'What does your scalp feel like?',
    subtitle: 'Conditional check to pair targeted clarifying or anti-dandruff support.',
    condition: (answers) => answers.audience !== 'junior' && answers.concern === 'hair_fall',
    options: [
      {
        value: 'clean_normal',
        label: 'Normal / Balanced Scalp',
        description: 'No major flaking or excess oiliness between washes',
      },
      {
        value: 'flaky_dandruff',
        label: 'Flaky, Itchy, or Dandruff-Prone',
        description: 'Visible flakes or scalp itchiness alongside hair fall',
      },
      {
        value: 'hard_water',
        label: 'Oily or Hard-Water Buildup',
        description: 'Roots feel coated or heavy after washing in borewell/hard water',
      },
    ],
  },
  {
    id: 'pack_preference',
    stepLabel: 'Routine Format',
    title: 'How would you like to start your routine?',
    subtitle: 'Choose between a complete AM/PM kit, full-size, or 50 ml trial.',
    options: [
      {
        value: 'starter_kit',
        label: 'Complete AM/PM Kit',
        description: 'Paired treatment + Cleansing Nectar for best protocol results',
      },
      {
        value: 'full_size',
        label: 'Full-Size 100 ml Regimen',
        description: '30–45 day supply for consistent nightly application',
      },
      {
        value: 'trial',
        label: 'Trial / Travel Pack (50 ml)',
        description: 'Compact 50 ml pack to test or carry on the go',
      },
    ],
  },
  {
    id: 'budget',
    stepLabel: 'Budget Tier',
    title: 'What is your preferred budget range?',
    subtitle: 'Exact Amrutveni MRP tiers in INR.',
    options: [
      {
        value: 'under_400',
        label: 'Under ₹400',
        description: 'Trial packs (₹395), DandroQit (₹190), Cleansing Nectar (₹130–₹250)',
      },
      {
        value: '400_to_1100',
        label: '₹400 – ₹1,100',
        description: '100 ml Elixirs (₹580–₹780) & Starter Kits (₹1,030)',
      },
      {
        value: '1100_plus',
        label: '₹1,100+ (Couple / Multi-Step)',
        description: 'Complete Couple Pack (₹1,810) or multi-product regimen',
      },
    ],
  },
];

export const PRODUCTS = [
  {
    id: 'AMR-ELX-W-100',
    sku: 'SKU-AMR-001',
    name: 'Amrutveni Hair Elixir for Women',
    variantSize: '100 ml',
    price: 780,
    audiences: ['women', 'couple'],
    concerns: ['hair_fall'],
    packTypes: ['full_size', 'starter_kit'],
    bioactives: ['Phytoestrogens', 'Fenugreek', 'Bhringraj', 'Brahmi'],
    protocol: 'Dispense 5–7 drops with dropper along parting line onto dry scalp at bedtime. Leave overnight.',
  },
  {
    id: 'AMR-ELX-W-050',
    sku: 'SKU-AMR-002',
    name: 'Amrutveni Hair Elixir for Women (Trial / Travel Pack)',
    variantSize: '50 ml',
    price: 395,
    audiences: ['women'],
    concerns: ['hair_fall'],
    packTypes: ['trial'],
    bioactives: ['Phytoestrogens', 'Fenugreek saponins', 'Virgin coconut lipids'],
    protocol: 'Dispense 5–7 drops on targeted scalp thinning areas nightly. Fast absorbing, no pillow stains.',
  },
  {
    id: 'AMR-ELX-M-100',
    sku: 'SKU-AMR-003',
    name: 'Amrutveni Hair Elixir for Men',
    variantSize: '100 ml',
    price: 780,
    audiences: ['men', 'couple'],
    concerns: ['hair_fall'],
    packTypes: ['full_size', 'starter_kit'],
    bioactives: ['Botanical 5-Alpha Reductase inhibitors', 'Beta-sitosterols', 'Bhringraj', 'Rosemary'],
    protocol: 'Apply 5–8 drops directly to crown and receding hairline before bed. Massage lightly 60 seconds.',
  },
  {
    id: 'AMR-ELX-M-050',
    sku: 'SKU-AMR-004',
    name: 'Amrutveni Hair Elixir for Men (Trial / Travel Pack)',
    variantSize: '50 ml',
    price: 395,
    audiences: ['men'],
    concerns: ['hair_fall'],
    packTypes: ['trial'],
    bioactives: ['Phytosterol lipid matrix', 'Beta-sitosterols', 'Amla', 'Sesame extract'],
    protocol: 'Apply 5–8 drops to crown and hairline nightly. Lightweight formulation leaves zero residue.',
  },
  {
    id: 'AMR-ELX-T-100',
    sku: 'SKU-AMR-005',
    name: 'Amrutveni Hair Elixir for Teenagers',
    variantSize: '100 ml',
    price: 580,
    audiences: ['teen'],
    concerns: ['hair_fall', 'daily_cleanse'],
    packTypes: ['full_size', 'starter_kit', 'trial'],
    bioactives: ['Brahmi', 'Amla', 'Centella asiatica', 'Herbal lipids'],
    protocol: 'Apply 4–6 drops 3–4 times a week on scalp parting before sleeping or 1 hour prior to wash.',
  },
  {
    id: 'AMR-CLN-A-100',
    sku: 'SKU-AMR-006',
    name: 'Amrutveni Hair Cleansing Nectar (Adults)',
    variantSize: '100 ml',
    price: 250,
    audiences: ['women', 'men', 'teen', 'couple'],
    concerns: ['daily_cleanse', 'hair_fall', 'dandruff'],
    packTypes: ['full_size', 'starter_kit'],
    bioactives: ['Reetha saponins', 'Shikakai', 'Hibiscus', 'Aloe vera'],
    protocol: 'Work 10–15 ml gently into wet scalp using circular motions. Cleanses without stripping lipids.',
  },
  {
    id: 'AMR-CLN-A-050',
    sku: 'SKU-AMR-007',
    name: 'Amrutveni Hair Cleansing Nectar (Adults - Mini)',
    variantSize: '50 ml',
    price: 130,
    audiences: ['women', 'men', 'teen'],
    concerns: ['daily_cleanse', 'hair_fall', 'dandruff'],
    packTypes: ['trial'],
    bioactives: ['Natural bio-chelators', 'Shikakai', 'Reetha', 'Aloe vera'],
    protocol: 'Wet hair thoroughly. Massage 7–10 ml into scalp and rinse clean with ambient water.',
  },
  {
    id: 'AMR-CLN-J-100',
    sku: 'SKU-AMR-008',
    name: 'Amrutveni Hair Cleansing Nectar Junior (Tear-Free)',
    variantSize: '100 ml',
    price: 250,
    audiences: ['junior'],
    concerns: ['daily_wash', 'lice'],
    packTypes: ['full_size', 'starter_kit'],
    bioactives: ['Hydrolyzed Milk Proteins', 'Coconut milk lipids', 'Calendula'],
    protocol: "Apply gently to child's wet scalp. Lathers mildly and rinses off instantly without stinging eyes.",
  },
  {
    id: 'AMR-CLN-J-050',
    sku: 'SKU-AMR-009',
    name: 'Amrutveni Hair Cleansing Nectar Junior (Tear-Free - Mini)',
    variantSize: '50 ml',
    price: 160,
    audiences: ['junior'],
    concerns: ['daily_wash'],
    packTypes: ['trial'],
    bioactives: ['Hydrolyzed Milk Protein', 'Organic coconut esters', 'Chamomile'],
    protocol: 'Apply to wet hair and scalp, massage smoothly, rinse thoroughly with lukewarm water.',
  },
  {
    id: 'AMR-TRT-DQIT-050',
    sku: 'SKU-AMR-010',
    name: 'Amrutveni DandroQit (Anti-Dandruff Intensive Oil)',
    variantSize: '50 ml',
    price: 190,
    audiences: ['women', 'men', 'teen', 'couple'],
    concerns: ['dandruff'],
    packTypes: ['trial', 'full_size'],
    bioactives: ['Wrightia tinctoria (Danapala)', 'Tea Tree', 'Neem', 'Camphor'],
    protocol: 'Apply onto dandruff-affected scalp for 45 mins to 2 hours (or overnight). Wash with Cleansing Nectar.',
  },
  {
    id: 'AMR-TRT-LQIR-050',
    sku: 'SKU-AMR-011',
    name: 'Amrutveni LiceQit (Safe Anti-Lice & Nit Oil)',
    variantSize: '50 ml',
    price: 175,
    audiences: ['junior', 'teen', 'women', 'men'],
    concerns: ['lice'],
    packTypes: ['trial', 'full_size'],
    bioactives: ['Custard apple seed oil', 'Karanja oil', 'Neem seed oil', 'Camphor'],
    protocol: 'Saturate hair strands and roots for 60 minutes, comb with nit comb, wash with Cleansing Nectar.',
  },
  {
    id: 'AMR-KIT-WOM-001',
    sku: 'SKU-AMR-012',
    name: "Amrutveni Women's Density & Regrowth Starter Kit",
    variantSize: '100ml + 100ml',
    price: 1030,
    audiences: ['women'],
    concerns: ['hair_fall'],
    packTypes: ['starter_kit'],
    bioactives: ['Hair Elixir for Women (100ml)', 'Hair Cleansing Nectar (100ml)'],
    protocol: 'AM: Wash 2–3x weekly with Cleansing Nectar. PM: Apply 5–7 drops Women’s Elixir nightly.',
  },
  {
    id: 'AMR-KIT-MEN-001',
    sku: 'SKU-AMR-013',
    name: "Amrutveni Men's DHT Defense & Crown Regrowth Kit",
    variantSize: '100ml + 100ml',
    price: 1030,
    audiences: ['men'],
    concerns: ['hair_fall'],
    packTypes: ['starter_kit'],
    bioactives: ['Hair Elixir for Men (100ml)', 'Hair Cleansing Nectar (100ml)'],
    protocol: 'AM: Scalp wash with Cleansing Nectar. PM: Apply 5–8 drops Men’s Elixir to crown & temples.',
  },
  {
    id: 'AMR-KIT-KID-DQITNCTR',
    sku: 'SKU-AMR-014',
    name: 'Amrutveni Anti-Dandruff Scalp Clarifying Duo',
    variantSize: '50ml + 50ml',
    price: 320,
    audiences: ['women', 'men', 'teen'],
    concerns: ['dandruff'],
    packTypes: ['starter_kit', 'trial'],
    bioactives: ['DandroQit (50ml)', 'Hair Cleansing Nectar (50ml)'],
    protocol: 'Apply DandroQit 1 hour prior to shower, then cleanse with Hair Cleansing Nectar 3x a week.',
  },
  {
    id: 'AMR-KIT-KID-LQITNCTR',
    sku: 'SKU-AMR-015',
    name: 'Amrutveni Junior Complete Scalp Defense Kit',
    variantSize: '50ml + 100ml',
    price: 425,
    audiences: ['junior'],
    concerns: ['lice'],
    packTypes: ['starter_kit', 'full_size'],
    bioactives: ['LiceQit (50ml)', 'Hair Cleansing Nectar Junior Tear-Free (100ml)'],
    protocol: 'Use LiceQit for active or weekly preventive care; follow with Tear-Free Junior Cleansing Nectar.',
  },
  {
    id: 'AMR-KIT-COUP',
    sku: 'SKU-AMR-018',
    name: 'Amrutveni Couple Pack',
    variantSize: '100ml + 100ml + 100ml',
    price: 1810,
    audiences: ['couple'],
    concerns: ['hair_fall', 'daily_cleanse'],
    packTypes: ['starter_kit', 'full_size'],
    bioactives: ["Men's Elixir (100ml)", "Women's Elixir (100ml)", 'Cleansing Nectar (100ml)'],
    protocol: 'Both wash 2–3x weekly with Cleansing Nectar. Nightly: Him applies Men’s Elixir, Her applies Women’s Elixir.',
  },
];

/**
 * Return the ordered list of questions applicable to the given answers.
 */
export function getActiveQuestions(answers = {}) {
  return QUESTIONS.filter((q) => {
    if (typeof q.condition === 'function') {
      return q.condition(answers);
    }
    return true;
  });
}

/**
 * Get the next conditional question after currentQuestionId, or null if complete.
 */
export function getNextQuestion(currentQuestionId, answers = {}) {
  const active = getActiveQuestions(answers);
  const idx = active.findIndex((q) => q.id === currentQuestionId);
  if (idx === -1 || idx + 1 >= active.length) {
    return null;
  }
  return active[idx + 1];
}

/**
 * Get the previous conditional question before currentQuestionId, or null if at start.
 */
export function getPreviousQuestion(currentQuestionId, answers = {}) {
  const active = getActiveQuestions(answers);
  const idx = active.findIndex((q) => q.id === currentQuestionId);
  if (idx <= 0) {
    return null;
  }
  return active[idx - 1];
}

function fitsBudget(price, budget) {
  if (budget === 'under_400') return price <= 400;
  if (budget === '400_to_1100') return price > 350 && price <= 1100;
  if (budget === '1100_plus') return price >= 780;
  return true;
}

/**
 * Score and map user answers to Amrutveni Hair Care SKUs.
 */
export function mapAnswersToProducts(answers = {}) {
  const audience = answers.audience || 'women';
  const concern = audience === 'junior' ? answers.junior_need || 'daily_wash' : answers.concern || 'hair_fall';
  const packPref = answers.pack_preference || 'starter_kit';
  const budget = answers.budget || '400_to_1100';

  const scored = PRODUCTS.map((product) => {
    let score = 30;
    const reasons = [];

    if (product.audiences.includes(audience)) {
      score += 30;
      reasons.push(`Tailored for ${formatAnswerLabel('audience', audience)}`);
    } else {
      score -= 25;
    }

    if (product.concerns.includes(concern)) {
      score += 24;
      if (product.concerns[0] === concern) {
        score += 5;
      }
      const concernKey = audience === 'junior' ? 'junior_need' : 'concern';
      reasons.push(`Targets ${formatAnswerLabel(concernKey, concern)}`);
    }

    if (product.packTypes.includes(packPref)) {
      score += 12;
      if (packPref === 'starter_kit' && product.id.startsWith('AMR-KIT-')) {
        score += 6;
      }
      reasons.push(`Matches ${formatAnswerLabel('pack_preference', packPref)}`);
    }

    if (fitsBudget(product.price, budget)) {
      score += 8;
    } else {
      score -= 10;
    }

    return {
      ...product,
      rawScore: score,
      score: Math.min(99, Math.max(40, score)),
      reasons,
    };
  });

  scored.sort((a, b) => b.rawScore - a.rawScore || a.price - b.price);

  const heroProduct = scored[0];
  const selected = [heroProduct];

  // Add co-occurring scalp companion when hair_fall + dandruff or hard-water buildup
  const scalpCondition = answers.scalp_condition;
  if (concern === 'hair_fall' && scalpCondition === 'flaky_dandruff') {
    const dandroqit = PRODUCTS.find((p) => p.id === 'AMR-TRT-DQIT-050');
    if (dandroqit && !selected.some((p) => p.id === dandroqit.id)) {
      selected.push({
        ...dandroqit,
        rawScore: 88,
        score: 88,
        reasons: ['Paired for flaky/dandruff-prone scalp'],
      });
    }
  } else if (concern === 'hair_fall' && scalpCondition === 'hard_water') {
    const cleanser = PRODUCTS.find((p) => p.id === 'AMR-CLN-A-100');
    if (cleanser && !selected.some((p) => p.id === cleanser.id || p.id.includes('KIT'))) {
      selected.push({
        ...cleanser,
        rawScore: 86,
        score: 86,
        reasons: ['Bio-chelators for hard-water buildup'],
      });
    }
  }

  // Add a complementary cleanser/treatment if hero is a single item and not already a combo kit
  const isKit = heroProduct.id.startsWith('AMR-KIT-');
  if (!isKit && packPref !== 'trial' && selected.length === 1) {
    const companion = scored.find(
      (p) =>
        p.id !== heroProduct.id &&
        !p.id.startsWith('AMR-KIT-') &&
        p.audiences.includes(audience) &&
        (p.id.includes('CLN') || p.id.includes('TRT'))
    );
    if (companion) {
      selected.push(companion);
    }
  }

  const totalPrice = selected.reduce((sum, p) => sum + p.price, 0);
  const matchScore = selected.length
    ? Math.round(selected.reduce((sum, p) => sum + p.score, 0) / selected.length)
    : 0;

  return {
    track: audience,
    matchScore,
    routineSize: selected.length,
    totalPrice,
    bundlePrice: totalPrice,
    savings: 0,
    heroProduct,
    products: selected,
    profileSummary: buildProfileSummary(answers),
  };
}

function formatAnswerLabel(questionId, value) {
  const question = QUESTIONS.find((q) => q.id === questionId);
  const opt = question?.options.find((o) => o.value === value);
  return opt ? opt.label : value;
}

function buildProfileSummary(answers) {
  const active = getActiveQuestions(answers);
  return active
    .filter((q) => answers[q.id])
    .map((q) => ({
      questionId: q.id,
      stepLabel: q.stepLabel,
      value: answers[q.id],
      label: formatAnswerLabel(q.id, answers[q.id]),
    }));
}
