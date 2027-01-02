import { queryOptions } from '@tanstack/react-query';
import { fetchApi } from './client';
import type { ApiResponse } from '@/types';

export const ssoApi = {
  getApp: (clientId: string) => fetchApi<ApiResponse<{ name: string; host: string }>>(`/sso/apps/${encodeURIComponent(clientId)}`),
  authorize: (body: { clientId: string; state: string; approve: boolean }) =>
    fetchApi<ApiResponse<{ redirectTo: string }>>('/sso/authorize', { method: 'POST', body: JSON.stringify(body) }),
};

export const ssoAppQuery = (clientId: string) =>
  queryOptions({ queryKey: ['sso-app', clientId], queryFn: () => ssoApi.getApp(clientId), select: (res) => res.data, retry: false });
