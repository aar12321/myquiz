export const SUBJECTS = {
  math: 'Mathematics',
  science: 'Science',
  english: 'English',
  history: 'History',
  test: 'SAT/ACT Prep'
} as const;

export const SUBJECT_ICONS = {
  math: '📊',
  science: '🔬',
  english: '📝',
  history: '🏛️',
  test: '🎯'
} as const;

export const MATH_TOPICS = [
  { value: 'algebra', label: 'Algebra' },
  { value: 'geometry', label: 'Geometry' },
  { value: 'trigonometry', label: 'Trigonometry' },
  { value: 'calculus', label: 'Calculus' },
  { value: 'statistics', label: 'Statistics & Probability' },
] as const;

export const SCIENCE_TOPICS = [
  { value: 'biology', label: 'Biology' },
  { value: 'chemistry', label: 'Chemistry' },
  { value: 'physics', label: 'Physics' },
  { value: 'earth-science', label: 'Earth Science' },
  { value: 'environmental', label: 'Environmental Science' },
] as const;

export const ENGLISH_TOPICS = [
  { value: 'grammar', label: 'Grammar & Usage' },
  { value: 'literature', label: 'Literature Analysis' },
  { value: 'writing', label: 'Writing & Composition' },
  { value: 'vocabulary', label: 'Vocabulary' },
  { value: 'reading', label: 'Reading Comprehension' },
] as const;

export const HISTORY_TOPICS = [
  { value: 'us-history', label: 'U.S. History' },
  { value: 'world-history', label: 'World History' },
  { value: 'government', label: 'Government & Civics' },
  { value: 'economics', label: 'Economics' },
  { value: 'geography', label: 'Geography' },
] as const;

export const TEST_TOPICS = [
  { value: 'sat-math', label: 'SAT Math' },
  { value: 'sat-reading', label: 'SAT Reading & Writing' },
  { value: 'act-math', label: 'ACT Math' },
  { value: 'act-english', label: 'ACT English' },
  { value: 'act-science', label: 'ACT Science' },
] as const;

export const ALL_TOPICS = {
  math: MATH_TOPICS,
  science: SCIENCE_TOPICS,
  english: ENGLISH_TOPICS,
  history: HISTORY_TOPICS,
  test: TEST_TOPICS,
} as const;
