type Experience = {
  id: string;
  company: string;
  organization?: string;
  role: string;
  status?: 'Incoming';
  period?: string;
  description: string;
  focus?: readonly string[];
};

// Follows public/resume.pdf: the same roles, dates and order.
export const experiences: readonly Experience[] = [
  {
    id: 'ibm-software-intern',
    company: 'IBM',
    role: 'Software Engineering Intern',
    period: 'May – Aug 2026',
    description: 'Built and deployed a hardware monitoring platform across seven labs and more than 50 devices, with custom Prometheus exporters in Go and Python. Its automated Slack alerts caught two temperature incidents.',
    focus: ['Go & Python', 'Prometheus', 'Docker Compose'],
  },
  {
    id: 'uta-photonics',
    company: 'UTA',
    organization: 'University of Texas at Arlington',
    role: 'Undergraduate Research Assistant, Photonics',
    period: 'Dec 2025 – Present',
    description: 'Developing Python simulations of photonic crystal surface-emitting lasers, and analyzing how they transmit and reflect light.',
    focus: ['FDTD (Meep, Tidy3D)', 'RCWA (S4)', 'Python'],
  },
  {
    id: 'uta-nsf-rtg',
    company: 'UTA',
    organization: 'University of Texas at Arlington',
    role: 'Undergraduate Research Assistant, NSF RTG',
    period: 'Aug 2026 – Present',
    description: 'Developing computational models in Python that simulate how populations of bacteria and the viruses that prey on them change over time.',
    focus: ['Population dynamics', 'Nonlinear models', 'Python'],
  },
  {
    id: 'hackuta-tech-team',
    company: 'HackUTA',
    role: 'Tech Team',
    description: 'Worked with the team on three connected web apps for the hackathon: a public event website, a registration portal and an admin dashboard.',
    focus: ['React', 'TypeScript', 'Convex'],
  },
  {
    id: 'acm-education-officer',
    company: 'ACM',
    organization: 'Association for Computing Machinery',
    role: 'Education Officer',
    description: 'Leading weekly LeetCode workshops that teach data structures, algorithms and problem solving through live coding.',
    focus: ['Data structures', 'Algorithms', 'Teaching'],
  },
];
