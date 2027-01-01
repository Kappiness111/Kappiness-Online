// Shared vocabulary. The ids travel over the API, so agree changes with the team.
export const CONCERNS = [
  { id: "anxiety", label: "Anxiety and stress" },
  { id: "low-mood", label: "Low mood and depression" },
  { id: "relationships", label: "Relationships" },
  { id: "grief", label: "Grief and loss" },
  { id: "anger", label: "Anger" },
  { id: "life-changes", label: "Life changes" },
  { id: "work-study", label: "Work and study" },
  { id: "parenting", label: "Parenting and family" },
];

export const TYPES = [
  { id: "consultant", label: "Consultant" },
  { id: "clinical", label: "Clinical" },
  { id: "counselling", label: "Counselling" },
  { id: "couples", label: "Couples and family" },
];

export const LANGUAGES = [
  { id: "malayalam", label: "Malayalam", native: "മലയാളം" },
  { id: "english", label: "English", native: "English" },
  { id: "tamil", label: "Tamil", native: "தமிழ்" },
  { id: "hindi", label: "Hindi", native: "हिन्दी" },
];

export const FEE_LIMITS = [1000, 1200, 1500];

const find = (list, id) => list.find((item) => item.id === id)?.label ?? id;
export const concernLabel = (id) => find(CONCERNS, id);
export const languageLabel = (id) => find(LANGUAGES, id);
