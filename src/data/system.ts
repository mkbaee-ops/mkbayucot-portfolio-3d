// The agent system shown in the pinned "System" scene. Facts only (checked against the live system, 2026-11-26).
export const agents = [
  { name: 'Bea', role: 'Lead Finder' },
  { name: 'Holly', role: 'Christmas Leads' },
  { name: 'Lina', role: 'LinkedIn Research' },
  { name: 'Ivy', role: 'Email Finder' },
  { name: 'Pia', role: 'Phone Finder' },
  { name: 'Cleo', role: 'Creator Scout' },
  { name: 'Lexi', role: 'Reddit Drafts' },
  { name: 'Joy', role: 'Gmail Handler' },
  { name: 'Mia', role: 'Gmail Cleaner' },
  { name: 'Paolo', role: 'Job Applications' },
  { name: 'Lia', role: 'GitHub Research' },
  { name: 'Max', role: 'Health Check' },
  { name: 'Tobi', role: 'Kids Shorts' },
  { name: 'Nova', role: 'Website Builder' },
] as const

export const systemStages = [
  {
    kicker: 'Schedule',
    title: 'Every agent has its own job and time',
    body: 'Lead research in the morning, LinkedIn, email and phone research at midday, inbox checks every 15 minutes. If the PC was off or asleep, missed runs are caught up automatically when it is back on.',
  },
  {
    kicker: 'Research',
    title: 'Leads made contactable, from free sources',
    body: "Agents find companies hiring support staff, score them with evidence, then find the decision maker, a published email and a published phone number. The phone finder's first run added 33 numbers.",
  },
  {
    kicker: 'Guard rails',
    title: 'Agents prepare. People decide.',
    body: 'Retries, a morning health check and strict limits per agent. Nothing is sent, posted or submitted without an OK, except job applications that pass a strict code-checked rule set, capped at 5 a day.',
  },
  {
    kicker: 'Command center',
    title: 'Jarvis: talk to the whole team',
    body: 'Say "Hey Jarvis" or send a Telegram message. Speech is recognised locally, replies arrive in about 1.5 seconds, reports are read aloud, and approvals are one tap.',
  },
  {
    kicker: 'Daily log',
    title: 'Every result, day by day',
    body: 'A daily log shows what each agent did over the last 14 days: leads, applications, emails and phone numbers found, plus any run that was missed.',
  },
] as const
