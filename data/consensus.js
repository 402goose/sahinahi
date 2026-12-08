'use strict';

const CRITICS_CONSENSUS = {
  '12th-fail': 'Anchored by a career-defining Vikrant Massey performance, Vidhu Vinod Chopra turns a real civil-services memoir into deeply rousing, unsentimental drama.',
  'laapataa-ladies': 'Warm, sharply observed, and effortlessly funny, Kiran Rao’s rural mix-up comedy sneaks incisive social critique inside a crowd-pleasing gem.',
  'maharaja': 'Vijay Sethupathi holds together Nithilan Saminathan’s razor-sharp nonlinear thriller with quiet devastation and a third-act payoff that hits like a sledgehammer.',
  'manjummel-boys': 'Claustrophobic, nerve-shredding, and fiercely loyal to real friendship, Chidambaram crafts a survival thriller that earns every breathless minute.',
  'stree-2': 'Rajkummar Rao, Pankaj Tripathi, and Shraddha Kapoor keep Chanderi’s horror-comedy universe humming with sharp gags and infectious ensemble chemistry.',
  'aavesham': 'An unhinged, endlessly quotable Fahadh Faasil towers over Jithu Madhavan’s riotous Bengaluru campus-gangster comedy.',
  'kalki-2898-ad': 'Nag Ashwin swings for the fences with dazzling dystopian world-building and a towering Amitabh Bachchan, even when an uneven first half slows the ride.',
  'bohurupi': 'Anchored by Shiboprosad Mukherjee’s shape-shifting turn and crisp Bengali heist plotting, Bohurupi delivers populist thrills with genuine regional texture.',
  'panchayat': 'Jitendra Kumar, Raghubir Yadav, and Neena Gupta turn Phulera’s small-town bureaucracy into India’s most endearing, human streaming comedy.',
  'scam-1992': 'Pratik Gandhi is electric as Harshad Mehta in Hansal Mehta’s gripping, propulsive chronicle of 1990s Dalal Street ambition and hubris.',
  'rrr': 'Pure maximalist cinema: S. S. Rajamouli pairs jaw-dropping action set pieces with operatic brotherhood powered by N. T. Rama Rao Jr. and Ram Charan.',
  'kantara': 'Rooted in coastal Karnataka folklore, Rishab Shetty’s visceral performance and unforgettable finale transform a land-rights drama into a theatrical phenomenon.',
  'vikram': 'Lokesh Kanagaraj unleashes Kamal Haasan, Vijay Sethupathi, and Fahadh Faasil in a thunderous, stylishly scored Tamil action spectacle.',
  'suzhal-the-vortex': 'Atmospheric, brooding, and intricately plotted around a Tamil temple festival, Suzhal rewards patient mystery fans with haunting emotional weight.',
  'sapta-sagaradaache-ello-side-a': 'Hemanth M. Rao and Rakshit Shetty craft an aching, gorgeously scored Kannada romance whose quiet heartbreak lingers long after the fade-out.',
  'pather-panchali': 'Satyajit Ray’s lyrical debut remains a towering landmark of world cinema—radiant, deeply humane, and timeless in every frame.',
  'sairat': 'Nagraj Manjule pairs soaring Ajay-Atul romance with an unflinching Marathi portrait of caste violence that leaves audiences shattered.',
  'baipan-bhaari-deva': 'Driven by six luminous performances, Kedar Shinde’s Marathi drama balances raucous warmth with sharp empathy for women reclaiming their voices.',
  'heeramandi': 'Sumptuously mounted by Sanjay Leela Bhansali with opulent production design, though meandering pacing and uneven writing blunt its dramatic sweep.',
  'kerala-crime-files': 'Taut, procedural, and refreshingly free of melodrama, Ahammed Khabeer’s Kochi police investigation delivers a gripping bingeable thriller.',
  'indian-2': 'Even Kamal Haasan’s commitment cannot rescue bloated runtime, dated prosthetics, and heavy-handed sermonizing that pale beside the 1996 original.',
  'adipurush': 'Muddled visual effects, jarring dialogue, and flat staging squander an epic source text that demanded far greater care and craft.',
};

const SPECIFIC_CRITIC_LEAD = {
  '12th-fail': {
    sahi: 'Vikrant Massey disappears completely into Manoj Sharma—every Mukherjeenagar cramped room and failed attempt feels lived-in and earned.',
  },
  'laapataa-ladies': {
    sahi: 'Nitanshi Goel, Pratibha Ranta, and Ravi Kishan steal scenes effortlessly in a comedy that lands its feminist punch without ever lecturing.',
  },
  'maharaja': {
    sahi: 'Nithilan Saminathan hides clues in plain sight until the final twenty minutes lock into place with gut-wrenching precision.',
    nahi: 'Cleverly engineered structure, though its bleak violence occasionally overshadows the character study.',
  },
  'manjummel-boys': {
    sahi: 'Shyju Khalid’s cavernous cinematography and Sushin Shyam’s pulse-pounding score turn Guna Caves into pure big-screen tension.',
  },
  'stree-2': {
    sahi: 'Pankaj Tripathi and Aparshakti Khurana deliver relentless laughs while Sarkata gives the sequel real monster-movie energy.',
    nahi: 'Crowd-pleasing callbacks work early, yet the climax leans too heavily on noisy CGI and franchise cameos.',
  },
  'aavesham': {
    sahi: 'Fahadh Faasil’s Ranga—equal parts terrifying menace and lonely showman—is one of the most memorable performances in modern Malayalam cinema.',
    nahi: 'Hilarious whenever Fahadh takes the floor, though the second half loops through similar comic beats.',
  },
  'kalki-2898-ad': {
    sahi: 'Amitabh Bachchan’s Ashwatthama and the Mahabharata-infused climax justify the massive theatrical canvas.',
    nahi: 'Overlong comic detours in the opening hour stall what should have been a tighter sci-fi epic.',
  },
  'bohurupi': {
    sahi: 'Crisp cat-and-mouse chases between Abir Chatterjee and Shiboprosad Mukherjee give Bengali commercial cinema a real shot of adrenaline.',
    nahi: 'Strong central performances, even if a few subplots stretch the second half thin.',
  },
  'panchayat': {
    sahi: 'Few shows capture rural Indian humour and quiet melancholy with this much affection and zero condescension.',
  },
  'scam-1992': {
    sahi: 'Achint Thakkar’s iconic theme and Pratik Gandhi’s swagger make financial journalism play like a razor-tight heist thriller.',
  },
  'rrr': {
    sahi: 'From the bridge rescue to Naatu Naatu, Rajamouli directs every frame as if cinema were invented yesterday.',
    nahi: 'Exhilarating spectacle, though the three-hour runtime and cartoon villains wear thin in spots.',
  },
  'kantara': {
    sahi: 'Rishab Shetty’s Daiva Kola climax is an astonishing piece of visceral staging rooted deeply in Tulunadu culture.',
    nahi: 'Electrifying final act, yet uneven pacing and rough humour weigh down the middle stretch.',
  },
  'vikram': {
    sahi: 'Anirudh’s thunderous background score and the interval block turn Vikram into an instant Tamil action benchmark.',
    nahi: 'Relentless firepower and swagger, occasionally at the expense of breathing room between set pieces.',
  },
  'suzhal-the-vortex': {
    sahi: 'Pushkar-Gayathri weave small-town secrets and neon festival imagery into one of Tamil OTT’s smartest thrillers.',
    nahi: 'Rich atmosphere and strong acting, though eight episodes stretch its core twist slightly thin.',
  },
  'sapta-sagaradaache-ello-side-a': {
    sahi: 'Charan Raj’s ocean-swept score and Rukmini Vasanth’s luminous presence make Manu and Priya’s separation genuinely heartbreaking.',
    nahi: 'Intimate and poetic, though its deliberate slow burn will test impatient viewers.',
  },
  'pather-panchali': {
    sahi: 'Subrata Mitra’s luminous photography and Ravi Shankar’s sitar turn Apu and Durga’s childhood into cinema’s purest poetry.',
  },
  'sairat': {
    sahi: 'Rinku Rajguru’s fearless debut and Ajay-Atul’s towering score lure you into euphoria before delivering an unforgettable gut punch.',
  },
  'baipan-bhaari-deva': {
    sahi: 'Rohini Hattangadi and Vandana Gupte lead an ensemble that moves effortlessly from belly laughs to earned tears.',
    nahi: 'Heartfelt sisterhood, even when some melodramatic turns feel familiar.',
  },
  'heeramandi': {
    sahi: 'Manisha Koirala commands every chandelier-lit frame in Bhansali’s most lavish streaming canvas.',
    nahi: 'Gilded sets and couture cannot mask sluggish plotting and stiff dialogue across eight long episodes.',
  },
  'kerala-crime-files': {
    sahi: 'Lal and Aju Varghese keep this no-nonsense Kochi manhunt grounded in authentic police legwork.',
    nahi: 'Crisp procedural craft, though its final reveal feels slightly understated.',
  },
  'indian-2': {
    sahi: 'Kamal Haasan gives his all in a couple of big set pieces, keeping nostalgia alive for franchise fans.',
    nahi: 'Preachy, overstuffed, and visually clunky—a jarring misfire that dilutes the power of the original Indian.',
  },
  'adipurush': {
    sahi: 'Ajay-Atul’s devotional score brings fleeting grandeur to an otherwise troubled adaptation.',
    nahi: 'Cartoonish CGI monsters and painfully modern colloquial lines derail the reverence of the Ramayana.',
  },
};

module.exports = { CRITICS_CONSENSUS, SPECIFIC_CRITIC_LEAD };
