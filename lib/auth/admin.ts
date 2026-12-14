import 'server-only';
import { getSessionUser } from './session';

export async function getAdminUser() {
  const user = await getSessionUser();
  return user?.role === 'ADMIN' ? user : null;
}
