// Get help (2016:2560): questions grouped by the topic chips. Invented copy
// (Figma shows four questions); listed under "Copy to review" in docs/ROADMAP.md.

export type FaqTopic = 'bookings' | 'payments' | 'groups' | 'trips' | 'account';

export const FAQ_TOPICS: { value: FaqTopic; label: string }[] = [
  { value: 'bookings', label: 'Bookings' },
  { value: 'payments', label: 'Payments' },
  { value: 'groups', label: 'Groups' },
  { value: 'trips', label: 'Group trips' },
  { value: 'account', label: 'Account' },
];

export interface FaqItem {
  id: string;
  topic: FaqTopic;
  question: string;
  answer: string;
}

export const FAQ: FaqItem[] = [
  {
    id: 'reschedule',
    topic: 'bookings',
    question: 'How do I cancel or reschedule?',
    answer:
      'Open Bookings, tap the booking, then Reschedule or Cancel. Free cancellation depends on each shop’s policy, shown before you pay.',
  },
  {
    id: 'how-to-book',
    topic: 'bookings',
    question: 'How do I book a shop or a solo pro?',
    answer: 'Open a shop or a pro from Home or Search, pick a service, then a day and a time. You see the full price before you pay.',
  },
  {
    id: 'late',
    topic: 'bookings',
    question: 'What if I’m running late?',
    answer: 'Message the shop or pro from the booking. Most hold your slot for 10 to 15 minutes; after that they may ask you to reschedule.',
  },
  {
    id: 'refund',
    topic: 'payments',
    question: 'When do I get my refund?',
    answer:
      'Refunds to your Moment wallet are instant. Refunds to a card or a mobile wallet take 5 to 10 working days, depending on your bank.',
  },
  {
    id: 'payment-methods',
    topic: 'payments',
    question: 'How can I pay?',
    answer: 'With a debit or credit card, JazzCash, Easypaisa or your Moment wallet. Save them in Menu, Payment methods.',
  },
  {
    id: 'coupons',
    topic: 'payments',
    question: 'How do I use a coupon?',
    answer: 'Tap Apply on a coupon in Menu, Offers. It is added at checkout when the booking qualifies.',
  },
  {
    id: 'split',
    topic: 'groups',
    question: 'Can my group split the cost?',
    answer: 'Yes. In a group plan, choose Split payment: each member pays their own share, and the booking is confirmed once everyone has paid.',
  },
  {
    id: 'create-group',
    topic: 'groups',
    question: 'How do I plan with friends?',
    answer: 'Create a group in Groups, invite friends with a link, then suggest places and vote. The group’s Plans tab keeps the shortlist and the checklist.',
  },
  {
    id: 'group-privacy',
    topic: 'groups',
    question: 'Who can see my phone number in a group?',
    answer: 'Nobody. Members chat inside Moment, so your number stays hidden. You can also hide it from pros in Menu, Privacy and sharing.',
  },
  {
    id: 'trip-seats',
    topic: 'trips',
    question: 'How do group trips work?',
    answer: 'Tour companies and guides run trips with set dates. Book seats for yourself or your group; the host shares the plan and meeting point.',
  },
  {
    id: 'trip-cancel',
    topic: 'trips',
    question: 'What if a trip is cancelled?',
    answer: 'If the host cancels, you get a full refund to your original payment method or your Moment wallet, whichever you choose.',
  },
  {
    id: 'maq',
    topic: 'account',
    question: 'What is the Adventure Quiz?',
    answer: 'About 40 quick questions that find your adventure type, out of 16. Your type shows on your profile and helps us suggest places. Retake it any time.',
  },
  {
    id: 'change-contact',
    topic: 'account',
    question: 'How do I change my number or email?',
    answer: 'Open Menu, Personal information, then Edit next to your phone number or email.',
  },
  {
    id: 'delete-account',
    topic: 'account',
    question: 'How do I delete my account?',
    answer: 'Open Menu, Privacy and sharing, then Delete my data. Your account closes now and is deleted for good after 30 days.',
  },
];
