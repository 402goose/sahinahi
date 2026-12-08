'use strict';

const { CRITICS_CONSENSUS } = require('./consensus');
const { NATIVE_TITLES, REAL_CRITIC_REVIEWS, REDDIT_PULSE, REAL_AUDIENCE_TEXT } = require('./real-reviews');

const TITLES = [
  {
    slug: '12th-fail',
    title: '12th Fail',
    type: 'movie',
    language: 'Hindi',
    nativeScript: 'हिन्दी',
    genres: ['Biography', 'Drama'],
    releaseDate: '2023-10-27',
    runtime: '147 min',
    director: 'Vidhu Vinod Chopra',
    cast: ['Vikrant Massey', 'Medha Shankr', 'Anant V Joshi', 'Anshumaan Pushkar'],
    platform: 'Theatrical / Disney+ Hotstar',
    synopsis: 'Based on the true story of IPS officer Manoj Kumar Sharma, who overcomes extreme poverty and repeated academic setbacks to clear India’s toughest civil services exam.',
    trendingRank: 1,
    isNewRelease: false,
    poster: { bg1: '#1E293B', bg2: '#7C2D12', accent: '#F59E0B', motif: 'sunburst' },
  },
  {
    slug: 'laapataa-ladies',
    title: 'Laapataa Ladies',
    type: 'movie',
    language: 'Hindi',
    nativeScript: 'हिन्दी',
    genres: ['Comedy', 'Drama'],
    releaseDate: '2024-03-01',
    runtime: '122 min',
    director: 'Kiran Rao',
    cast: ['Nitanshi Goel', 'Pratibha Ranta', 'Sparsh Shrivastava', 'Ravi Kishan'],
    platform: 'Theatrical / Netflix',
    synopsis: 'Two young newlywed brides accidentally get swapped on a crowded rural train in 2001, sparking a warm, sharp-witted journey of self-discovery.',
    trendingRank: 2,
    isNewRelease: true,
    poster: { bg1: '#7C2D12', bg2: '#B45309', accent: '#FEF08A', motif: 'arch' },
  },
  {
    slug: 'maharaja',
    title: 'Maharaja',
    type: 'movie',
    language: 'Tamil',
    nativeScript: 'தமிழ்',
    genres: ['Action', 'Thriller'],
    releaseDate: '2024-06-14',
    runtime: '141 min',
    director: 'Nithilan Saminathan',
    cast: ['Vijay Sethupathi', 'Anurag Kashyap', 'Mamta Mohandas', 'Natty'],
    platform: 'Theatrical / Netflix',
    synopsis: 'A quiet Chennai barber reports his iron dustbin "Lakshmi" stolen, unraveling a tightly engineered nonlinear thriller of grief and vengeance.',
    trendingRank: 3,
    isNewRelease: true,
    poster: { bg1: '#18181B', bg2: '#7F1D1D', accent: '#F87171', motif: 'noir' },
  },
  {
    slug: 'manjummel-boys',
    title: 'Manjummel Boys',
    type: 'movie',
    language: 'Malayalam',
    nativeScript: 'മലയാളം',
    genres: ['Adventure', 'Thriller'],
    releaseDate: '2024-02-22',
    runtime: '135 min',
    director: 'Chidambaram',
    cast: ['Soubin Shahir', 'Sreenath Bhasi', 'Balu Varghese', 'Ganapathi'],
    platform: 'Theatrical / Disney+ Hotstar',
    synopsis: 'When a friend falls into the treacherous Guna Caves of Kodaikanal, a tight-knit group of friends from Kochi mounts a harrowing real-life rescue.',
    trendingRank: 4,
    isNewRelease: true,
    poster: { bg1: '#064E3B', bg2: '#0F172A', accent: '#34D399', motif: 'waves' },
  },
  {
    slug: 'stree-2',
    title: 'Stree 2',
    type: 'movie',
    language: 'Hindi',
    nativeScript: 'हिन्दी',
    genres: ['Horror', 'Comedy'],
    releaseDate: '2024-08-15',
    runtime: '149 min',
    director: 'Amar Kaushik',
    cast: ['Shraddha Kapoor', 'Rajkummar Rao', 'Pankaj Tripathi', 'Abhishek Banerjee'],
    platform: 'Theatrical / Prime Video',
    synopsis: 'Chanderi faces a new supernatural menace, Sarkata, forcing Vicky and his friends to reunite with a mysterious ally to save the town.',
    trendingRank: 5,
    isNewRelease: true,
    poster: { bg1: '#3B0764', bg2: '#881337', accent: '#FBBF24', motif: 'mandala' },
  },
  {
    slug: 'aavesham',
    title: 'Aavesham',
    type: 'movie',
    language: 'Malayalam',
    nativeScript: 'മലയാളം',
    genres: ['Action', 'Comedy'],
    releaseDate: '2024-04-11',
    runtime: '158 min',
    director: 'Jithu Madhavan',
    cast: ['Fahadh Faasil', 'Hipzster', 'Mithun Jai Shankar', 'Sajin Gopu'],
    platform: 'Theatrical / Prime Video',
    synopsis: 'Three college freshmen in Bengaluru befriend Ranga, an eccentric, volatile local gangster whose chaotic loyalty turns their lives upside down.',
    trendingRank: 6,
    isNewRelease: true,
    poster: { bg1: '#451A03', bg2: '#B91C1C', accent: '#FACC15', motif: 'neon' },
  },
  {
    slug: 'kalki-2898-ad',
    title: 'Kalki 2898 AD',
    type: 'movie',
    language: 'Telugu',
    nativeScript: 'తెలుగు',
    genres: ['Sci-Fi', 'Action'],
    releaseDate: '2024-06-27',
    runtime: '181 min',
    director: 'Nag Ashwin',
    cast: ['Prabhas', 'Amitabh Bachchan', 'Kamal Haasan', 'Deepika Padukone'],
    platform: 'Theatrical / Prime Video',
    synopsis: 'In a dystopian Kashi centuries in the future, a bounty hunter and an ancient warrior collide around a prophecy tied to the Mahabharata.',
    trendingRank: 7,
    isNewRelease: true,
    poster: { bg1: '#172554', bg2: '#7C2D12', accent: '#38BDF8', motif: 'sunburst' },
  },
  {
    slug: 'bohurupi',
    title: 'Bohurupi',
    type: 'movie',
    language: 'Bengali',
    nativeScript: 'বাংলা',
    genres: ['Crime', 'Thriller'],
    releaseDate: '2024-10-08',
    runtime: '153 min',
    director: 'Nandita Roy & Shiboprosad Mukherjee',
    cast: ['Abir Chatterjee', 'Shiboprosad Mukherjee', 'Ritabhari Chakraborty', 'Koushani Mukherjee'],
    platform: 'Theatrical',
    synopsis: 'Inspired by a real-life bank heist spree in Bengal, a shapeshifting folk performer matches wits with a relentless police inspector.',
    trendingRank: 8,
    isNewRelease: true,
    poster: { bg1: '#4C0519', bg2: '#1E1B4B', accent: '#FB923C', motif: 'mandala' },
  },
  {
    slug: 'panchayat',
    title: 'Panchayat',
    type: 'ott',
    language: 'Hindi',
    nativeScript: 'हिन्दी',
    genres: ['Comedy', 'Drama'],
    releaseDate: '2020-04-03',
    runtime: '3 Seasons',
    director: 'Deepak Kumar Mishra',
    cast: ['Jitendra Kumar', 'Raghubir Yadav', 'Neena Gupta', 'Faisal Malik'],
    platform: 'Prime Video',
    synopsis: 'An engineering graduate reluctantly takes a job as secretary of a rural Uttar Pradesh panchayat, discovering unexpected warmth in Phulera.',
    trendingRank: 9,
    isNewRelease: false,
    poster: { bg1: '#14532D', bg2: '#3F6212', accent: '#FDE047', motif: 'arch' },
  },
  {
    slug: 'scam-1992',
    title: 'Scam 1992: The Harshad Mehta Story',
    type: 'ott',
    language: 'Hindi',
    nativeScript: 'हिन्दी',
    genres: ['Biography', 'Crime', 'Drama'],
    releaseDate: '2020-10-09',
    runtime: '1 Season (10 Episodes)',
    director: 'Hansal Mehta',
    cast: ['Pratik Gandhi', 'Shreya Dhanwanthary', 'Hemant Kher', 'Anjali Barot'],
    platform: 'SonyLIV',
    synopsis: 'Set in 1980s and 1990s Bombay, this gripping drama chronicles stockbroker Harshad Mehta’s meteoric rise and the securities scandal that shook India.',
    trendingRank: 10,
    isNewRelease: false,
    poster: { bg1: '#0F172A', bg2: '#065F46', accent: '#F59E0B', motif: 'noir' },
  },
  {
    slug: 'rrr',
    title: 'RRR',
    type: 'movie',
    language: 'Telugu',
    nativeScript: 'తెలుగు',
    genres: ['Action', 'Drama'],
    releaseDate: '2022-03-25',
    runtime: '187 min',
    director: 'S. S. Rajamouli',
    cast: ['N. T. Rama Rao Jr.', 'Ram Charan', 'Alia Bhatt', 'Ajay Devgn'],
    platform: 'Theatrical / Netflix',
    synopsis: 'A mythic tale of friendship and rebellion imagining two legendary 1920s Indian revolutionaries fighting colonial oppression.',
    trendingRank: 11,
    isNewRelease: false,
    poster: { bg1: '#7F1D1D', bg2: '#1E3A8A', accent: '#FDBA74', motif: 'sunburst' },
  },
  {
    slug: 'kantara',
    title: 'Kantara',
    type: 'movie',
    language: 'Kannada',
    nativeScript: 'ಕನ್ನಡ',
    genres: ['Action', 'Drama', 'Thriller'],
    releaseDate: '2022-09-30',
    runtime: '148 min',
    director: 'Rishab Shetty',
    cast: ['Rishab Shetty', 'Sapthami Gowda', 'Kishore', 'Achyuth Kumar'],
    platform: 'Theatrical / Prime Video',
    synopsis: 'In coastal Karnataka, a spirited villager clashes with a forest officer over ancestral land protected by ancient Bhoota Kola traditions.',
    trendingRank: 12,
    isNewRelease: false,
    poster: { bg1: '#431407', bg2: '#1C1917', accent: '#F97316', motif: 'mandala' },
  },
  {
    slug: 'vikram',
    title: 'Vikram',
    type: 'movie',
    language: 'Tamil',
    nativeScript: 'தமிழ்',
    genres: ['Action', 'Thriller'],
    releaseDate: '2022-06-03',
    runtime: '175 min',
    director: 'Lokesh Kanagaraj',
    cast: ['Kamal Haasan', 'Vijay Sethupathi', 'Fahadh Faasil', 'Narain'],
    platform: 'Theatrical / Disney+ Hotstar',
    synopsis: 'A special investigator tracking a masked vigilante uncovers a sprawling narcotics syndicate and a legendary black-ops ghost.',
    trendingRank: null,
    isNewRelease: false,
    poster: { bg1: '#09090B', bg2: '#27272A', accent: '#EAB308', motif: 'noir' },
  },
  {
    slug: 'suzhal-the-vortex',
    title: 'Suzhal: The Vortex',
    type: 'ott',
    language: 'Tamil',
    nativeScript: 'தமிழ்',
    genres: ['Crime', 'Thriller'],
    releaseDate: '2022-06-17',
    runtime: '1 Season (8 Episodes)',
    director: 'Pushkar–Gayathri',
    cast: ['Kathir', 'Aishwarya Rajesh', 'R. Parthiban', 'Sriya Reddy'],
    platform: 'Prime Video',
    synopsis: 'During a vibrant Tamil Nadu festival, a missing-child case and a factory fire fracture the social fabric of a small industrial town.',
    trendingRank: null,
    isNewRelease: false,
    poster: { bg1: '#312E81', bg2: '#701A75', accent: '#F472B6', motif: 'mandala' },
  },
  {
    slug: 'sapta-sagaradaache-ello-side-a',
    title: 'Sapta Sagaradaache Ello – Side A',
    type: 'movie',
    language: 'Kannada',
    nativeScript: 'ಕನ್ನಡ',
    genres: ['Romance', 'Drama'],
    releaseDate: '2023-09-01',
    runtime: '142 min',
    director: 'Hemanth M. Rao',
    cast: ['Rakshit Shetty', 'Rukmini Vasanth', 'Achyuth Kumar', 'Avinash'],
    platform: 'Theatrical / Prime Video',
    synopsis: 'Manu and Priya dream of a quiet home by the sea until one fateful sacrifice traps Manu behind bars and tests their devotion.',
    trendingRank: null,
    isNewRelease: false,
    poster: { bg1: '#0C4A6E', bg2: '#1E293B', accent: '#7DD3FC', motif: 'waves' },
  },
  {
    slug: 'pather-panchali',
    title: 'Pather Panchali',
    type: 'movie',
    language: 'Bengali',
    nativeScript: 'বাংলা',
    genres: ['Drama'],
    releaseDate: '1955-08-26',
    runtime: '125 min',
    director: 'Satyajit Ray',
    cast: ['Subir Banerjee', 'Kanu Banerjee', 'Karuna Banerjee', 'Chunibala Devi'],
    platform: 'Classic / Criterion & Archive',
    synopsis: 'Satyajit Ray’s landmark lyrical portrait of young Apu and his impoverished family navigating wonder, hardship, and change in rural Bengal.',
    trendingRank: null,
    isNewRelease: false,
    poster: { bg1: '#292524', bg2: '#57534E', accent: '#E7E5E4', motif: 'arch' },
  },
  {
    slug: 'sairat',
    title: 'Sairat',
    type: 'movie',
    language: 'Marathi',
    nativeScript: 'मराठी',
    genres: ['Romance', 'Drama'],
    releaseDate: '2016-04-29',
    runtime: '174 min',
    director: 'Nagraj Manjule',
    cast: ['Rinku Rajguru', 'Akash Thosar', 'Tanaji Galgunde', 'Arbaz Shaikh'],
    platform: 'Theatrical / ZEE5',
    synopsis: 'A soaring college romance across rigid caste divides in rural Maharashtra turns into a devastating reckoning with social violence.',
    trendingRank: null,
    isNewRelease: false,
    poster: { bg1: '#831843', bg2: '#1E1B4B', accent: '#FDE047', motif: 'sunburst' },
  },
  {
    slug: 'baipan-bhaari-deva',
    title: 'Baipan Bhaari Deva',
    type: 'movie',
    language: 'Marathi',
    nativeScript: 'मराठी',
    genres: ['Comedy', 'Drama'],
    releaseDate: '2023-06-30',
    runtime: '137 min',
    director: 'Kedar Shinde',
    cast: ['Rohini Hattangadi', 'Vandana Gupte', 'Sukanya Kulkarni', 'Shilpa Navalkar'],
    platform: 'Theatrical / Disney+ Hotstar',
    synopsis: 'Six estranged sisters reunite to compete in a Mangala Gauri dance contest, confronting decades of unspoken family wounds along the way.',
    trendingRank: null,
    isNewRelease: false,
    poster: { bg1: '#9A3412', bg2: '#881337', accent: '#FCD34D', motif: 'mandala' },
  },
  {
    slug: 'heeramandi',
    title: 'Heeramandi: The Diamond Bazaar',
    type: 'ott',
    language: 'Hindi',
    nativeScript: 'हिन्दी',
    genres: ['Drama', 'History'],
    releaseDate: '2024-05-01',
    runtime: '1 Season (8 Episodes)',
    director: 'Sanjay Leela Bhansali',
    cast: ['Manisha Koirala', 'Sonakshi Sinha', 'Aditi Rao Hydari', 'Richa Chadha'],
    platform: 'Netflix',
    synopsis: 'In pre-independence Lahore, rival tawaifs navigate opulence, betrayal, and the rising tide of India’s freedom movement.',
    trendingRank: null,
    isNewRelease: true,
    poster: { bg1: '#450A0A', bg2: '#78350F', accent: '#F59E0B', motif: 'arch' },
  },
  {
    slug: 'kerala-crime-files',
    title: 'Kerala Crime Files',
    type: 'ott',
    language: 'Malayalam',
    nativeScript: 'മലയാളം',
    genres: ['Crime', 'Thriller'],
    releaseDate: '2023-06-23',
    runtime: '1 Season (6 Episodes)',
    director: 'Ahammed Khabeer',
    cast: ['Aju Varghese', 'Lal', 'Navas Vallikkunnu', 'Zhinz Shan'],
    platform: 'Disney+ Hotstar',
    synopsis: 'A procedural crime drama following a Kochi police team piecing together a lodge murder from a single fake register address.',
    trendingRank: null,
    isNewRelease: false,
    poster: { bg1: '#1E293B', bg2: '#115E59', accent: '#5EEAD4', motif: 'noir' },
  },
  {
    slug: 'indian-2',
    title: 'Indian 2',
    type: 'movie',
    language: 'Tamil',
    nativeScript: 'தமிழ்',
    genres: ['Action', 'Drama'],
    releaseDate: '2024-07-12',
    runtime: '180 min',
    director: 'S. Shankar',
    cast: ['Kamal Haasan', 'Siddharth', 'Rakul Preet Singh', 'S. J. Suryah'],
    platform: 'Theatrical / Netflix',
    synopsis: 'Aging freedom fighter Senapathy returns from exile to wage a sprawling vigilante war against systemic corruption.',
    trendingRank: null,
    isNewRelease: true,
    poster: { bg1: '#27272A', bg2: '#7F1D1D', accent: '#FCA5A5', motif: 'neon' },
  },
  {
    slug: 'adipurush',
    title: 'Adipurush',
    type: 'movie',
    language: 'Hindi',
    nativeScript: 'हिन्दी',
    genres: ['Action', 'Fantasy'],
    releaseDate: '2023-06-16',
    runtime: '179 min',
    director: 'Om Raut',
    cast: ['Prabhas', 'Kriti Sanon', 'Saif Ali Khan', 'Sunny Singh'],
    platform: 'Theatrical / Prime Video',
    synopsis: 'A big-budget mythological retelling of the Ramayana marked by heavy CGI spectacle and polarized reception.',
    trendingRank: null,
    isNewRelease: false,
    poster: { bg1: '#1C1917', bg2: '#7C2D12', accent: '#FB923C', motif: 'sunburst' },
  },
];

// Curated fictional Indian critic outlets for clean editorial reviews
const CRITIC_PROFILES = [
  { critic: 'Ananya Deshmukh', outlet: 'Bombay Reel Review' },
  { critic: 'Karthik Subramanian', outlet: 'SouthFrame Weekly' },
  { critic: 'Meera Nair', outlet: 'Malabar Cinefile' },
  { critic: 'Rohan Chatterjee', outlet: 'Calcutta Bioscope' },
  { critic: 'Siddharth Rao', outlet: 'Deccan Film Gazette' },
  { critic: 'Priya Kulkarni', outlet: 'Sahyadri Screen' },
  { critic: 'Arjun Malhotra', outlet: 'Chai & Cinema' },
  { critic: 'Kavya Reddy', outlet: 'Tollywood Pulse' },
];

// Exact critic review verdict distributions (s = sahi, n = nahi)
// Engineered to represent Certified Sahi (>=75% & >=6), Sahi non-certified (<75% or <6), and Nahi (<60%)
const CRITIC_PLAN = {
  '12th-fail': ['s', 's', 's', 's', 's', 's', 's', 's'], // 8/8 = 100% Certified Sahi
  'laapataa-ladies': ['s', 's', 's', 's', 's', 's', 's', 's'], // 8/8 = 100% Certified Sahi
  'maharaja': ['s', 's', 's', 's', 's', 's', 's', 'n'], // 7/8 = 88% Certified Sahi
  'manjummel-boys': ['s', 's', 's', 's', 's', 's', 's', 's'], // 8/8 = 100% Certified Sahi
  'stree-2': ['s', 's', 's', 's', 's', 's', 'n', 'n'], // 6/8 = 75% Certified Sahi (exact 75% boundary)
  'aavesham': ['s', 's', 's', 's', 's', 's', 's', 'n'], // 7/8 = 88% Certified Sahi
  'kalki-2898-ad': ['s', 's', 's', 's', 's', 'n', 'n'], // 5/7 = 71% Sahi (NOT Certified: <75%)
  'bohurupi': ['s', 's', 's', 's', 's', 's', 'n'], // 6/7 = 86% Certified Sahi
  'panchayat': ['s', 's', 's', 's', 's', 's', 's'], // 7/7 = 100% Certified Sahi
  'scam-1992': ['s', 's', 's', 's', 's', 's', 's', 's'], // 8/8 = 100% Certified Sahi
  'rrr': ['s', 's', 's', 's', 's', 's', 's', 'n'], // 7/8 = 88% Certified Sahi
  'kantara': ['s', 's', 's', 's', 's', 's', 's', 'n'], // 7/8 = 88% Certified Sahi
  'vikram': ['s', 's', 's', 's', 's', 's', 'n'], // 6/7 = 86% Certified Sahi
  'suzhal-the-vortex': ['s', 's', 's', 's', 's', 's', 'n'], // 6/7 = 86% Certified Sahi
  'sapta-sagaradaache-ello-side-a': ['s', 's', 's', 's', 's', 's', 'n'], // 6/7 = 86% Certified Sahi
  'pather-panchali': ['s', 's', 's', 's', 's', 's', 's', 's'], // 8/8 = 100% Certified Sahi
  'sairat': ['s', 's', 's', 's', 's', 's', 's'], // 7/7 = 100% Certified Sahi
  'baipan-bhaari-deva': ['s', 's', 's', 's', 's', 's', 'n'], // 6/7 = 86% Certified Sahi
  'heeramandi': ['s', 's', 's', 's', 'n', 'n'], // 4/6 = 67% Sahi (NOT Certified: <75%)
  'kerala-crime-files': ['s', 's', 's', 's', 'n'], // 4/5 = 80% Sahi (NOT Certified: <6 critic reviews)
  'indian-2': ['s', 's', 'n', 'n', 'n', 'n'], // 2/6 = 33% Nahi
  'adipurush': ['s', 'n', 'n', 'n', 'n', 'n'], // 1/6 = 17% Nahi
};

const SAHI_QUOTES = [
  'Assured direction and deeply felt performances make this essential Indian screen storytelling.',
  'Richly textured craft with emotional payoffs that linger long after the credits roll.',
  'Balances crowd-pleasing momentum with genuine heart and sharp writing.',
  'A standout ensemble elevates every scene, grounding its premise in lived-in detail.',
  'Bold visual staging paired with a memorable score—an easy Sahi.',
  'Smart pacing and authentic regional flavor keep you hooked from start to finish.',
  'Thoughtful, entertaining, and confident in its voice without ever talking down to the audience.',
  'Delivers real dramatic stakes and rewatchable craft across the board.',
];

const NAHI_QUOTES = [
  'Ambitious on paper, yet bloated pacing and uneven writing sap its momentum.',
  'Visual sheen cannot disguise thin characterizations and predictable plot beats.',
  'Starts with an intriguing hook before losing focus in an overstuffed second half.',
  'Heavy-handed dialogue and noisy staging get in the way of genuine emotional resonance.',
  'Stretches a slim premise far past its breaking point—falls short of expectations.',
  'Erratic tone and inconsistent execution make this a frustrating watch.',
];

const AUDIENCE_PLAN = {
  '12th-fail': ['s', 's', 's', 's', 's'], // 100%
  'laapataa-ladies': ['s', 's', 's', 's', 's'], // 100%
  'maharaja': ['s', 's', 's', 's', 's'], // 100%
  'manjummel-boys': ['s', 's', 's', 's', 's'], // 100%
  'stree-2': ['s', 's', 's', 's', 'n'], // 80%
  'aavesham': ['s', 's', 's', 's', 's'], // 100%
  'kalki-2898-ad': ['s', 's', 's', 's', 'n'], // 80%
  'bohurupi': ['s', 's', 's', 's'], // 100%
  'panchayat': ['s', 's', 's', 's', 's'], // 100%
  'scam-1992': ['s', 's', 's', 's', 's'], // 100%
  'rrr': ['s', 's', 's', 's', 'n'], // 80%
  'kantara': ['s', 's', 's', 's', 's'], // 100%
  'vikram': ['s', 's', 's', 's', 'n'], // 80%
  'suzhal-the-vortex': ['s', 's', 's', 'n'], // 75%
  'sapta-sagaradaache-ello-side-a': ['s', 's', 's', 's'], // 100%
  'pather-panchali': ['s', 's', 's', 's'], // 100%
  'sairat': ['s', 's', 's', 's'], // 100%
  'baipan-bhaari-deva': ['s', 's', 's', 's'], // 100%
  'heeramandi': ['s', 's', 's', 'n', 'n'], // 60%
  'kerala-crime-files': ['s', 's', 's', 's'], // 100%
  'indian-2': ['s', 'n', 'n', 'n', 'n'], // 20%
  'adipurush': ['s', 'n', 'n', 'n', 'n'], // 20%
};

const SEED_AUDIENCE_USERS = [
  { username: 'ravi_movies', displayName: 'Ravi Verma' },
  { username: 'divya_ott', displayName: 'Divya Menon' },
  { username: 'kabir_frames', displayName: 'Kabir Sen' },
  { username: 'sneha_pune', displayName: 'Sneha Joshi' },
  { username: 'vikas_hyd', displayName: 'Vikas Reddy' },
];

const AUDIENCE_SAHI_TEXT = [
  'Watched it with family and everyone loved it—totally worth the hype.',
  'Super engaging from the first scene to the climax. Easily a Sahi from me.',
  'Great performances and music! Already recommending this to friends.',
  'Refreshing storytelling—Indian cinema at its very best.',
  'Binge-worthy and genuinely moving. Big thumbs up!',
];

const AUDIENCE_NAHI_TEXT = [
  'Had high hopes from the trailer, but the screenplay really dragged.',
  'Too long and repetitive—could not connect with the characters.',
  'Great cast wasted on an uneven script. Nahi for me.',
  'Felt noisy and rushed in the second half. Expected much better.',
  'Just did not work for me despite a couple of decent moments.',
];

function buildSeedState() {
  const criticReviews = [];
  const audienceReviews = [];

  TITLES.forEach((title, tIdx) => {
    title.nativeTitle = NATIVE_TITLES[title.slug] || title.title;
    title.consensus = CRITICS_CONSENSUS[title.slug] || title.synopsis;
    title.redditPulse = REDDIT_PULSE[title.slug] || [];

    const cPlan = CRITIC_PLAN[title.slug] || ['s', 's', 's', 's', 's', 's'];
    const realPool = REAL_CRITIC_REVIEWS[title.slug] || [];
    const realSahi = realPool.filter((r) => r.verdict === 'sahi');
    const realNahi = realPool.filter((r) => r.verdict === 'nahi');
    let sCursor = 0;
    let nCursor = 0;

    cPlan.forEach((code, idx) => {
      const verdict = code === 's' ? 'sahi' : 'nahi';
      let item = null;
      if (verdict === 'sahi' && sCursor < realSahi.length) {
        item = realSahi[sCursor++];
      } else if (verdict === 'nahi' && nCursor < realNahi.length) {
        item = realNahi[nCursor++];
      }
      const profile = CRITIC_PROFILES[(tIdx + idx) % CRITIC_PROFILES.length];
      criticReviews.push({
        id: `cr-${title.slug}-${idx + 1}`,
        titleSlug: title.slug,
        author: item ? item.author : profile.critic,
        outlet: item ? item.outlet : profile.outlet,
        rating: item && item.rating ? item.rating : verdict === 'sahi' ? '3.5/5' : '2/5',
        verified: Boolean(item && item.verified),
        sourceUrl: item && item.sourceUrl ? item.sourceUrl : null,
        verdict,
        text: item ? item.text : title.consensus,
        createdAt: title.releaseDate,
      });
    });

    const aPlan = AUDIENCE_PLAN[title.slug] || ['s', 's', 's', 'n'];
    const audPool = REAL_AUDIENCE_TEXT[title.slug] || {};
    let asCursor = 0;
    let anCursor = 0;
    aPlan.forEach((code, idx) => {
      const u = SEED_AUDIENCE_USERS[(tIdx + idx) % SEED_AUDIENCE_USERS.length];
      const verdict = code === 's' ? 'sahi' : 'nahi';
      const specificList = audPool[verdict] || [];
      const fallbackPool = verdict === 'sahi' ? AUDIENCE_SAHI_TEXT : AUDIENCE_NAHI_TEXT;
      let text;
      if (verdict === 'sahi' && asCursor < specificList.length) {
        text = specificList[asCursor++];
      } else if (verdict === 'nahi' && anCursor < specificList.length) {
        text = specificList[anCursor++];
      } else {
        text = fallbackPool[(tIdx + idx) % fallbackPool.length];
      }
      audienceReviews.push({
        id: `ar-${title.slug}-${idx + 1}`,
        titleSlug: title.slug,
        username: u.username,
        displayName: u.displayName,
        verdict,
        text,
        createdAt: '2024-11-15T10:00:00.000Z',
      });
    });
  });

  return {
    titles: TITLES,
    criticReviews,
    audienceReviews,
  };
}

module.exports = {
  TITLES,
  buildSeedState,
};
