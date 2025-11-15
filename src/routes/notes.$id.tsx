import * as React from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import {
  noteByIdQueryOptions,
  notesKeys,
  type Note,
  invalidateNotes,
} from '../utils/notes'
import { updateNote, deleteNote } from '../api/notes'

export const Route = createFileRoute('/notes/$id')({
  loader: ({ context, params }) => {
    const id = Number(params.id)
    if (Number.isNaN(id)) {
      throw new Error('Ogiltigt id')
    }
    return context.queryClient.ensureQueryData(noteByIdQueryOptions(id))
  },
  component: NoteDetailPage,
})

function formatDate(value: string) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString()
}

function NoteDetailPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { id } = Route.useParams()
  const noteId = Number(id)

  // 👇 فقط برای تست: اگر این را در console دیدی یعنی route درست mount شده
  console.log('NoteDetailPage mounted with id:', noteId)

  const { data: note } = useSuspenseQuery(noteByIdQueryOptions(noteId))

  const [title, setTitle] = React.useState(note.title)
  const [content, setContent] = React.useState(note.content ?? '')
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    setTitle(note.title)
    setContent(note.content ?? '')
  }, [note])

  // --- Optimistic update (edit) ---
  const updateMutation = useMutation({
    mutationFn: (values: { title: string; content?: string }) =>
      updateNote({
        data: {
          id: noteId,
          ...values,
        },
      }),
    onMutate: async (values) => {
      setError(null)

      await queryClient.cancelQueries({ queryKey: notesKeys.detail(noteId) })
      await queryClient.cancelQueries({ queryKey: notesKeys.all })

      const previousNote = queryClient.getQueryData<Note>(
        notesKeys.detail(noteId),
      )
      const previousList = queryClient.getQueryData<Note[]>(notesKeys.all)

      const optimistic: Note = {
        ...(previousNote ?? note),
        title: values.title.trim(),
        content: values.content ?? '',
      }

      queryClient.setQueryData(notesKeys.detail(noteId), optimistic)

      if (previousList) {
        queryClient.setQueryData<Note[]>(notesKeys.all, (old) =>
          (old ?? []).map((n) => (n.id === noteId ? optimistic : n)),
        )
      }

      return { previousNote, previousList }
    },
    onError: (err, _variables, context) => {
      console.error(err)
      setError('Kunde inte spara ändringarna. Återställer...')
      if (context?.previousNote) {
        queryClient.setQueryData(notesKeys.detail(noteId), context.previousNote)
      }
      if (context?.previousList) {
        queryClient.setQueryData(notesKeys.all, context.previousList)
      }
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: notesKeys.detail(noteId) })
      await invalidateNotes(queryClient)
    },
  })

  // --- Optimistic delete ---
  const deleteMutation = useMutation({
    mutationFn: () => deleteNote({ data: { id: noteId } }),
    onMutate: async () => {
      setError(null)

      await queryClient.cancelQueries({ queryKey: notesKeys.all })
      await queryClient.cancelQueries({ queryKey: notesKeys.detail(noteId) })

      const previousList = queryClient.getQueryData<Note[]>(notesKeys.all)
      const previousNote = queryClient.getQueryData<Note>(
        notesKeys.detail(noteId),
      )

      if (previousList) {
        queryClient.setQueryData<Note[]>(notesKeys.all, (old) =>
          (old ?? []).filter((n) => n.id !== noteId),
        )
      }

      queryClient.removeQueries({ queryKey: notesKeys.detail(noteId) })

      return { previousList, previousNote }
    },
    onError: (err, _vars, context) => {
      console.error(err)
      setError('Kunde inte ta bort noten. Försök igen.')
      if (context?.previousList) {
        queryClient.setQueryData(notesKeys.all, context.previousList)
      }
      if (context?.previousNote) {
        queryClient.setQueryData(notesKeys.detail(noteId), context.previousNote)
      }
    },
    onSuccess: () => {
      router.navigate({ to: '/notes' })
    },
    onSettled: async () => {
      await invalidateNotes(queryClient)
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      setError('Titel får inte vara tom.')
      return
    }

    updateMutation.mutate({
      title: title.trim(),
      content: content.trim() || undefined,
    })
  }

  const handleDelete = () => {
    if (
      !window.confirm(
        'Är du säker på att du vill ta bort den här noten? Det går inte att ångra.',
      )
    ) {
      return
    }
    deleteMutation.mutate()
  }

  return (
    <div className="p-4 space-y-4">
      <button
        onClick={() => router.navigate({ to: '/notes' })}
        className="text-sm text-blue-700 hover:underline"
      >
        ← Tillbaka till listan
      </button>

      <h1 className="text-2xl font-bold">Detaljer för note #{noteId}</h1>

      <p className="text-xs text-gray-500">
        Skapad: {formatDate(note.createdAt)}
      </p>

      <form onSubmit={handleSubmit} className="space-y-3 max-w-md">
        <div>
          <label className="block text-sm font-medium mb-1" htmlFor="title">
            Titel
          </label>
          <input
            id="title"
            className="border rounded px-2 py-1 w-full"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={updateMutation.isPending || deleteMutation.isPending}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1" htmlFor="content">
            Text
          </label>
          <textarea
            id="content"
            className="border rounded px-2 py-1 w-full min-h-[100px]"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            disabled={updateMutation.isPending || deleteMutation.isPending}
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={updateMutation.isPending || deleteMutation.isPending}
            className="px-3 py-1 rounded bg-blue-600 text-white disabled:opacity-50"
          >
            {updateMutation.isPending ? 'Sparar...' : 'Spara ändringar'}
          </button>

          <button
            type="button"
            onClick={handleDelete}
            disabled={deleteMutation.isPending || updateMutation.isPending}
            className="px-3 py-1 rounded bg-red-600 text-white disabled:opacity-50"
          >
            {deleteMutation.isPending ? 'Tar bort...' : 'Ta bort'}
          </button>
        </div>
      </form>
    </div>
  )
}
