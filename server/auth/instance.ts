import { AuthStore } from './store';
import { GitHubDataStore, resolveGitHubDataConfig } from '../githubDataStore';

let storeInstance: AuthStore | null = null;

/** Instance partagée du stockage des comptes (data/auth par défaut, ou branche GitHub chiffrée). */
export function getAuthStore(): AuthStore {
  if (!storeInstance) {
    let remote: GitHubDataStore | undefined;
    const githubConfig = resolveGitHubDataConfig();
    if (githubConfig) {
      remote = new GitHubDataStore(githubConfig);
      console.log(
        `[Auth] Comptes et sessions synchronisés sur GitHub : ${githubConfig.repo}@${githubConfig.branch} (AES-256-GCM)`
      );
    }
    storeInstance = new AuthStore(undefined, { remote });
  }
  return storeInstance;
}
