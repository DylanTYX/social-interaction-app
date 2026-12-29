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
  "Climate Technology",
  "Cloud Infrastructure",
  "Consulting",
  "Cybersecurity",
  "E-commerce",
  "Education Technology",
  "Fintech",
  "Games",
  "Health Technology",
  "Logistics",
  "Media",
  "Telecom",
  "Travel",
];

export const SENIORITY_POOL = [
  "Senior Software Engineer",
  "Staff Engineer",
  "Principal Engineer",
  "Engineering Manager",
  "Director of Engineering",
  "VP of Engineering",
  "Chief Technology Officer",
  "Data Engineering Lead",
  "Machine Learning Lead",
  "Security Lead",
  "Site Reliability Lead",
  "Product Manager",
  "Technical Recruiter",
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
  "ignoring the user",
  "ignoring scalability",
  "lack of data",
  "overpromising on timelines",
  "poor listening",
  "process shortcuts",
  "quality compromises",
  "shifting goals mid-conversation",
  "untested changes",
];

export const INTERESTS_POOL = [
  "code review",
  "customer empathy",
  "delivery planning",
  "innovation",
  "measuring results",
  "mentoring",
  "performance",
  "process improvement",
  "product strategy",
  "reliability",
  "stakeholder management",
  "system architecture",
  "technical decisions",
  "technical leadership",
  "testing",
  "user experience",
  "working across teams",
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
