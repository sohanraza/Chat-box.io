import { User, Post } from './types';

export const CREATORS: User[] = [
  {
    id: 'user_1',
    name: 'Aura Vance',
    username: 'aurav',
    email: 'aura@chatbox.io',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=250',
    followersCount: 14200,
    followingCount: 390,
    bio: 'Creative Director & UI/UX Designer. Designing the future of spatial experiences & high fidelity desktop systems.',
    isOnline: true
  },
  {
    id: 'user_2',
    name: 'Marcus Holt',
    username: 'marcus_dev',
    email: 'marcus@chatbox.io',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=250',
    followersCount: 8900,
    followingCount: 120,
    bio: 'Tech Editor & Workspace Architect. Exploring minimal hardware, mechanical keyboards, and cozy productivity hacks.',
    isOnline: true
  },
  {
    id: 'user_3',
    name: 'Elena Rostova',
    username: 'elena_art',
    email: 'elena@chatbox.io',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=250',
    followersCount: 23100,
    followingCount: 520,
    bio: 'Contemporary Surrealist & Digital Sketch Artist. Expressing fleeting memory shards on physical and virtual canvases.',
    isOnline: false
  },
  {
    id: 'user_4',
    name: 'Zack Ryder',
    username: 'zack_shotz',
    email: 'zack@chatbox.io',
    avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&q=80&w=250',
    followersCount: 5600,
    followingCount: 280,
    bio: 'Adventure Photographer & Drone Pilot. Chasing sunrise rays over high peaks and hidden tropical beaches.',
    isOnline: true
  }
];

export const CURRENT_USER_MOCK: User = {
  id: 'user_curr',
  name: 'Alex Mercer',
  username: 'alexmercer',
  email: 'alex@chatbox.io',
  avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250',
  followersCount: 412,
  followingCount: 185,
  bio: 'Visual curator and coding nomad. Exploring structural design, retro gaming, and specialty cold brews.'
};

export const CATEGORIES = ['All', 'UI Design', 'Tech', 'Art', 'Photography'];

export const SEED_POSTS: Post[] = [
  {
    id: 'post_1',
    userId: 'user_1',
    creatorName: 'Aura Vance',
    creatorAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=250',
    title: 'Glassmorphism UI Desktop Concept',
    description: 'A dark-mode exploration of glass panels combined with high-contrast pastel gradients. Built in Figma and styled with custom micro-shadow levels for structural depth.',
    imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=800',
    category: 'UI Design',
    likesCount: 543,
    savesCount: 124,
    createdAt: '2026-06-04T10:00:00Z',
    aspectRatio: 'aspect-[3/4]'
  },
  {
    id: 'post_2',
    userId: 'user_2',
    creatorName: 'Marcus Holt',
    creatorAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=250',
    title: 'Minimal Oak Wood Station 2026',
    description: 'Clean workspaces trigger clear ideas. Complete with an ultra-wide curved screen, magnetic drawer system, custom custom mechanical keyboard, and ambient desktop bars.',
    imageUrl: 'https://images.unsplash.com/photo-1585776245991-cf89dd7fc73a?auto=format&fit=crop&q=80&w=800',
    category: 'Tech',
    likesCount: 1205,
    savesCount: 651,
    createdAt: '2026-06-05T02:30:00Z',
    aspectRatio: 'aspect-[2/3]'
  },
  {
    id: 'post_3',
    userId: 'user_3',
    creatorName: 'Elena Rostova',
    creatorAvatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=250',
    title: 'Whisper of the Cosmic Horizon',
    description: 'Oil on canvas. Inspired by the quietude before a starlight storm, mixing deep prussian blue, titanium zinc white, and fluorescent turquoise highlights.',
    imageUrl: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&q=80&w=800',
    category: 'Art',
    likesCount: 832,
    savesCount: 430,
    createdAt: '2026-06-03T14:15:00Z',
    aspectRatio: 'aspect-[1/1]'
  },
  {
    id: 'post_4',
    userId: 'user_4',
    creatorName: 'Zack Ryder',
    creatorAvatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&q=80&w=250',
    title: 'Golden Peak Horizon Mist',
    description: 'Shot on a Sony A7RIV in the Swiss Alps at 5:14 AM. The fog settling between the pine trees looked like white velvet folds stretching over the valleys.',
    imageUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=800',
    category: 'Photography',
    likesCount: 2314,
    savesCount: 924,
    createdAt: '2026-06-05T06:00:00Z',
    aspectRatio: 'aspect-[2/3]'
  },
  {
    id: 'post_5',
    userId: 'user_1',
    creatorName: 'Aura Vance',
    creatorAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=250',
    title: 'Mobile Wellness App Interface',
    description: 'Micro-animations designed using core layout transitions. Light aesthetic focused on organic round button targets, breathable spacing, and soft olive active cards.',
    imageUrl: 'https://images.unsplash.com/photo-1616469829581-73993eb86b02?auto=format&fit=crop&q=80&w=800',
    category: 'UI Design',
    likesCount: 389,
    savesCount: 92,
    createdAt: '2026-06-02T11:20:00Z',
    aspectRatio: 'aspect-[4/5]'
  },
  {
    id: 'post_6',
    userId: 'user_3',
    creatorName: 'Elena Rostova',
    creatorAvatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=250',
    title: 'Ethereal Forest Spirit Sketch',
    description: 'A study of light filters through ancient trees. iPad Pro and Procreate script using standard custom charcoal parameters for hand-drawn simulation density.',
    imageUrl: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&q=80&w=800',
    category: 'Art',
    likesCount: 941,
    savesCount: 312,
    createdAt: '2026-06-01T15:45:00Z',
    aspectRatio: 'aspect-[3/4]'
  },
  {
    id: 'post_7',
    userId: 'user_4',
    creatorName: 'Zack Ryder',
    creatorAvatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&q=80&w=250',
    title: 'Icelandic Black Sand Velvet Waves',
    description: 'Contrasting the crisp white surf crashing on completely black sand shores. A perfect example of high contrast nature geometries, captured from a drone elevation.',
    imageUrl: 'https://images.unsplash.com/photo-1475924156734-496f6cac6ec1?auto=format&fit=crop&q=80&w=800',
    category: 'Photography',
    likesCount: 1400,
    savesCount: 521,
    createdAt: '2026-05-30T09:12:00Z',
    aspectRatio: 'aspect-[4/5]'
  },
  {
    id: 'post_8',
    userId: 'user_2',
    creatorName: 'Marcus Holt',
    creatorAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=250',
    title: 'Mechanical Keyboard Sound Chamber',
    description: 'Polycarbonate translucent keyboard casing with hand-lubed linear switches and thick cherry keycaps. Deep thock acoustics achieved through custom dual foam dampening.',
    imageUrl: 'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&q=80&w=800',
    category: 'Tech',
    likesCount: 654,
    savesCount: 198,
    createdAt: '2026-06-03T20:40:00Z',
    aspectRatio: 'aspect-[3/4]'
  }
];
