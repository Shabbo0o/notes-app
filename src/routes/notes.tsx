import * as React from 'react'
import { Link, Outlet, createFileRoute } from '@tanstack/react-router'
import {
    useMutation,
    useQueryClient,
    useSuspenseQuery,
} from '@tanstack/react-query'
import {
    notesListQueryOptions,
    notesKeys,
    type Note,
    invalidateNotes,
} from '../utils/notes'
import { createNote } from '../api/notes'

export const Route = createFileRoute('/notes')({
    loader: ({ context }) =>
        context.queryClient.ensureQueryData(notesListQueryOptions()),
    component: NotesPage,
})

function formatDate(value: string) {
    if (!value) return ''
    const d = new Date(value)
    if (Number.isNaN(d.getTime())) return ''
    return d.toLocaleString()
}

function NotesPage() {
    const queryClient = useQueryClient()
    const { data: notes } = useSuspenseQuery(notesListQueryOptions())

    const [title, setTitle] = React.useState('')
    const [content, setContent] = React.useState('')
    const [error, setError] = React.useState<string | null>(null)

    const createNoteMutation = useMutation({
        mutationFn: (values: { title: string; content?: string }) =>
        createNote({ data: values }),
        // Optimistic create
        onMutate: async (values) => {
            setError(null)

            await queryClient.cancelQueries({ queryKey: notesKeys.all })

            const previousNotes = queryClient.getQueryData<Note[]>(notesKeys.all) ?? []

            const tempId = -Date.now()

            const optimisticNote: Note = {
                id: tempId,
                title: values.title.trim(),
                content: values.content ?? '',
                createdAt: new Date().toISOString(),
            }

            queryClient.setQueryData<Note[]>(notesKeys.all, (old) => [
                optimisticNote,
                ...(old ?? []),
            ])

            setTitle('')
            setContent('')

            return { previousNotes }
        },
        onError: (err, _values, context) => {
            console.error(err)
            if (context?.previousNotes) {
                queryClient.setQueryData(notesKeys.all, context.previousNotes)
            }
            setError('Kunde inte spara noten. Försök igen.')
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

        createNoteMutation.mutate({
            title: title.trim(),
            content: content.trim() || undefined,
        })
    }

    return (
        <div className="p-4 space-y-4">
            <header>
                <h1 className="text-2xl font-bold mb-2">Mina Notes (Drizzle + MySQL)</h1>
                <p className="text-sm text-gray-600">
                Lista + skapa nya notes. Data sparas i en MySQL-databas via Drizzle ORM.
                </p>
            </header>

            <section>
                <h2 className="font-semibold mb-2">Skapa ny note</h2>
                <form onSubmit={handleSubmit} className="space-y-2 max-w-md">
                    <div>
                        <label className="block text-sm font-medium mb-1" htmlFor="title">
                        Titel
                        </label>
                        <input
                        id="title"
                        className="border rounded px-2 py-1 w-full"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        disabled={createNoteMutation.isPending}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1" htmlFor="content">
                        Text
                        </label>
                        <textarea
                        id="content"
                        className="border rounded px-2 py-1 w-full min-h-[80px]"
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        disabled={createNoteMutation.isPending}
                        />
                    </div>

                    {error && <p className="text-sm text-red-600">{error}</p>}

                    <button
                        type="submit"
                        disabled={createNoteMutation.isPending || !title.trim()}
                        className="px-3 py-1 rounded bg-blue-600 text-white disabled:opacity-50"
                    >
                        {createNoteMutation.isPending ? 'Sparar...' : 'Spara'}
                    </button>
                </form>
            </section>

            <section>
                <h2 className="font-semibold mb-2">Alla notes</h2>
                {notes.length === 0 ? (
                <p className="text-sm text-gray-600">Inga notes ännu.</p>
                ) : (
                <ul className="space-y-2">
                    {notes.map((note: Note) => (
                    <li
                        key={note.id}
                        className="border rounded px-3 py-2 flex items-center justify-between gap-4"
                    >
                        <div className="flex-1 min-w-0">
                            <Link
                                to="/notes/$id"
                                params={{ id: note.id.toString() }}
                                className="font-medium text-blue-700 hover:underline block truncate"
                            >
                                {note.title}
                            </Link>
                            {note.content && (
                                <p className="text-xs text-gray-600 line-clamp-1">
                                {note.content}
                                </p>
                            )}
                        </div>
                        <div className="text-right text-xs text-gray-500">
                            <div>{formatDate(note.createdAt)}</div>
                            <div>id: {note.id.toString()}</div>
                        </div>
                    </li>
                    ))}
                </ul>
                )}
            </section>

            <Outlet />
        </div>
    )
}
