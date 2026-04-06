import type { Post } from '../types/feed'

const avatar = (seed: string) =>
  `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(seed)}`

export const initialPosts: Post[] = [
  {
    id: '1',
    user: {
      id: 'u1',
      name: 'Maya Chen',
      handle: 'mayac',
      avatarUrl: avatar('maya'),
    },
    content:
      'Shipped dark mode for our dashboard today. The contrast tokens took longer than the components — worth it.',
    images: ['https://picsum.photos/seed/feed1a/800/500'],
    likes: 128,
    comments: [
      {
        id: 'c1',
        user: {
          id: 'u2',
          name: 'Jordan Lee',
          handle: 'jordanl',
          avatarUrl: avatar('jordan'),
        },
        text: 'Looks crisp. Did you use OKLCH for the palette?',
        createdAt: '2h',
        replies: [
          {
            id: 'c1r1',
            user: {
              id: 'u1',
              name: 'Maya Chen',
              handle: 'mayac',
              avatarUrl: avatar('maya'),
            },
            text: 'Yep — much easier to keep ramps consistent.',
            createdAt: '1h',
          },
        ],
      },
      {
        id: 'c2',
        user: {
          id: 'u3',
          name: 'Sam Rivera',
          handle: 'samr',
          avatarUrl: avatar('sam'),
        },
        text: 'Can’t wait to try it in prod.',
        createdAt: '45m',
      },
    ],
    createdAt: '4h',
  },
  {
    id: '2',
    user: {
      id: 'u4',
      name: 'Alex Novak',
      handle: 'anovak',
      avatarUrl: avatar('alex'),
    },
    content:
      'Weekend hike. No Wi‑Fi, no backlog — just fog and good coffee at the trailhead.',
    images: [
      'https://picsum.photos/seed/feed2a/800/600',
      'https://picsum.photos/seed/feed2b/800/600',
    ],
    likes: 89,
    comments: [
      {
        id: 'c3',
        user: {
          id: 'u5',
          name: 'Priya Shah',
          handle: 'priyas',
          avatarUrl: avatar('priya'),
        },
        text: 'Which trail?',
        createdAt: '3h',
      },
    ],
    createdAt: '6h',
  },
  {
    id: '3',
    user: {
      id: 'u6',
      name: 'Dev Collective',
      handle: 'devcollective',
      avatarUrl: avatar('collective'),
    },
    content:
      'We are hosting a live Q&A on performance budgets next Thursday. Drop your questions below.',
    images: [],
    likes: 256,
    comments: [],
    createdAt: '1d',
  },
]
