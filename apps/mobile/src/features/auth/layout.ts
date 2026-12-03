// Illustration geometry for the v2 login screens (Login email 2008:3065,
// Login phone 2008:2993). Positions are inside the 300 x 180 hero box, which
// sits centred at y110 in the 428 x 926 frame.

export const LOGIN_HERO = {
  outer: { x: 0, y: 0, width: 300, height: 180 },
  inner: { x: 55, y: 35, width: 190, height: 110 },
  avatars: [
    { key: 'center', x: 126, y: 66, size: 48, source: require('../../../assets/v2/people/person-woman-smiling.png') },
    { key: 'left', x: 32, y: 60, size: 36, source: require('../../../assets/v2/people/person-usman.png') },
    { key: 'right', x: 236, y: 54, size: 36, source: require('../../../assets/v2/people/person-sana.png') },
    { key: 'bottom-left', x: 70, y: 130, size: 30, source: require('../../../assets/v2/people/person-man-red-headwear.png') },
    { key: 'bottom-right', x: 204, y: 124, size: 30, source: require('../../../assets/v2/people/person-bilal.png') },
  ],
  dots: [
    { key: 'lime', x: 10, y: 110, size: 10, color: 'lime' },
    { key: 'dark', x: 282, y: 100, size: 8, color: 'dark' },
  ],
} as const;
