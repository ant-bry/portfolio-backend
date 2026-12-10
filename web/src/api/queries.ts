import type { LoginResponse, PortfolioContent, Profile, SessionInfo } from '@portfolio/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from './client';

export const queryKeys = {
  session: ['session'] as const,
  portfolio: ['portfolio'] as const,
  profile: ['profile'] as const,
  collection: (path: string) => ['collection', path] as const,
};

/** Anything the dashboard lists has these two columns. */
export interface ListItem {
  id: number;
  position: number;
}

// ── Session ─────────────────────────────────────────────────────────────────

export const signedOut: SessionInfo = { authenticated: false, expiresAt: null };

export function useSession() {
  return useQuery({
    queryKey: queryKeys.session,
    queryFn: () => api<SessionInfo>('/auth/session'),
    staleTime: 5 * 60 * 1000,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (password: string) =>
      api<LoginResponse>('/auth/login', { method: 'POST', body: { password } }),
    onSuccess: ({ expiresAt }) => {
      queryClient.setQueryData<SessionInfo>(queryKeys.session, { authenticated: true, expiresAt });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>('/auth/logout', { method: 'POST' }),
    onSettled: () => {
      queryClient.clear();
      queryClient.setQueryData(queryKeys.session, signedOut);
    },
  });
}

// ── Content ─────────────────────────────────────────────────────────────────

export function usePortfolio() {
  return useQuery({
    queryKey: queryKeys.portfolio,
    queryFn: () => api<PortfolioContent>('/portfolio'),
  });
}

/** Resolves to null when the profile hasn't been created yet. */
export function useProfile() {
  return useQuery({
    queryKey: queryKeys.profile,
    queryFn: async () => {
      try {
        return await api<Profile>('/profile');
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
  });
}

export function useSaveProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (profile: unknown) => api<Profile>('/profile', { method: 'PUT', body: profile }),
    onSuccess: (profile) => {
      queryClient.setQueryData(queryKeys.profile, profile);
      void queryClient.invalidateQueries({ queryKey: queryKeys.portfolio });
    },
  });
}

export function useCollection<T extends ListItem>(path: string) {
  return useQuery({
    queryKey: queryKeys.collection(path),
    queryFn: () => api<T[]>(`/${path}`),
  });
}

/** Create / update / delete / reorder for one collection, keeping caches fresh. */
export function useCollectionMutations<T extends ListItem>(path: string) {
  const queryClient = useQueryClient();
  const key = queryKeys.collection(path);
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: key }),
      queryClient.invalidateQueries({ queryKey: queryKeys.portfolio }),
    ]);

  const create = useMutation({
    mutationFn: (values: unknown) => api<T>(`/${path}`, { method: 'POST', body: values }),
    onSuccess: refresh,
  });

  const update = useMutation({
    mutationFn: ({ id, values }: { id: number; values: unknown }) =>
      api<T>(`/${path}/${id}`, { method: 'PUT', body: values }),
    onSuccess: refresh,
  });

  const remove = useMutation({
    mutationFn: (id: number) => api<void>(`/${path}/${id}`, { method: 'DELETE' }),
    onSuccess: refresh,
  });

  // Reordering updates the list immediately and rolls back if the API refuses.
  const reorder = useMutation({
    mutationFn: (ids: number[]) => api<T[]>(`/${path}/order`, { method: 'PUT', body: { ids } }),
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<T[]>(key);
      if (previous) {
        const byId = new Map(previous.map((item) => [item.id, item]));
        queryClient.setQueryData<T[]>(
          key,
          ids.flatMap((id, position) => {
            const item = byId.get(id);
            return item ? [{ ...item, position }] : [];
          }),
        );
      }
      return { previous };
    },
    onError: (_error, _ids, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSettled: refresh,
  });

  return { create, update, remove, reorder };
}
