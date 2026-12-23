export interface DemoUserCredential {
  label: string;
  email: string;
  password: string;
  portal: 'client' | 'admin';
  role: string;
  /** One line on what this kind of user does. */
  about: string;
}

/** Demo logins seeded in the database (see backend/prisma/seed.ts). */
export const DEMO_USER_CREDENTIALS: DemoUserCredential[] = [
  {
    label: 'Client',
    email: 'client@assureme.com',
    about: 'A customer: views policies, files claims and pays premiums.',
    password: 'client123',
    portal: 'client',
    role: 'CLIENT',
  },
  {
    label: 'Client (John)',
    email: 'john.doe@example.com',
    about: 'A customer with sample policies, claims and payments.',
    password: 'client123',
    portal: 'client',
    role: 'CLIENT',
  },
  {
    label: 'Admin',
    email: 'manager@assureme.com',
    about: 'Runs daily operations: users, policies and claims.',
    password: 'admin123',
    portal: 'admin',
    role: 'ADMIN',
  },
  {
    label: 'Super Admin',
    email: 'admin@assureme.com',
    about: 'Full access, including managing other administrators.',
    password: 'admin123',
    portal: 'admin',
    role: 'SUPER_ADMIN',
  },
  {
    label: 'Claims Adjuster',
    email: 'adjuster@assureme.com',
    about: 'Reviews claims and approves or rejects them.',
    password: 'adjuster123',
    portal: 'admin',
    role: 'CLAIMS_ADJUSTER',
  },
  {
    label: 'Billing Specialist',
    email: 'billing@assureme.com',
    about: 'Follows incoming premium payments; views the dashboard and policies.',
    password: 'billing123',
    portal: 'admin',
    role: 'BILLING_SPECIALIST',
  },
  {
    label: 'Agent',
    email: 'agent@assureme.com',
    about: 'Sells new policies to clients.',
    password: 'agent123',
    portal: 'admin',
    role: 'AGENT',
  },
  {
    label: 'Underwriter',
    email: 'underwriter@assureme.com',
    about: 'Assesses risk, edits policies and decides change requests.',
    password: 'under123',
    portal: 'admin',
    role: 'UNDERWRITER',
  },
  {
    label: 'Customer Support',
    email: 'support@assureme.com',
    about: 'Helps customers by looking up their accounts and claims (view only).',
    password: 'support123',
    portal: 'admin',
    role: 'CUSTOMER_SUPPORT',
  },
  {
    label: 'Auditor',
    email: 'auditor@assureme.com',
    about: 'Checks records and the audit log without changing anything.',
    password: 'audit123',
    portal: 'admin',
    role: 'AUDITOR',
  },
];
