export const THEMES = [
  {
    id: 'midnight-anime',
    name: 'Midnight Anime',
    tagline: 'Dark navy, purple & cyan stardust',
    previewColors: ['#090d1a', '#8b5cf6', '#22d3ee'],
    isLight: false,
  },
  {
    id: 'sakura',
    name: 'Sakura',
    tagline: 'Pastel pink & soft lavender',
    previewColors: ['#fdf4f7', '#db2777', '#a855f7'],
    isLight: true,
  },
  {
    id: 'ocean-breeze',
    name: 'Ocean Breeze',
    tagline: 'Deep coastal blue & cyan',
    previewColors: ['#061523', '#0ea5e9', '#2dd4bf'],
    isLight: false,
  },
  {
    id: 'forest',
    name: 'Forest',
    tagline: 'Earthy pine & moss glow',
    previewColors: ['#0a140f', '#10b981', '#a3e635'],
    isLight: false,
  },
  {
    id: 'coffee-journal',
    name: 'Coffee Journal',
    tagline: 'Warm parchment & espresso',
    previewColors: ['#f5efe6', '#9a5b36', '#d97706'],
    isLight: true,
  },
  {
    id: 'amoled-dark',
    name: 'AMOLED Dark',
    tagline: 'Pure black with neon violet',
    previewColors: ['#000000', '#a855f7', '#38bdf8'],
    isLight: false,
  },
];

export const NOTEBOOK_COVERS = [
  {
    id: 'starry-rooftop',
    name: 'Starry Rooftop',
    gradient: 'linear-gradient(135deg, #171c3a 0%, #3b2667 55%, #1f4e78 100%)',
    accent: '#22d3ee',
    motif: 'rooftop',
  },
  {
    id: 'torii-twilight',
    name: 'Torii Twilight',
    gradient: 'linear-gradient(135deg, #2b123f 0%, #7c2d64 55%, #f97316 100%)',
    accent: '#fde047',
    motif: 'torii',
  },
  {
    id: 'moonlit-desk',
    name: 'Moonlit Desk',
    gradient: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #4c1d95 100%)',
    accent: '#c4b5fd',
    motif: 'moon',
  },
  {
    id: 'cyber-rain',
    name: 'Cyber Rain',
    gradient: 'linear-gradient(135deg, #071926 0%, #0e4d64 50%, #6d28d9 100%)',
    accent: '#38bdf8',
    motif: 'rain',
  },
  {
    id: 'sakura-breeze',
    name: 'Sakura Breeze',
    gradient: 'linear-gradient(135deg, #4c1d4b 0%, #be185d 55%, #f472b6 100%)',
    accent: '#fbcfe8',
    motif: 'sakura',
  },
  {
    id: 'forest-shrine',
    name: 'Forest Shrine',
    gradient: 'linear-gradient(135deg, #0b2419 0%, #14532d 55%, #0d9488 100%)',
    accent: '#a7f3d0',
    motif: 'forest',
  },
];

export const NOTEBOOK_SUGGESTIONS = [
  'My Personal Diary',
  'College Life',
  'Anime Thoughts',
  'Daily Planner',
  'My Goals',
  'Random Thoughts',
];

export const MOODS = [
  { id: 'happy', label: 'Happy', emoji: '😊', color: '#34d399', bg: 'rgba(52, 211, 153, 0.16)' },
  { id: 'excited', label: 'Excited', emoji: '🤩', color: '#fbbf24', bg: 'rgba(251, 191, 36, 0.16)' },
  { id: 'motivated', label: 'Motivated', emoji: '🔥', color: '#f97316', bg: 'rgba(249, 115, 22, 0.16)' },
  { id: 'relaxed', label: 'Relaxed', emoji: '😌', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.16)' },
  { id: 'tired', label: 'Tired', emoji: '😴', color: '#a78bfa', bg: 'rgba(167, 139, 250, 0.16)' },
  { id: 'stressed', label: 'Stressed', emoji: '😵‍💫', color: '#fb7185', bg: 'rgba(251, 113, 133, 0.16)' },
  { id: 'sad', label: 'Sad', emoji: '🌧️', color: '#60a5fa', bg: 'rgba(96, 165, 250, 0.16)' },
];

export const MOTIVATIONAL_QUOTES = [
  { text: 'Even a quiet step forward still moves your story to the next chapter.', author: 'Midnight Note' },
  { text: 'The sky looks darkest right before the stars decide to show up.', author: 'Rooftop Reflections' },
  { text: 'Small daily habits are the hidden training arc of every great achievement.', author: 'Daily Universe' },
  { text: 'You do not have to finish everything today—just keep your promise to yourself.', author: 'Moonlit Desk' },
  { text: 'Write down what matters, let go of what weighs you down, and rest well.', author: 'Paper & Ink' },
  { text: 'Every page you fill is proof that you showed up for your own life.', author: 'DAILYDO' },
];

export const TASK_CATEGORIES = ['General', 'Study', 'Work', 'Health', 'Personal', 'Creative'];

export const PAPER_STYLES = [
  { id: 'lined', label: 'Lined', className: 'paper-lined' },
  { id: 'dot-grid', label: 'Dot Grid', className: 'paper-dot-grid' },
  { id: 'graph', label: 'Manga Grid', className: 'paper-graph' },
  { id: 'starlight', label: 'Starlight', className: 'paper-starlight' },
  { id: 'clean', label: 'Clean', className: 'paper-clean' },
];

export const DIARY_FONTS = [
  { id: 'serif', label: 'Editorial', className: 'font-serif-diary', size: '1.05rem' },
  { id: 'sans', label: 'Modern', className: 'font-sans-diary', size: '1rem' },
  { id: 'handwritten', label: 'Handwritten', className: 'font-handwritten', size: '1.38rem' },
];

export const STICKER_CATEGORIES = [
  {
    id: 'Anime-inspired',
    label: 'Anime-inspired',
    items: [
      { id: 'ani-ramen', type: 'svg', label: 'Midnight Ramen', svgId: 'ramen' },
      { id: 'ani-lantern', type: 'svg', label: 'Paper Lantern', svgId: 'lantern' },
      { id: 'ani-headphones', type: 'svg', label: 'Lo-Fi Beats', svgId: 'headphones' },
      { id: 'ani-torii', type: 'svg', label: 'Shrine Gate', svgId: 'torii' },
      { id: 'ani-katana', type: 'svg', label: 'Spark Blade', svgId: 'spark' },
      { id: 'ani-ticket', type: 'svg', label: 'Train Ticket', svgId: 'ticket' },
      { id: 'ani-shootingstar', type: 'svg', label: 'Shooting Star', svgId: 'shootingstar' },
      { id: 'ani-daruma', type: 'svg', label: 'Lucky Charm', svgId: 'daruma' },
      { id: 'ani-origami', type: 'svg', label: 'Origami Crane', svgId: 'origami' },
      { id: 'ani-vinyl', type: 'svg', label: 'City Pop Vinyl', svgId: 'vinyl' },
      { id: 'ani-umbrella', type: 'svg', label: 'Rainy Umbrella', svgId: 'umbrella' },
      { id: 'ani-tea', type: 'svg', label: 'Warm Matcha', svgId: 'tea' },
      { id: 'ani-controller', type: 'emoji', content: '🎮', label: 'Arcade' },
      { id: 'ani-bento', type: 'emoji', content: '🍱', label: 'Bento' },
    ],
  },
  {
    id: 'Emotions',
    label: 'Emotions',
    items: [
      { id: 'emo-happy', type: 'emoji', content: '😄', label: 'Joy' },
      { id: 'emo-starry', type: 'emoji', content: '🤩', label: 'Starry-Eyed' },
      { id: 'emo-chill', type: 'emoji', content: '😌', label: 'Peaceful' },
      { id: 'emo-sweat', type: 'emoji', content: '😅', label: 'Whew' },
      { id: 'emo-fire', type: 'emoji', content: '🔥', label: 'Fired Up' },
      { id: 'emo-sleepy', type: 'emoji', content: '😴', label: 'Sleepy' },
      { id: 'emo-cool', type: 'emoji', content: '😎', label: 'Cool' },
      { id: 'emo-heart', type: 'emoji', content: '💜', label: 'Purple Heart' },
    ],
  },
  {
    id: 'Cute',
    label: 'Cute',
    items: [
      { id: 'cute-paw', type: 'svg', label: 'Cat Paw', svgId: 'paw' },
      { id: 'cute-cat', type: 'emoji', content: '🐱', label: 'Neko' },
      { id: 'cute-shiba', type: 'emoji', content: '🦊', label: 'Kitsune' },
      { id: 'cute-ghost', type: 'emoji', content: '👻', label: 'Boo' },
      { id: 'cute-ribbon', type: 'emoji', content: '🎀', label: 'Ribbon' },
      { id: 'cute-bear', type: 'emoji', content: '🧸', label: 'Plushie' },
    ],
  },
  {
    id: 'Aesthetic',
    label: 'Aesthetic',
    items: [
      { id: 'aes-moon', type: 'svg', label: 'Crescent Moon', svgId: 'moon' },
      { id: 'aes-stars', type: 'svg', label: 'Star Cluster', svgId: 'stars' },
      { id: 'aes-cloud', type: 'svg', label: 'Dream Cloud', svgId: 'cloud' },
      { id: 'aes-cassette', type: 'emoji', content: '📼', label: 'Retro Tape' },
      { id: 'aes-camera', type: 'emoji', content: '📸', label: 'Snapshot' },
      { id: 'aes-sparkle', type: 'emoji', content: '✨', label: 'Sparkles' },
    ],
  },
  {
    id: 'Nature',
    label: 'Nature',
    items: [
      { id: 'nat-sakura', type: 'svg', label: 'Blossom', svgId: 'blossom' },
      { id: 'nat-wave', type: 'emoji', content: '🌊', label: 'Wave' },
      { id: 'nat-leaf', type: 'emoji', content: '🌿', label: 'Leaf' },
      { id: 'nat-sunflower', type: 'emoji', content: '🌻', label: 'Sunflower' },
      { id: 'nat-mountain', type: 'emoji', content: '🗻', label: 'Peak' },
      { id: 'nat-rain', type: 'emoji', content: '🌧️', label: 'Raincloud' },
    ],
  },
  {
    id: 'Food',
    label: 'Food',
    items: [
      { id: 'food-boba', type: 'svg', label: 'Boba Tea', svgId: 'boba' },
      { id: 'food-matcha', type: 'emoji', content: '🍵', label: 'Matcha' },
      { id: 'food-coffee', type: 'emoji', content: '☕', label: 'Coffee' },
      { id: 'food-onigiri', type: 'emoji', content: '🍙', label: 'Onigiri' },
      { id: 'food-dango', type: 'emoji', content: '🍡', label: 'Dango' },
      { id: 'food-pizza', type: 'emoji', content: '🍕', label: 'Pizza' },
    ],
  },
  {
    id: 'Study',
    label: 'Study',
    items: [
      { id: 'stu-books', type: 'emoji', content: '📚', label: 'Books' },
      { id: 'stu-laptop', type: 'emoji', content: '💻', label: 'Coding' },
      { id: 'stu-pen', type: 'emoji', content: '🖋️', label: 'Fountain Pen' },
      { id: 'stu-bulb', type: 'emoji', content: '💡', label: 'Idea' },
      { id: 'stu-memo', type: 'emoji', content: '📝', label: 'Notes' },
      { id: 'stu-trophy', type: 'emoji', content: '🏆', label: 'Milestone' },
    ],
  },
  {
    id: 'Random',
    label: 'Random',
    items: [
      { id: 'rnd-planet', type: 'emoji', content: '🪐', label: 'Planet' },
      { id: 'rnd-rocket', type: 'emoji', content: '🚀', label: 'Launch' },
      { id: 'rnd-compass', type: 'emoji', content: '🧭', label: 'Compass' },
      { id: 'rnd-lightning', type: 'emoji', content: '⚡', label: 'Energy' },
      { id: 'rnd-crown', type: 'emoji', content: '👑', label: 'Crown' },
      { id: 'rnd-dice', type: 'emoji', content: '🎲', label: 'Luck' },
    ],
  },
];

export const WASHI_TAPES = [
  { id: 'tape-violet', label: 'Galaxy Violet', pattern: 'repeating-linear-gradient(45deg, rgba(139,92,246,0.75), rgba(139,92,246,0.75) 10px, rgba(196,181,253,0.75) 10px, rgba(196,181,253,0.75) 20px)' },
  { id: 'tape-cyan', label: 'Ocean Grid', pattern: 'repeating-linear-gradient(90deg, rgba(34,211,238,0.65), rgba(34,211,238,0.65) 8px, rgba(14,165,233,0.75) 8px, rgba(14,165,233,0.75) 16px)' },
  { id: 'tape-sakura', label: 'Sakura Check', pattern: 'repeating-linear-gradient(-45deg, rgba(244,114,182,0.7), rgba(244,114,182,0.7) 10px, rgba(251,207,232,0.8) 10px, rgba(251,207,232,0.8) 20px)' },
  { id: 'tape-amber', label: 'Kraft Paper', pattern: 'linear-gradient(90deg, rgba(217,119,6,0.55), rgba(245,158,11,0.6))' },
  { id: 'tape-mint', label: 'Matcha Stripe', pattern: 'repeating-linear-gradient(45deg, rgba(52,211,153,0.65), rgba(52,211,153,0.65) 8px, rgba(167,243,208,0.75) 8px, rgba(167,243,208,0.75) 16px)' },
  { id: 'tape-starry', label: 'Starry Night', pattern: 'radial-gradient(circle at 20% 50%, #fde047 1.5px, transparent 2px), radial-gradient(circle at 65% 35%, #22d3ee 1.5px, transparent 2px), linear-gradient(90deg, rgba(15,23,42,0.88), rgba(76,29,149,0.88))' },
  { id: 'tape-sunset', label: 'Sunset Grid', pattern: 'repeating-linear-gradient(90deg, rgba(251,113,133,0.7), rgba(251,113,133,0.7) 10px, rgba(251,191,36,0.65) 10px, rgba(251,191,36,0.65) 20px)' },
];
