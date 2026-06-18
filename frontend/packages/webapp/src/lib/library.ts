import { api } from './api'

// A minimal typed CRUD client for a library resource.
export interface Crud<T, TInput> {
  base: string
  list: () => Promise<T[]>
  get: (id: string) => Promise<T>
  create: (input: TInput) => Promise<T>
  update: (id: string, input: TInput) => Promise<T>
  remove: (id: string) => Promise<void>
}

export function crud<T, TInput>(base: string): Crud<T, TInput> {
  return {
    base,
    list: () => api.get<T[]>(base),
    get: (id) => api.get<T>(`${base}/${id}`),
    create: (input) => api.post<T>(base, input),
    update: (id, input) => api.put<T>(`${base}/${id}`, input),
    remove: (id) => api.del<void>(`${base}/${id}`),
  }
}

import type { BlockLink } from './types'

export const linksApi = {
  list: (ownerType: string, ownerId: string) =>
    api.get<BlockLink[]>(`/api/v1/library/links?ownerType=${ownerType}&ownerId=${ownerId}`),
  author: (ownerType: string, ownerId: string, text: string, type = 'Bullet') =>
    api.post<BlockLink>('/api/v1/library/links/author', { ownerType, ownerId, text, type }),
  attach: (ownerType: string, ownerId: string, blockId: string) =>
    api.post<BlockLink>('/api/v1/library/links/attach', { ownerType, ownerId, blockId }),
  detach: (id: string) => api.del<void>(`/api/v1/library/links/${id}`),
  reorder: (orderedIds: string[]) => api.put<void>('/api/v1/library/links/order', { orderedIds }),
}

export const profilesApi = crud('/api/v1/library/profiles')
export const experiencesApi = crud('/api/v1/library/experiences')
export const projectsApi = crud('/api/v1/library/projects')
export const educationApi = crud('/api/v1/library/education')
export const skillsApi = crud('/api/v1/library/skills')
export const tagsApi = crud('/api/v1/library/tags')
export const blocksApi = crud('/api/v1/library/blocks')
