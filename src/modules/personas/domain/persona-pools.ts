/** The values the persona randomiser draws from. */

export const NATIONALITY_POOL = [
  "American",
  "British",
  "Brazilian",
  "Canadian",
  "Chinese",
  "Danish",
  "French",
  "German",
  "Indian",
  "Indonesian",
  "Italian",
  "Kenyan",
  "Korean",
  "Mexican",
  "Nigerian",
  "Singaporean",
  "Spanish",
  "Swedish",
];

export const INDUSTRY_POOL = [
  "Big Tech",
  "Consulting",
  "Consumer goods",
  "E-commerce",
  "Education",
  "Energy",
  "Finance",
  "Healthcare",
  "Hospitality",
  "Logistics",
  "Manufacturing",
  "Marketing",
  "Media",
  "Nonprofit",
  "Pharma",
  "Real estate",
  "Renewable Energy",
  "Telecom",
];

export const SENIORITY_POOL = [
  "Associate Product Manager",
  "Senior Product Manager",
  "Director of Product",
  "VP of Product",
  "Senior Engineer",
  "Engineering Manager",
  "VP of Engineering",
  "Director of Operations",
  "Plant Director",
  "Managing Partner",
  "Chief Marketing Officer",
  "Chief Technology Officer",
  "Head of People",
];

export const TRAITS_POOL = [
  "analytical",
  "ambitious",
  "candid",
  "curious",
  "data-driven",
  "decisive",
  "detail-oriented",
  "empathetic",
  "growth-focused",
  "impatient with vagueness",
  "mentor-oriented",
  "methodical",
  "patient",
  "people-focused",
  "perfectionistic",
  "pragmatic",
  "relationship-focused",
  "skeptical",
  "strategic",
  "systems-thinking",
];

export const BOUNDARIES_POOL = [
  "avoiding accountability",
  "dismissing junior voices",
  "hand-wavy explanations",
  "ignored stakeholders",
  "ignoring market research",
  "ignoring scalability",
  "lack of data",
  "overpromising on timelines",
  "poor listening",
  "process shortcuts",
  "quality compromises",
  "shifting goals mid-conversation",
  "unclear procedures",
];

export const INTERESTS_POOL = [
  "brand strategy",
  "consumer insights",
  "cross-functional alignment",
  "customer empathy",
  "innovation",
  "lean systems",
  "metrics definition",
  "operational efficiency",
  "process improvement",
  "product strategy",
  "quality control",
  "stakeholder management",
  "strategic thinking",
  "system architecture",
  "team development",
  "technical leadership",
  "user research",
];

export const FIRST_NAME_POOL = [
  "Alex",
  "Amara",
  "Aiko",
  "Bashir",
  "Camila",
  "Daniel",
  "Elena",
  "Felix",
  "Hana",
  "Ibrahim",
  "Ines",
  "Jin",
  "Kira",
  "Liam",
  "Maya",
  "Nadia",
  "Omar",
  "Priya",
  "Quentin",
  "Ravi",
  "Sofia",
  "Theo",
  "Uma",
  "Viktor",
  "Wei",
  "Yusuf",
  "Zoe",
];

export const LAST_NAME_POOL = [
  "Adler",
  "Bauer",
  "Castillo",
  "Chen",
  "Davis",
  "Ferraro",
  "Garcia",
  "Hassan",
  "Ito",
  "Johansson",
  "Khan",
  "Lopez",
  "Martins",
  "Müller",
  "Nakamura",
  "Okafor",
  "Patel",
  "Rossi",
  "Singh",
  "Tan",
  "Uchida",
  "Vidal",
  "Williams",
];

export function pickOne<T>(pool: readonly T[]): T {
  return pool[Math.floor(Math.random() * pool.length)];
}

export function pickMany<T>(pool: readonly T[], count: number): T[] {
  const copy = [...pool];
  const result: T[] = [];
  const targetCount = Math.min(count, copy.length);
  for (let i = 0; i < targetCount; i += 1) {
    const index = Math.floor(Math.random() * copy.length);
    const [item] = copy.splice(index, 1);
    result.push(item);
  }
  return result;
}
