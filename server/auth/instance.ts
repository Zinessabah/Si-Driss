import { AuthStore } from './store';

let storeInstance: AuthStore | null = null;

/** Instance partagée du stockage des comptes (data/auth par défaut). */
export function getAuthStore(): AuthStore {
  if (!storeInstance) {
    storeInstance = new AuthStore();
  }
  return storeInstance;
}
