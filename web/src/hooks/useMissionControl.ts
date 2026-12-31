import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createEventSource,
  equipRepoApi,
  fetchGlobalAssets,
  fetchPortfolio,
  fetchRepoDetail,
} from '../api/client';
import type {
  EquipResponse,
  GlobalAssetsResponse,
  PortfolioResponse,
  RepoDetail,
  SseStatus,
} from '../types';

export interface UseMissionControlState {
  portfolio: PortfolioResponse | null;
  globalAssets: GlobalAssetsResponse | null;
  selectedRepoId: string | null;
  repoDetail: RepoDetail | null;
  loadingPortfolio: boolean;
  loadingRepo: boolean;
  error: string | null;
  sseStatus: SseStatus;
  lastEventAt: string | null;
  selectRepo: (repoId: string | null) => void;
  refreshAll: () => Promise<void>;
  equipRepo: (repoId: string) => Promise<EquipResponse>;
}

export function useMissionControl(): UseMissionControlState {
  const [portfolio, setPortfolio] = useState<PortfolioResponse | null>(null);
  const [globalAssets, setGlobalAssets] = useState<GlobalAssetsResponse | null>(null);
  const [selectedRepoId, setSelectedRepoId] = useState<string | null>(null);
  const [repoDetail, setRepoDetail] = useState<RepoDetail | null>(null);
  const [loadingPortfolio, setLoadingPortfolio] = useState(true);
  const [loadingRepo, setLoadingRepo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sseStatus, setSseStatus] = useState<SseStatus>('connecting');
  const [lastEventAt, setLastEventAt] = useState<string | null>(null);

  const selectedRepoIdRef = useRef<string | null>(null);
  selectedRepoIdRef.current = selectedRepoId;

  const loadPortfolioAndAssets = useCallback(async (silent = false) => {
    if (!silent) {
      setLoadingPortfolio(true);
    }
    try {
      const [nextPortfolio, nextAssets] = await Promise.all([
        fetchPortfolio(),
        fetchGlobalAssets(),
      ]);
      setPortfolio(nextPortfolio);
      setGlobalAssets(nextAssets);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Mission Control data.');
    } finally {
      if (!silent) {
        setLoadingPortfolio(false);
      }
    }
  }, []);

  const loadRepo = useCallback(async (repoId: string, silent = false) => {
    if (!silent) {
      setLoadingRepo(true);
    }
    try {
      const detail = await fetchRepoDetail(repoId);
      if (selectedRepoIdRef.current === repoId) {
        setRepoDetail(detail);
        setError(null);
      }
    } catch (err) {
      if (selectedRepoIdRef.current === repoId) {
        setError(err instanceof Error ? err.message : `Failed to load repo "${repoId}".`);
      }
    } finally {
      if (!silent && selectedRepoIdRef.current === repoId) {
        setLoadingRepo(false);
      }
    }
  }, []);

  const selectRepo = useCallback((repoId: string | null) => {
    setSelectedRepoId(repoId);
    if (!repoId) {
      setRepoDetail(null);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    await loadPortfolioAndAssets(false);
    const activeId = selectedRepoIdRef.current;
    if (activeId) {
      await loadRepo(activeId, false);
    }
  }, [loadPortfolioAndAssets, loadRepo]);

  const equipRepo = useCallback(
    async (repoId: string): Promise<EquipResponse> => {
      const response = await equipRepoApi(repoId);
      await loadPortfolioAndAssets(true);
      return response;
    },
    [loadPortfolioAndAssets],
  );

  useEffect(() => {
    void loadPortfolioAndAssets(false);
  }, [loadPortfolioAndAssets]);

  useEffect(() => {
    if (selectedRepoId) {
      void loadRepo(selectedRepoId, false);
    }
  }, [selectedRepoId, loadRepo]);

  useEffect(() => {
    setSseStatus('connecting');
    const es = createEventSource();

    const handleConnected = (event: MessageEvent<string>) => {
      setSseStatus('connected');
      try {
        const data = JSON.parse(event.data) as { timestamp?: string };
        if (data.timestamp) {
          setLastEventAt(data.timestamp);
        }
      } catch {
        // Ignore malformed event payloads.
      }
    };

    const handleRepoUpdated = (event: MessageEvent<string>) => {
      setLastEventAt(new Date().toISOString());
      let repoId: string | undefined;
      try {
        const data = JSON.parse(event.data) as { repoId?: string; timestamp?: string };
        repoId = data.repoId;
        if (data.timestamp) {
          setLastEventAt(data.timestamp);
        }
      } catch {
        // Ignore malformed event payloads.
      }

      void loadPortfolioAndAssets(true);
      const activeId = selectedRepoIdRef.current;
      if (activeId && (!repoId || repoId === activeId)) {
        void loadRepo(activeId, true);
      }
    };

    const handlePortfolioUpdated = (event: MessageEvent<string>) => {
      try {
        const data = JSON.parse(event.data) as { timestamp?: string };
        setLastEventAt(data.timestamp ?? new Date().toISOString());
      } catch {
        setLastEventAt(new Date().toISOString());
      }
      void loadPortfolioAndAssets(true);
    };

    es.addEventListener('connected', handleConnected as EventListener);
    es.addEventListener('repo-updated', handleRepoUpdated as EventListener);
    es.addEventListener('portfolio-updated', handlePortfolioUpdated as EventListener);

    es.onopen = () => {
      setSseStatus('connected');
    };

    es.onerror = () => {
      setSseStatus('disconnected');
    };

    return () => {
      es.removeEventListener('connected', handleConnected as EventListener);
      es.removeEventListener('repo-updated', handleRepoUpdated as EventListener);
      es.removeEventListener('portfolio-updated', handlePortfolioUpdated as EventListener);
      es.close();
    };
  }, [loadPortfolioAndAssets, loadRepo]);

  return {
    portfolio,
    globalAssets,
    selectedRepoId,
    repoDetail,
    loadingPortfolio,
    loadingRepo,
    error,
    sseStatus,
    lastEventAt,
    selectRepo,
    refreshAll,
    equipRepo,
  };
}
