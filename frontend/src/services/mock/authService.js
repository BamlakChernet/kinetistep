import { mockUsers } from '../../data/mockUsers';

const delay = (ms = 600) => new Promise((r) => setTimeout(r, ms));

export const login = async ({ name, phone }) => {
  await delay();
  const user = mockUsers.find(
    (u) => u.phone === phone && u.name.toLowerCase() === name.toLowerCase()
  );
  if (!user) throw new Error('Invalid name or phone number.');
  const token = `mock-token-${user.id}-${Date.now()}`;
  return { user, token };
};

export const getRolesForPhone = async (phone) => {
  await delay(300);
  const matches = mockUsers.filter((u) => u.phone === phone);
  if (!matches.length) throw new Error('Phone number not found.');
  return matches.map((u) => u.role);
};

export const logout = async () => {
  await delay(200);
  return { success: true };
};

export const verifyToken = async (token) => {
  await delay(200);
  if (!token || !token.startsWith('mock-token-')) throw new Error('Invalid token');
  return { valid: true };
};
