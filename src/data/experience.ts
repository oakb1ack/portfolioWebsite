import type { Weapon } from '../weapons/mesh';
import { laser } from '../weapons/laser';
import { phage } from '../weapons/phage';
import { server } from '../weapons/server';
import { tree } from '../weapons/tree';
import { windows } from '../weapons/windows';

type Role = {
  title: string;
  period?: string;
  description: string;
  tools: readonly string[];
  /** Drawn beside the record while this role is being read. */
  model: Weapon;
};

type Organization = {
  id: string;
  name: string;
  fullName?: string;
  roles: readonly Role[];
};

// Follows public/resume.pdf: the same roles, dates and order.
export const experience: readonly { id: string; label: string; organizations: readonly Organization[] }[] = [
  {
    id: 'work',
    label: 'Work & research',
    organizations: [
      {
        id: 'ibm',
        name: 'IBM',
        roles: [{
          title: 'Software Engineering Intern',
          period: 'May – Aug 2026',
          description: 'Built and deployed a hardware monitoring platform across seven labs and more than 50 devices, with custom Prometheus exporters in Go and Python. Its automated Slack alerts caught two temperature incidents.',
          tools: ['Go', 'Python', 'Prometheus', 'Docker Compose'],
          model: server,
        }],
      },
      {
        id: 'uta',
        name: 'UTA',
        fullName: 'University of Texas at Arlington',
        roles: [
          {
            title: 'Undergraduate Research Assistant, Photonics',
            period: 'Dec 2025 – Present',
            description: 'Developing Python simulations of photonic crystal surface-emitting lasers, and analyzing how they transmit and reflect light.',
            tools: ['Python', 'FDTD (Meep, Tidy3D)', 'RCWA (S4)'],
            model: { ...laser, name: 'Crystal laser', epithet: 'The Captured Light' },
          },
          {
            title: 'Undergraduate Research Assistant, NSF RTG',
            period: 'Aug 2026 – Present',
            description: 'Developing computational models in Python that simulate how populations of bacteria and the viruses that prey on them change over time.',
            tools: ['Python', 'Population dynamics', 'Nonlinear models'],
            model: phage,
          },
        ],
      },
    ],
  },
  {
    id: 'leadership',
    label: 'Leadership',
    organizations: [
      {
        id: 'hackuta',
        name: 'HackUTA',
        roles: [{
          title: 'Tech Team',
          description: 'Worked with the team on three connected web apps for the hackathon: a public event website, a registration portal and an admin dashboard.',
          tools: ['React', 'TypeScript', 'Convex'],
          model: windows,
        }],
      },
      {
        id: 'acm',
        name: 'ACM',
        fullName: 'Association for Computing Machinery',
        roles: [{
          title: 'Education Officer',
          description: 'Leading weekly LeetCode workshops that teach data structures, algorithms and problem solving through live coding.',
          tools: ['Data structures', 'Algorithms', 'Teaching'],
          model: tree,
        }],
      },
    ],
  },
];

export const experienceRoles = experience.flatMap(group => group.organizations.flatMap(organization => organization.roles));
