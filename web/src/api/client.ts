import type {
  EquipResponse,
  GlobalAssetsResponse,
  PortfolioResponse,
  RepoDetail,
} from '../types';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = (await res.json()) as { error?: string };
      if (typeof errBody.error === 'string') {
        message = errBody.error;
      }
    } catch {
      // Fall back to status text.
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export function fetchPortfolio(): Promise<PortfolioResponse> {
  return requestJson<PortfolioResponse>('/api/portfolio');
}

export function fetchRepoDetail(repoId: string): Promise<RepoDetail> {
  return requestJson<RepoDetail>(`/api/repos/${encodeURIComponent(repoId)}`);
}

export function fetchGlobalAssets(): Promise<GlobalAssetsResponse> {
  return requestJson<GlobalAssetsResponse>('/api/assets');
}

export function equipRepoApi(repoId: string): Promise<EquipResponse> {
  return requestJson<EquipResponse>(`/api/repos/${encodeURIComponent(repoId)}/equip`, {
    method: 'POST',
  });
}

export function createEventSource(): EventSource {
  return new EventSource('/api/events');
}
