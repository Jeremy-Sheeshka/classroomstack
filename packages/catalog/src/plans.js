// The hosted service's plans: one list for the server (what each plan allows), the app (upgrade
// prompts) and the site's pricing page. Self-hosting has no plans: BILLING=off unlocks everything.
// Prices are placeholders until the owner confirms them (progress.md, O12). Amounts are in CAD.
// Without a subscription (or after one lapses) an account is Free: it keeps all its work and keeps
// syncing within the Free storage; nothing is ever deleted for not paying.
export const PLANS = [
  {
    id: 'free',
    name: 'Free',
    monthly: 0,
    yearly: 0,
    storageMb: 100,
    livePolls: false,
    sharing: false,
    summary: 'Everything in your browser, plus your stacks on every computer.',
  },
  {
    id: 'pro',
    name: 'Pro',
    monthly: 4,
    yearly: 36,
    storageMb: 10 * 1024,
    livePolls: true,
    sharing: true,
    summary: 'Polls, exit tickets, word clouds, buzzers and the Class quiz on students\' devices, room for your files, and sharing.',
  },
  {
    id: 'school',
    name: 'School',
    perTeacherYearly: 20,
    storageMb: 10 * 1024,
    livePolls: true,
    sharing: true,
    summary: 'Pro for every teacher in a school, on one invoice.',
  },
];

export const PLAN_BY_ID = Object.fromEntries(PLANS.map((p) => [p.id, p]));
