// ============================================================
// Games Section — Constants & Configuration
// ============================================================

// ----------------------------------------------------------
// Trivia — Category Types
// ----------------------------------------------------------
export type TriviaCategory =
  | 'tech'
  | 'social'
  | 'pakistan'
  | 'science'
  | 'sports'
  | 'entertainment'
  | 'math'
  | 'socialhub';

export const CATEGORY_META: Record<TriviaCategory, { label: string; emoji: string; color: string }> = {
  tech: { label: 'Tech & Code', emoji: '💻', color: '#3B82F6' },
  social: { label: 'Social Media', emoji: '📱', color: '#EC4899' },
  pakistan: { label: 'Pakistan GK', emoji: '🇵🇰', color: '#10B981' },
  science: { label: 'Science & World', emoji: '🌍', color: '#06B6D4' },
  sports: { label: 'Sports & Games', emoji: '⚽', color: '#F59E0B' },
  entertainment: { label: 'Movies & Music', emoji: '🎬', color: '#8B5CF6' },
  math: { label: 'Math & Logic', emoji: '🧮', color: '#EF4444' },
  socialhub: { label: 'SocialHub App', emoji: '🏆', color: '#7C3AED' },
};

// ----------------------------------------------------------
// Trivia — Question Interface
// ----------------------------------------------------------
export interface TriviaQuestion {
  question: string;
  options: string[];
  answer: number;
  category: TriviaCategory;
  difficulty: 'easy' | 'medium' | 'hard' | 'expert';
}

// ----------------------------------------------------------
// Trivia — Level Config
// ----------------------------------------------------------
export interface TriviaLevelConfig {
  level: number;
  questionsCount: number;
  timePerQuestion: number;    // seconds
  difficulty: TriviaQuestion['difficulty'];
  categories: TriviaCategory[];
  coinMultiplier: number;
  xpMultiplier: number;
  comboThreshold: number;     // correct answers in a row to trigger combo
  label: string;
  color: string;
  emoji: string;
}

export function getTriviaLevelConfig(level: number): TriviaLevelConfig {
  if (level <= 5) return {
    level, questionsCount: 5, timePerQuestion: 20, difficulty: 'easy',
    categories: ['tech', 'social', 'socialhub'],
    coinMultiplier: 1, xpMultiplier: 1, comboThreshold: 3,
    label: 'Rookie', color: '#10B981', emoji: '🌱',
  };
  if (level <= 10) return {
    level, questionsCount: 7, timePerQuestion: 15, difficulty: 'medium',
    categories: ['tech', 'social', 'pakistan', 'science', 'socialhub'],
    coinMultiplier: 1.5, xpMultiplier: 1.5, comboThreshold: 3,
    label: 'Scholar', color: '#3B82F6', emoji: '📚',
  };
  if (level <= 20) return {
    level, questionsCount: 8, timePerQuestion: 12, difficulty: 'hard',
    categories: ['tech', 'pakistan', 'science', 'sports', 'entertainment', 'math'],
    coinMultiplier: 2, xpMultiplier: 2, comboThreshold: 2,
    label: 'Expert', color: '#8B5CF6', emoji: '🧠',
  };
  return {
    level, questionsCount: 10, timePerQuestion: 8, difficulty: 'expert',
    categories: ['tech', 'social', 'pakistan', 'science', 'sports', 'entertainment', 'math', 'socialhub'],
    coinMultiplier: 3, xpMultiplier: 3, comboThreshold: 2,
    label: 'Grandmaster', color: '#F59E0B', emoji: '👑',
  };
}

// ----------------------------------------------------------
// Trivia — Lifeline Types
// ----------------------------------------------------------
export type LifelineType = 'fifty_fifty' | 'skip' | 'audience_poll';

export const LIFELINE_META: Record<LifelineType, { label: string; emoji: string; color: string }> = {
  fifty_fifty: { label: '50 / 50', emoji: '✂️', color: '#3B82F6' },
  skip: { label: 'Skip', emoji: '⏩', color: '#10B981' },
  audience_poll: { label: 'Ask Crowd', emoji: '👥', color: '#F59E0B' },
};

// ----------------------------------------------------------
// Trivia — 100+ Questions Pool
// ----------------------------------------------------------
export const TRIVIA_QUESTIONS: TriviaQuestion[] = [

  // ── TECH & CODE ─────────────────────────────────────────────────────
  { question: 'Which framework powers React Native cross-platform apps?', options: ['React JS', 'Flutter', 'Vue JS', 'Angular'], answer: 0, category: 'tech', difficulty: 'easy' },
  { question: 'What language is React Native primarily written in?', options: ['Python', 'JavaScript', 'Swift', 'Kotlin'], answer: 1, category: 'tech', difficulty: 'easy' },
  { question: 'Which company created React Native?', options: ['Google', 'Apple', 'Meta (Facebook)', 'Microsoft'], answer: 2, category: 'tech', difficulty: 'easy' },
  { question: 'What does API stand for?', options: ['Application Programming Interface', 'Advanced Protocol Integration', 'Automated Process Input', 'Application Process Interpreter'], answer: 0, category: 'tech', difficulty: 'easy' },
  { question: 'Which database query language starts with SELECT?', options: ['NoSQL', 'MongoDB', 'SQL', 'GraphQL'], answer: 2, category: 'tech', difficulty: 'easy' },
  { question: 'What does HTML stand for?', options: ['Hyper Text Markup Language', 'High Tech Modern Language', 'Home Tool Markup Language', 'Hyper Transfer Markup Language'], answer: 0, category: 'tech', difficulty: 'easy' },
  { question: 'Which company developed the TypeScript language?', options: ['Google', 'Microsoft', 'Apple', 'Amazon'], answer: 1, category: 'tech', difficulty: 'easy' },
  { question: 'What protocol does HTTPS use for security?', options: ['SSH', 'SSL/TLS', 'FTP', 'SMTP'], answer: 1, category: 'tech', difficulty: 'medium' },
  { question: 'What is the main purpose of a CDN?', options: ['Database management', 'Deliver content faster globally', 'Email routing', 'Code compilation'], answer: 1, category: 'tech', difficulty: 'medium' },
  { question: 'Which of these is a NoSQL database?', options: ['PostgreSQL', 'MySQL', 'MongoDB', 'SQLite'], answer: 2, category: 'tech', difficulty: 'medium' },
  { question: 'What does the "Git" in GitHub refer to?', options: ['A version control system', 'A programming language', 'A cloud server', 'A design tool'], answer: 0, category: 'tech', difficulty: 'easy' },
  { question: 'Which data structure follows LIFO order?', options: ['Queue', 'Stack', 'Array', 'Tree'], answer: 1, category: 'tech', difficulty: 'medium' },
  { question: 'What does CSS stand for?', options: ['Colorful Style Sheets', 'Cascading Style Sheets', 'Computer Style Syntax', 'Central Styling System'], answer: 1, category: 'tech', difficulty: 'easy' },
  { question: 'Which JavaScript method removes the last element of an array?', options: ['shift()', 'splice()', 'pop()', 'slice()'], answer: 2, category: 'tech', difficulty: 'medium' },
  { question: 'What is the time complexity of binary search?', options: ['O(n)', 'O(n²)', 'O(log n)', 'O(1)'], answer: 2, category: 'tech', difficulty: 'hard' },
  { question: 'Which HTTP method is used to update a resource?', options: ['GET', 'POST', 'PUT', 'DELETE'], answer: 2, category: 'tech', difficulty: 'medium' },
  { question: 'What does REST stand for?', options: ['Remote Execution Standard Technology', 'Representational State Transfer', 'Resource Entity Service Type', 'Remote Endpoint State Transfer'], answer: 1, category: 'tech', difficulty: 'hard' },
  { question: 'In React, what hook manages side effects?', options: ['useState', 'useEffect', 'useRef', 'useContext'], answer: 1, category: 'tech', difficulty: 'medium' },
  { question: 'Which sorting algorithm has O(n log n) average complexity?', options: ['Bubble Sort', 'Insertion Sort', 'Merge Sort', 'Selection Sort'], answer: 2, category: 'tech', difficulty: 'hard' },
  { question: 'What is a closure in JavaScript?', options: ['A loop construct', 'Function with access to outer scope variables', 'A type of promise', 'An error handler'], answer: 1, category: 'tech', difficulty: 'hard' },
  { question: 'Which design pattern separates data, UI and logic?', options: ['Singleton', 'Factory', 'MVC', 'Observer'], answer: 2, category: 'tech', difficulty: 'hard' },
  { question: 'What does JWT stand for?', options: ['JavaScript Web Token', 'JSON Web Token', 'Java Web Transfer', 'JSON Web Transfer'], answer: 1, category: 'tech', difficulty: 'hard' },
  { question: 'Which command initialises a new Git repository?', options: ['git start', 'git init', 'git create', 'git new'], answer: 1, category: 'tech', difficulty: 'easy' },
  { question: 'What is the output of typeof null in JavaScript?', options: ['"null"', '"undefined"', '"object"', '"boolean"'], answer: 2, category: 'tech', difficulty: 'expert' },
  { question: 'Which package manager does Expo use by default?', options: ['Yarn', 'npm', 'pnpm', 'bun'], answer: 1, category: 'tech', difficulty: 'medium' },

  // ── SOCIAL MEDIA ────────────────────────────────────────────────────
  { question: 'Which platform introduced the concept of "Stories"?', options: ['Instagram', 'Snapchat', 'Facebook', 'TikTok'], answer: 1, category: 'social', difficulty: 'easy' },
  { question: 'What year was Twitter (now X) founded?', options: ['2004', '2006', '2008', '2010'], answer: 1, category: 'social', difficulty: 'medium' },
  { question: 'Which social platform is known for short-form video content?', options: ['LinkedIn', 'Pinterest', 'TikTok', 'Reddit'], answer: 2, category: 'social', difficulty: 'easy' },
  { question: 'What was Instagram originally called during development?', options: ['Burbn', 'Picr', 'Filterly', 'SnapPic'], answer: 0, category: 'social', difficulty: 'hard' },
  { question: 'Which platform uses hashtags to categorize content?', options: ['All of them', 'Only Twitter', 'Only Instagram', 'Only TikTok'], answer: 0, category: 'social', difficulty: 'easy' },
  { question: 'Who owns Instagram?', options: ['Google', 'Apple', 'Meta', 'ByteDance'], answer: 2, category: 'social', difficulty: 'easy' },
  { question: 'Which company owns TikTok?', options: ['Alibaba', 'ByteDance', 'Tencent', 'Baidu'], answer: 1, category: 'social', difficulty: 'medium' },
  { question: 'What does "DM" stand for on social media?', options: ['Direct Message', 'Digital Media', 'Daily Moment', 'Data Mode'], answer: 0, category: 'social', difficulty: 'easy' },
  { question: 'LinkedIn is primarily used for?', options: ['Gaming', 'Professional networking', 'Short videos', 'Music sharing'], answer: 1, category: 'social', difficulty: 'easy' },
  { question: 'What is the character limit for a tweet on X?', options: ['140', '280', '320', '500'], answer: 1, category: 'social', difficulty: 'medium' },
  { question: 'Which year did Facebook launch publicly?', options: ['2003', '2004', '2005', '2006'], answer: 1, category: 'social', difficulty: 'medium' },
  { question: 'What is a "thread" on X (Twitter)?', options: ['A video series', 'A series of connected tweets', 'A live stream', 'A group chat'], answer: 1, category: 'social', difficulty: 'easy' },

  // ── PAKISTAN GENERAL KNOWLEDGE ──────────────────────────────────────
  { question: 'What is the capital of Pakistan?', options: ['Lahore', 'Karachi', 'Islamabad', 'Peshawar'], answer: 2, category: 'pakistan', difficulty: 'easy' },
  { question: 'Which river is the longest in Pakistan?', options: ['Jhelum', 'Chenab', 'Indus', 'Ravi'], answer: 2, category: 'pakistan', difficulty: 'easy' },
  { question: 'Who is the founder of Pakistan?', options: ['Allama Iqbal', 'Liaquat Ali Khan', 'Quaid-e-Azam Muhammad Ali Jinnah', 'Ayub Khan'], answer: 2, category: 'pakistan', difficulty: 'easy' },
  { question: 'On which date did Pakistan gain independence?', options: ['14 August 1947', '23 March 1940', '14 August 1946', '15 August 1947'], answer: 0, category: 'pakistan', difficulty: 'easy' },
  { question: 'Which is the largest city of Pakistan by population?', options: ['Islamabad', 'Lahore', 'Karachi', 'Faisalabad'], answer: 2, category: 'pakistan', difficulty: 'easy' },
  { question: 'Which mountain is the highest in Pakistan?', options: ['Nanga Parbat', 'K2', 'Tirich Mir', 'Broad Peak'], answer: 1, category: 'pakistan', difficulty: 'medium' },
  { question: 'What is the national language of Pakistan?', options: ['Punjabi', 'Pashto', 'Urdu', 'Sindhi'], answer: 2, category: 'pakistan', difficulty: 'easy' },
  { question: 'Which team did Pakistan defeat to win the 1992 Cricket World Cup?', options: ['India', 'Australia', 'England', 'West Indies'], answer: 2, category: 'pakistan', difficulty: 'medium' },
  { question: 'What is the currency of Pakistan?', options: ['Rupee', 'Taka', 'Afghani', 'Dinar'], answer: 0, category: 'pakistan', difficulty: 'easy' },
  { question: 'Which city is known as the "City of Lights" in Pakistan?', options: ['Lahore', 'Islamabad', 'Karachi', 'Multan'], answer: 2, category: 'pakistan', difficulty: 'easy' },
  { question: 'Who wrote Pakistan\'s national anthem?', options: ['Allama Iqbal', 'Hafeez Jalandhari', 'Faiz Ahmed Faiz', 'Jinnah'], answer: 1, category: 'pakistan', difficulty: 'hard' },
  { question: 'In which year was the Pakistan Super League (PSL) first held?', options: ['2014', '2015', '2016', '2017'], answer: 2, category: 'pakistan', difficulty: 'medium' },
  { question: 'Which Pakistani became the youngest Nobel Peace Prize laureate?', options: ['Imran Khan', 'Abdul Sattar Edhi', 'Malala Yousafzai', 'Arfa Karim'], answer: 2, category: 'pakistan', difficulty: 'easy' },
  { question: 'Lahore Fort was built by which Mughal Emperor?', options: ['Humayun', 'Akbar', 'Aurangzeb', 'Shah Jahan'], answer: 1, category: 'pakistan', difficulty: 'hard' },
  { question: 'Which province of Pakistan has the largest area?', options: ['Punjab', 'Sindh', 'KPK', 'Balochistan'], answer: 3, category: 'pakistan', difficulty: 'medium' },

  // ── SCIENCE & WORLD ─────────────────────────────────────────────────
  { question: 'How many bits are in a byte?', options: ['4', '8', '16', '32'], answer: 1, category: 'science', difficulty: 'easy' },
  { question: 'What is the chemical symbol for water?', options: ['WA', 'H2O', 'HO2', 'O2H'], answer: 1, category: 'science', difficulty: 'easy' },
  { question: 'Which planet is known as the Red Planet?', options: ['Venus', 'Jupiter', 'Mars', 'Saturn'], answer: 2, category: 'science', difficulty: 'easy' },
  { question: 'What is the speed of light?', options: ['300,000 km/s', '150,000 km/s', '450,000 km/s', '100,000 km/s'], answer: 0, category: 'science', difficulty: 'medium' },
  { question: 'How many bones are in the adult human body?', options: ['196', '206', '216', '226'], answer: 1, category: 'science', difficulty: 'medium' },
  { question: 'What is the powerhouse of the cell?', options: ['Nucleus', 'Ribosome', 'Mitochondria', 'Golgi body'], answer: 2, category: 'science', difficulty: 'easy' },
  { question: 'Which gas do plants absorb from the atmosphere?', options: ['Oxygen', 'Nitrogen', 'Carbon Dioxide', 'Hydrogen'], answer: 2, category: 'science', difficulty: 'easy' },
  { question: 'What is the largest planet in our solar system?', options: ['Saturn', 'Neptune', 'Jupiter', 'Uranus'], answer: 2, category: 'science', difficulty: 'easy' },
  { question: 'Who developed the theory of relativity?', options: ['Newton', 'Einstein', 'Hawking', 'Bohr'], answer: 1, category: 'science', difficulty: 'easy' },
  { question: 'What is the most abundant gas in Earth\'s atmosphere?', options: ['Oxygen', 'Carbon Dioxide', 'Nitrogen', 'Hydrogen'], answer: 2, category: 'science', difficulty: 'medium' },
  { question: 'How many continents are on Earth?', options: ['5', '6', '7', '8'], answer: 2, category: 'science', difficulty: 'easy' },
  { question: 'Which element has the atomic number 1?', options: ['Helium', 'Oxygen', 'Hydrogen', 'Carbon'], answer: 2, category: 'science', difficulty: 'easy' },
  { question: 'What is the boiling point of water at sea level?', options: ['90°C', '95°C', '100°C', '105°C'], answer: 2, category: 'science', difficulty: 'easy' },

  // ── SPORTS & GAMES ──────────────────────────────────────────────────
  { question: 'How many players are in a cricket team?', options: ['9', '10', '11', '12'], answer: 2, category: 'sports', difficulty: 'easy' },
  { question: 'Which country won the 2022 FIFA World Cup?', options: ['Brazil', 'France', 'Argentina', 'Germany'], answer: 2, category: 'sports', difficulty: 'easy' },
  { question: 'In basketball, how many points is a free throw worth?', options: ['1', '2', '3', '4'], answer: 0, category: 'sports', difficulty: 'easy' },
  { question: 'Which sport uses the term "love" for zero?', options: ['Cricket', 'Badminton', 'Tennis', 'Table Tennis'], answer: 2, category: 'sports', difficulty: 'easy' },
  { question: 'How many holes are in a standard round of golf?', options: ['9', '12', '18', '24'], answer: 2, category: 'sports', difficulty: 'easy' },
  { question: 'Which country invented the game of chess?', options: ['China', 'Persia', 'India', 'Egypt'], answer: 2, category: 'sports', difficulty: 'medium' },
  { question: 'In which sport would you perform a "slam dunk"?', options: ['Volleyball', 'Basketball', 'Tennis', 'Handball'], answer: 1, category: 'sports', difficulty: 'easy' },
  { question: 'How many Grand Slam tennis tournaments are held each year?', options: ['2', '3', '4', '5'], answer: 2, category: 'sports', difficulty: 'medium' },
  { question: 'Which cricketer holds the record for most ODI centuries?', options: ['Ricky Ponting', 'Sachin Tendulkar', 'Virat Kohli', 'Brian Lara'], answer: 1, category: 'sports', difficulty: 'medium' },
  { question: 'What does "hat trick" mean in football?', options: ['Scoring 2 goals', 'Scoring 3 goals', 'Scoring 4 goals', 'Missing a penalty'], answer: 1, category: 'sports', difficulty: 'easy' },

  // ── MOVIES & ENTERTAINMENT ──────────────────────────────────────────
  { question: 'Which movie franchise features "The Force"?', options: ['Star Trek', 'Star Wars', 'Avengers', 'Matrix'], answer: 1, category: 'entertainment', difficulty: 'easy' },
  { question: 'Who played Iron Man in the MCU?', options: ['Chris Evans', 'Chris Hemsworth', 'Robert Downey Jr.', 'Mark Ruffalo'], answer: 2, category: 'entertainment', difficulty: 'easy' },
  { question: 'Which streaming platform created "Stranger Things"?', options: ['HBO', 'Disney+', 'Netflix', 'Amazon Prime'], answer: 2, category: 'entertainment', difficulty: 'easy' },
  { question: 'What year was the first iPhone released?', options: ['2005', '2006', '2007', '2008'], answer: 2, category: 'entertainment', difficulty: 'medium' },
  { question: 'Who sang "Shape of You" in 2017?', options: ['Justin Bieber', 'Ed Sheeran', 'Bruno Mars', 'Drake'], answer: 1, category: 'entertainment', difficulty: 'easy' },
  { question: 'Which Pixar movie features a robot named WALL-E?', options: ['Toy Story', 'Up', 'WALL-E', 'Cars'], answer: 2, category: 'entertainment', difficulty: 'easy' },
  { question: 'What is the highest-grossing movie of all time?', options: ['Titanic', 'Avengers: Endgame', 'Avatar', 'The Lion King'], answer: 2, category: 'entertainment', difficulty: 'hard' },
  { question: 'Who directed the movie "Inception"?', options: ['Steven Spielberg', 'James Cameron', 'Christopher Nolan', 'Ridley Scott'], answer: 2, category: 'entertainment', difficulty: 'medium' },
  { question: 'Which band is known for "Bohemian Rhapsody"?', options: ['The Beatles', 'Queen', 'Led Zeppelin', 'Pink Floyd'], answer: 1, category: 'entertainment', difficulty: 'easy' },
  { question: 'In which fictional city does Batman live?', options: ['Metropolis', 'Star City', 'Gotham City', 'Central City'], answer: 2, category: 'entertainment', difficulty: 'easy' },

  // ── MATH & LOGIC ────────────────────────────────────────────────────
  { question: 'What is 15% of 200?', options: ['25', '30', '35', '40'], answer: 1, category: 'math', difficulty: 'easy' },
  { question: 'What is the square root of 144?', options: ['11', '12', '13', '14'], answer: 1, category: 'math', difficulty: 'easy' },
  { question: 'If a train travels 60 km/h for 2.5 hours, how far does it go?', options: ['120 km', '130 km', '150 km', '160 km'], answer: 2, category: 'math', difficulty: 'medium' },
  { question: 'What is the value of π (pi) to 2 decimal places?', options: ['3.12', '3.14', '3.16', '3.18'], answer: 1, category: 'math', difficulty: 'easy' },
  { question: 'What is the next prime number after 11?', options: ['12', '13', '14', '15'], answer: 1, category: 'math', difficulty: 'easy' },
  { question: 'What is 2 to the power of 10?', options: ['512', '1024', '2048', '256'], answer: 1, category: 'math', difficulty: 'medium' },
  { question: 'If 3x + 6 = 21, what is x?', options: ['3', '4', '5', '6'], answer: 2, category: 'math', difficulty: 'medium' },
  { question: 'How many sides does a hexagon have?', options: ['5', '6', '7', '8'], answer: 1, category: 'math', difficulty: 'easy' },
  { question: 'What is the Fibonacci sequence rule?', options: ['Each number is doubled', 'Each number is the sum of the two before it', 'Each number increases by 3', 'Each number is squared'], answer: 1, category: 'math', difficulty: 'medium' },
  { question: 'What is 1000 in binary?', options: ['6', '7', '8', '9'], answer: 2, category: 'math', difficulty: 'hard' },

  // ── SOCIALHUB APP ───────────────────────────────────────────────────
  { question: 'What do you earn in SocialHub by completing daily tasks?', options: ['Gems only', 'Coins & XP', 'Followers', 'Nothing'], answer: 1, category: 'socialhub', difficulty: 'easy' },
  { question: 'Which technology provides real-time chat in SocialHub?', options: ['Socket.io', 'GraphQL', 'REST API', 'FTP'], answer: 0, category: 'socialhub', difficulty: 'medium' },
  { question: 'Which cloud platform handles media uploads in SocialHub?', options: ['Cloudinary', 'Dropbox', 'Google Drive', 'OneDrive'], answer: 0, category: 'socialhub', difficulty: 'medium' },
  { question: 'How many coins do you get from SocialHub daily login?', options: ['50', '100', '150', '200'], answer: 2, category: 'socialhub', difficulty: 'easy' },
  { question: 'What is the maximum character limit for a SocialHub post?', options: ['280', '500', '2,000', 'Unlimited'], answer: 2, category: 'socialhub', difficulty: 'medium' },
];

/** Get questions filtered by category and difficulty */
export function getRandomQuestions(
  count: number = 5,
  categories?: TriviaCategory[],
  difficulty?: TriviaQuestion['difficulty']
): TriviaQuestion[] {
  let pool = [...TRIVIA_QUESTIONS];
  if (categories && categories.length > 0) {
    pool = pool.filter(q => categories.includes(q.category));
  }
  if (difficulty) {
    pool = pool.filter(q => q.difficulty === difficulty);
  }
  if (pool.length < count) pool = [...TRIVIA_QUESTIONS];
  return pool.sort(() => Math.random() - 0.5).slice(0, count);
}

/** Get questions for a specific trivia level */
export function getQuestionsForLevel(level: number): TriviaQuestion[] {
  const cfg = getTriviaLevelConfig(level);
  let pool = TRIVIA_QUESTIONS.filter(
    q => cfg.categories.includes(q.category) && q.difficulty === cfg.difficulty
  );
  if (pool.length < cfg.questionsCount) {
    pool = TRIVIA_QUESTIONS.filter(q => cfg.categories.includes(q.category));
  }
  if (pool.length < cfg.questionsCount) pool = [...TRIVIA_QUESTIONS];
  return pool.sort(() => Math.random() - 0.5).slice(0, cfg.questionsCount);
}

// ----------------------------------------------------------
// Memory Game Card Symbols
// ----------------------------------------------------------
export const CARD_SYMBOL_SETS = {
  space: ['🚀', '👾', '🌙', '⭐', '🛸', '🪐', '☄️', '🌌'],
  animals: ['🐶', '🐱', '🦊', '🐼', '🐸', '🦋', '🐢', '🦄'],
  food: ['🍕', '🍔', '🍟', '🍩', '🧁', '🍦', '🌮', '🍣'],
  tech: ['💻', '📱', '🎮', '🕹️', '🤖', '💡', '⚡', '🔋'],
  nature: ['🌸', '🌊', '🔥', '⛰️', '🌈', '🍀', '🌺', '❄️'],
  sports: ['⚽', '🏀', '🎾', '🏈', '🎯', '🏆', '🎱', '⛷️'],
};

export type CardTheme = keyof typeof CARD_SYMBOL_SETS;

export function getRandomCardTheme(): CardTheme {
  const themes = Object.keys(CARD_SYMBOL_SETS) as CardTheme[];
  return themes[Math.floor(Math.random() * themes.length)];
}

// ----------------------------------------------------------
// Memory Match Level System
// ----------------------------------------------------------
export interface LevelConfig {
  level: number;
  pairs: number;
  timeLimit: number;
  cols: number;
  bgGradient: [string, string];
  accentColor: string;
  cardBack: string;
  themeLabel: string;
  coinReward: number;
  xpReward: number;
}

export function getLevelConfig(level: number): LevelConfig {
  const pairs = Math.min(3 + Math.floor((level - 1) * 0.6), 12);
  const timeLimit = Math.max(25, 80 - (level - 1) * 4);
  const cols = 4;
  const gradients: Array<[string, string]> = [
    ['#1a1a2e', '#16213e'], ['#0f3460', '#16213e'], ['#1a0533', '#2D0066'],
    ['#0d2137', '#1a3a5c'], ['#1c0a00', '#3d1500'], ['#042F2E', '#134E4A'],
    ['#0f1923', '#1e3a5f'], ['#1f0035', '#3b0066'],
  ];
  const accents = ['#7C3AED', '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#06B6D4', '#8B5CF6'];
  const cardBacks = ['#4C1D95', '#1D4ED8', '#065F46', '#92400E', '#991B1B', '#9D174D', '#164E63', '#3B0764'];
  const idx = (level - 1) % gradients.length;
  return { level, pairs, timeLimit, cols, bgGradient: gradients[idx], accentColor: accents[idx], cardBack: cardBacks[idx], themeLabel: `Level ${level}`, coinReward: 20 + level * 10, xpReward: 50 + level * 25 };
}

export interface DifficultyConfig { label: string; pairs: number; columns: number; emoji: string; }
export const DIFFICULTY_LEVELS: Record<string, DifficultyConfig> = {
  easy: { label: 'Easy', pairs: 4, columns: 4, emoji: '😊' },
  medium: { label: 'Medium', pairs: 6, columns: 4, emoji: '🧐' },
  hard: { label: 'Hard', pairs: 8, columns: 4, emoji: '🤯' },
};

// ----------------------------------------------------------
// Reward Configuration Table
// ----------------------------------------------------------
export const GAME_REWARDS = {
  memoryMatch: {
    name: 'Memory Match', icon: '🧠', iconBg: '#0F172A',
    description: 'Unlimited AI-enhanced levels',
    maxCoins: 500, maxXp: 1200,
    rewardPerDifficulty: {
      easy: { coins: 50, xp: 150 },
      medium: { coins: 100, xp: 300 },
      hard: { coins: 150, xp: 400 },
    },
  },
  ticTacToe: {
    name: 'Tic Tac Toe Pro', icon: '⚔️', iconBg: '#0F0A1E',
    description: 'Neon PvP vs AI opponents',
    maxCoins: 350, maxXp: 800,
  },
  trivia: {
    name: 'Trivia Master', icon: '🧠', iconBg: '#0A1628',
    description: '100+ questions · 8 categories · Level up',
    maxCoins: 600, maxXp: 1500,
    coinsPerCorrect: 40, xpPerCorrect: 100,
  },
  tapSpeed: {
    name: 'Tap Speed Frenzy', icon: '⚡', iconBg: '#1A0A00',
    description: '4 modes · Combo streaks · Beat your record',
    maxCoins: 400, maxXp: 800,
    coinsPerTap: 4, xpPerTap: 10,
    duration: 10,
  },
  simonSays: {
    name: 'Simon Color Pattern', icon: '🧩', iconBg: '#050F1A',
    description: '6 colors · Lives system · Chaos mode',
    maxCoins: 350, maxXp: 800,
    coinsPerRound: 50, xpPerRound: 120,
  },
};

// ----------------------------------------------------------
// TapSpeed — Game Modes
// ----------------------------------------------------------
export type TapGameMode = 'classic' | 'survival' | 'precision' | 'challenge';

export const TAP_MODE_META: Record<TapGameMode, { label: string; emoji: string; description: string; color: string }> = {
  classic: { label: 'Classic', emoji: '⚡', description: '10s — Tap as fast as you can', color: '#3B82F6' },
  survival: { label: 'Survival', emoji: '❤️', description: 'Timer drains — keep tapping to survive', color: '#EF4444' },
  precision: { label: 'Precision', emoji: '🎯', description: 'Hit the moving target button', color: '#10B981' },
  challenge: { label: 'Challenge', emoji: '🔀', description: 'Left or Right? Tap the correct side', color: '#F59E0B' },
};

export type TapRank = 'Slow' | 'Average' | 'Fast' | 'Lightning' | 'GODSPEED';

export function getTapRank(taps: number): { rank: TapRank; color: string; emoji: string } {
  if (taps >= 80) return { rank: 'GODSPEED', color: '#F59E0B', emoji: '👑' };
  if (taps >= 60) return { rank: 'Lightning', color: '#8B5CF6', emoji: '⚡' };
  if (taps >= 40) return { rank: 'Fast', color: '#3B82F6', emoji: '🚀' };
  if (taps >= 20) return { rank: 'Average', color: '#10B981', emoji: '👍' };
  return { rank: 'Slow', color: '#64748B', emoji: '🐢' };
}

// ----------------------------------------------------------
// Simon Says — Colors (6 colors)
// ----------------------------------------------------------
export const SIMON_COLORS = ['#EF4444', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899'];
export const SIMON_COLOR_NAMES = ['Red', 'Blue', 'Green', 'Yellow', 'Purple', 'Pink'];

// ----------------------------------------------------------
// Trivia Rank System
// ----------------------------------------------------------
export type TriviaRank = 'D' | 'C' | 'B' | 'A' | 'S' | 'SS';

export function getTriviaRank(score: number, total: number): { rank: TriviaRank; color: string; emoji: string; label: string } {
  const pct = score / total;
  if (pct === 1) return { rank: 'SS', color: '#F59E0B', emoji: '👑', label: 'Perfect Score!' };
  if (pct >= 0.8) return { rank: 'S', color: '#8B5CF6', emoji: '🌟', label: 'Brilliant!' };
  if (pct >= 0.6) return { rank: 'A', color: '#3B82F6', emoji: '🎯', label: 'Great Job!' };
  if (pct >= 0.4) return { rank: 'B', color: '#10B981', emoji: '👍', label: 'Good Effort!' };
  if (pct >= 0.2) return { rank: 'C', color: '#F59E0B', emoji: '📚', label: 'Keep Learning!' };
  return { rank: 'D', color: '#EF4444', emoji: '💪', label: 'Try Again!' };
}

// ----------------------------------------------------------
// Wheel Segments
// ----------------------------------------------------------
export interface WheelSegment { label: string; coins: number; xp: number; color: string; emoji: string; }
export const WHEEL_SEGMENTS: WheelSegment[] = [
  { label: '50 Coins', coins: 50, xp: 150, color: '#3B82F6', emoji: '🎁' },
  { label: '100 Coins', coins: 100, xp: 250, color: '#10B981', emoji: '⚡' },
  { label: '250 Coins', coins: 250, xp: 500, color: '#F59E0B', emoji: '🌟' },
  { label: '500 Coins', coins: 500, xp: 800, color: '#EF4444', emoji: '🔥' },
  { label: '75 Coins', coins: 75, xp: 200, color: '#8B5CF6', emoji: '💎' },
  { label: '150 Coins', coins: 150, xp: 350, color: '#EC4899', emoji: '🎯' },
];

// ----------------------------------------------------------
// Daily Reward & Misc
// ----------------------------------------------------------
export const DAILY_REWARD = { coins: 150, xp: 500 };
export const MAX_REWARDED_PLAYS_PER_DAY = 3;
export const TRIVIA_TIME_PER_QUESTION = 15;
