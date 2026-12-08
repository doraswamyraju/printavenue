import { readTable, writeTable } from './db';
import { initDatabase } from './initDb';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'superadmin' | 'admin' | 'staff' | 'customer' | 'gig_worker';
}

export async function authenticateUser(email: string, password: string): Promise<AuthUser | null> {
  await initDatabase();
  const users = readTable<any>('users');
  const user = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());

  if (!user) return null;

  if (user.password === password) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    };
  }

  return null;
}

export async function registerCustomerUser(params: {
  name: string;
  email: string;
  password: string;
  role?: 'customer' | 'gig_worker';
}): Promise<AuthUser> {
  await initDatabase();
  const users = readTable<any>('users');
  const normalizedEmail = params.email.trim().toLowerCase();

  const existing = users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (existing) {
    throw new Error('An account with this email already exists. Please sign in instead.');
  }

  const newUserRecord = {
    id: `usr_${Date.now()}`,
    email: normalizedEmail,
    password: params.password,
    name: params.name.trim(),
    role: params.role || 'customer',
    createdAt: new Date().toISOString(),
  };

  users.push(newUserRecord);
  writeTable('users', users);

  return {
    id: newUserRecord.id,
    email: newUserRecord.email,
    name: newUserRecord.name,
    role: newUserRecord.role,
  };
}
