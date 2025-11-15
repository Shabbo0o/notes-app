import { QueryClient, queryOptions } from '@tanstack/react-query'
import { getNotes, getNoteById, type Note } from '../api/notes'

export const notesKeys = {
  all: ['notes'] as const,
  detail: (id: number) => ['notes', id] as const,
}

export const notesListQueryOptions = () =>
  queryOptions({
    queryKey: notesKeys.all,
    queryFn: () => getNotes(),
  })

export const noteByIdQueryOptions = (id: number) =>
  queryOptions({
    queryKey: notesKeys.detail(id),
    queryFn: () => getNoteById({ data: { id } }),
  })

export function prefetchNotesList(queryClient: QueryClient) {
  return queryClient.ensureQueryData(notesListQueryOptions())
}

export function prefetchNoteById(queryClient: QueryClient, id: number) {
  return queryClient.ensureQueryData(noteByIdQueryOptions(id))
}

export function invalidateNotes(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: notesKeys.all })
}

export type { Note }
