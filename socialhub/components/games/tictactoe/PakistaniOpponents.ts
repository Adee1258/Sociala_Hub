/**
 * PakistaniOpponents.ts — Realistic Pakistani opponent profiles for Tic Tac Toe.
 *
 * Provides diverse realistic avatars, names, cities, ranks, win rates,
 * and casual friendly in-game chat phrases so matches feel 100% like real PvP.
 */

export interface OpponentProfile {
  id: string;
  name: string;
  gender: 'female' | 'male';
  city: string;
  avatar: string;
  rank: string;
  level: number;
  winRate: string;
  streak: number;
  chatPhrases: {
    start: string[];
    thinking: string[];
    goodMove: string[];
    winning: string[];
    losing: string[];
    draw: string[];
  };
}

export const PAKISTANI_OPPONENTS: OpponentProfile[] = [
  // --- Girls ---
  {
    id: 'pk_g1',
    name: 'Ayesha Khan',
    gender: 'female',
    city: 'Lahore',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
    rank: 'Gold II',
    level: 14,
    winRate: '68%',
    streak: 3,
    chatPhrases: {
      start: ['Assalam-o-Alaikum! Ready?', 'Aao dekhte hain kon jeet-ta hai! 😄'],
      thinking: ['Hmm... sochne do...', 'Acha move tha!'],
      goodMove: ['Wah, zabardast chal! 👏', 'Not bad!'],
      winning: ['Ye game to meri hai! 😎', 'Gotcha!'],
      losing: ['Arey yaar! Well played!', 'Koi nahi, rematch karenge!'],
      draw: ['Tough match! Barabar ho gaya 🤝'],
    },
  },
  {
    id: 'pk_g2',
    name: 'Fatima Zahra',
    gender: 'female',
    city: 'Islamabad',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&auto=format&fit=crop&q=80',
    rank: 'Platinum I',
    level: 22,
    winRate: '74%',
    streak: 5,
    chatPhrases: {
      start: ['Hello! Let’s have a quick match! ✨', 'Ready to lose? Haha mazak!'],
      thinking: ['Let me think for a sec...', 'Careful chal chalni paregi...'],
      goodMove: ['Impressive! 👌', 'Acha dimagh lagaya!'],
      winning: ['Almost done! 🎯', 'Checkmate feel aa rahi hai!'],
      losing: ['Oho, aap to pro nikle! 😅', 'Super play!'],
      draw: ['Draw! Both played smart 🤝'],
    },
  },
  {
    id: 'pk_g3',
    name: 'Mahnoor Ali',
    gender: 'female',
    city: 'Karachi',
    avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=200&auto=format&fit=crop&q=80',
    rank: 'Diamond III',
    level: 31,
    winRate: '81%',
    streak: 8,
    chatPhrases: {
      start: ['Karachi se salam! Let’s play! 🔥', 'Game on!'],
      thinking: ['Ruko ruko...', 'Ye wala corner theek rahega...'],
      goodMove: ['Bohot aala! 💫', 'Nice block!'],
      winning: ['Boom! 💥', '3 in a row incoming!'],
      losing: ['Kamaal kar diya aapne! 🙌', 'Well deserved win!'],
      draw: ['Tie! Agli dafa nahi chhorungi 😄'],
    },
  },
  {
    id: 'pk_g4',
    name: 'Hania Malik',
    gender: 'female',
    city: 'Rawalpindi',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80',
    rank: 'Gold I',
    level: 18,
    winRate: '65%',
    streak: 2,
    chatPhrases: {
      start: ['Chalo start karein! 🎮', 'Full focus mode on!'],
      thinking: ['Soch k chalna parega...', 'Dekhne do...'],
      goodMove: ['Nice move yaar!', 'Smart thinking!'],
      winning: ['Bingo! 🎉', 'Mera turn finish!'],
      losing: ['Uff, ghalti ho gayi mujhse!', 'GG!'],
      draw: ['Deadlock! Bohat close game tha!'],
    },
  },
  {
    id: 'pk_g5',
    name: 'Zainab Tariq',
    gender: 'female',
    city: 'Faisalabad',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&auto=format&fit=crop&q=80',
    rank: 'Silver II',
    level: 9,
    winRate: '58%',
    streak: 1,
    chatPhrases: {
      start: ['Hey! Good luck! ✌️', 'Chalo dekhte hain kon jeetega!'],
      thinking: ['Hmm...', 'Aapki baari ab!'],
      goodMove: ['Wah, nice! 👏', 'Acha socha!'],
      winning: ['Yes! Match point!', 'Winning this one!'],
      losing: ['Zabardast khele aap! 👍', 'Rematch zarur chahiye!'],
      draw: ['Equal points! Good defense!'],
    },
  },

  // --- Boys ---
  {
    id: 'pk_b1',
    name: 'Hamza Butt',
    gender: 'male',
    city: 'Lahore',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80',
    rank: 'Diamond I',
    level: 28,
    winRate: '79%',
    streak: 6,
    chatPhrases: {
      start: ['Lahori style attack incoming! ⚡', 'Bhai bach k rehna!'],
      thinking: ['Calculating moves... 🧠', 'Chalo ye dekho!'],
      goodMove: ['Uff, khatarnaak move!', 'Acha trap banaya tha!'],
      winning: ['Khel khatam! GG boy! 🔥', 'Flawless line!'],
      losing: ['Bhai kamaal game tha tera! Respect! 🤝', 'Bohot tight match tha!'],
      draw: ['Kante ki takkar! Draw hua!'],
    },
  },
  {
    id: 'pk_b2',
    name: 'Bilal Ahmed',
    gender: 'male',
    city: 'Karachi',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80',
    rank: 'Platinum II',
    level: 20,
    winRate: '71%',
    streak: 4,
    chatPhrases: {
      start: ['Salam jani! Fast game khelenge! 🚀', 'Let’s go!'],
      thinking: ['Ab meri baari...', 'Ruk jao thora...'],
      goodMove: ['Sahi pakray hain! 😂', 'Nice counter!'],
      winning: ['Victory is mine! 🏆', 'Pack up!'],
      losing: ['Oye hoye! Jeet gaye aap!', 'Ek aur game banta hai!'],
      draw: ['Dono pro hain bhai! Barabar!'],
    },
  },
  {
    id: 'pk_b3',
    name: 'Daniyal Raza',
    gender: 'male',
    city: 'Islamabad',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&auto=format&fit=crop&q=80',
    rank: 'Master',
    level: 45,
    winRate: '88%',
    streak: 11,
    chatPhrases: {
      start: ['Master rank match. Best of luck! 👑', 'Ready when you are.'],
      thinking: ['Analyzing grid probabilities...', 'Optimal move locked.'],
      goodMove: ['Solid strategy! 🎯', 'Great placement!'],
      winning: ['Tactical victory. ⚔️', '3-in-a-row confirmed.'],
      losing: ['Brilliant play! You outsmarted me! 👏', 'Top tier skill!'],
      draw: ['Perfect game from both sides. Draw.'],
    },
  },
  {
    id: 'pk_b4',
    name: 'Shahzaib Chaudhry',
    gender: 'male',
    city: 'Gujranwala',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200&auto=format&fit=crop&q=80',
    rank: 'Gold III',
    level: 16,
    winRate: '63%',
    streak: 2,
    chatPhrases: {
      start: ['Gujranwala represent! Chalo shuru ho jao! 💪', 'Dekhte hain kon jeet-ta!'],
      thinking: ['Soch raha hu bhai...', 'Acha ruko zara...'],
      goodMove: ['Kamaal chal di! 👌', 'Mind blowing!'],
      winning: ['Jeet meri pakki! 💥', 'Game set match!'],
      losing: ['Bhai haar maan li, tu jeet gaya! 👑', 'Full mazaa aya!'],
      draw: ['Muqabla barabar ka tha!'],
    },
  },
  {
    id: 'pk_b5',
    name: 'Rayan Afridi',
    gender: 'male',
    city: 'Peshawar',
    avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=200&auto=format&fit=crop&q=80',
    rank: 'Platinum III',
    level: 25,
    winRate: '75%',
    streak: 5,
    chatPhrases: {
      start: ['Peshawar se salam dosto! Ready? 🦁', 'Full power game!'],
      thinking: ['Wait karo bhai...', 'Abhi chalte hain!'],
      goodMove: ['Dabang move! 💥', 'Chha gaye aap!'],
      winning: ['Victory confirmed! 🎯', 'Khel gaya Afridi!'],
      losing: ['Bohat zabardast khele aap! Respect! 🙌', 'Rematch please!'],
      draw: ['Draw! Koi haar nahi, dono sher! 🤝'],
    },
  },
];

/**
 * Returns a random opponent, optionally excluding the previous one so it always rotates!
 */
export function getRandomOpponent(excludeId?: string): OpponentProfile {
  const pool = excludeId
    ? PAKISTANI_OPPONENTS.filter((o) => o.id !== excludeId)
    : PAKISTANI_OPPONENTS;
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx];
}
