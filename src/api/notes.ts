import { createServerFn } from '@tanstack/react-start'
import { notFound } from '@tanstack/react-router'
import { InferSelectModel, InferInsertModel, desc, eq } from 'drizzle-orm'
import { db } from '../db'
import { notes } from '../db/schema'

type NoteRow = InferSelectModel<typeof notes>
type NewNoteRow = InferInsertModel<typeof notes>

export type Note = {
  id: number
  title: string
  content: string | null
  createdAt: string
}

function mapRow(row: NoteRow): Note {
  return {
    id: row.id,
    title: row.title,
    content: row.content ?? '',
    createdAt: row.createdAt ? row.createdAt.toISOString() : '',
  }
}

// --- Server functions (CRUD) ---

export const getNotes = createServerFn({ method: 'GET' }).handler(async () => {
  const rows = await db.select().from(notes).orderBy(desc(notes.createdAt))
  return rows.map(mapRow)
})

export const getNoteById = createServerFn({ method: 'GET' })
  .inputValidator((data: { id: number }) => data)
  .handler(async ({ data }) => {
    const [row] = await db
      .select()
      .from(notes)
      .where(eq(notes.id, data.id))
      .limit(1)

    if (!row) {
      throw notFound()
    }

    return mapRow(row)
  })

export const createNote = createServerFn({ method: 'POST' })
  .inputValidator((data: { title: string; content?: string }) => data)
  .handler(async ({ data }) => {
    const values: NewNoteRow = {
      title: data.title.trim(),
      content: data.content ?? '',
    }

    await db.insert(notes).values(values)

    const [row] = await db
      .select()
      .from(notes)
      .orderBy(desc(notes.createdAt))
      .limit(1)

    return row ? mapRow(row) : null
  })

export const updateNote = createServerFn({ method: 'POST' })
  .inputValidator((data: { id: number; title: string; content?: string }) => data)
  .handler(async ({ data }) => {
    const [existing] = await db
      .select()
      .from(notes)
      .where(eq(notes.id, data.id))
      .limit(1)

    if (!existing) {
      throw notFound()
    }

    const values: Partial<NewNoteRow> = {
      title: data.title.trim(),
      content: data.content ?? '',
    }

    await db.update(notes).set(values).where(eq(notes.id, data.id))

    const [updated] = await db
      .select()
      .from(notes)
      .where(eq(notes.id, data.id))
      .limit(1)

    if (!updated) {
      throw notFound()
    }

    return mapRow(updated)
  })

export const deleteNote = createServerFn({ method: 'POST' })
  .inputValidator((data: { id: number }) => data)
  .handler(async ({ data }) => {
    await db.delete(notes).where(eq(notes.id, data.id))

    return { success: true }
  })
