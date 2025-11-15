# Notes App – TanStack Start + Drizzle + MySQL

A fullstack **Notes App** built as a workshop project using:

- [TanStack Start](https://tanstack.com/start)
- [TanStack Router](https://tanstack.com/router)
- [TanStack Query](https://tanstack.com/query)
- [Drizzle ORM](https://orm.drizzle.team/)
- MySQL

The app started from the official TanStack Start + React Query example and was extended to:

- Replace file-based storage (`notes.json`) with a real **MySQL database** via Drizzle ORM
- Implement **server functions** for CRUD operations
- Use **SSR + Query cache hydration** to load notes
- Use **optimistic updates** for a fast and responsive UI

---

## Features

- ✅ Create new notes
- ✅ List all notes on `/notes`
- ✅ View note details on `/notes/:id`
- ✅ Edit existing notes (optimistic update)
- ✅ Delete notes (optimistic delete)
- ✅ Notes stored in MySQL using Drizzle ORM
- ✅ `createdAt` timestamp stored and displayed in the UI
- ✅ Query cache hydration via TanStack Start loader + React Query

Each note has:

- `id` – auto-increment primary key
- `title` – required string
- `content` – optional text
- `createdAt` – timestamp with default `NOW()` (set by Drizzle/MySQL)

---

## Tech Stack

- **Frontend / SSR**
  - React
  - TanStack Start
  - TanStack Router
  - TanStack Query

- **Backend / Data**
  - Drizzle ORM (`drizzle-orm`)
  - MySQL (`mysql2`)
  - Server functions via `createServerFn` (TanStack Start)

---

## Project Structure (relevant parts)

```txt
src/
  api/
    notes.ts        # Server functions (CRUD) using Drizzle + MySQL
  db/
    schema.ts       # Drizzle schema for `notes` table
    index.ts        # Drizzle DB client
  routes/
    notes.tsx       # /notes (list + create + <Outlet /> for child route)
    notes.$id.tsx   # /notes/$id (detail + edit + delete)
  utils/
    notes.ts        # queryOptions, query keys, helpers for React Query

drizzle.config.ts   # Drizzle Kit configuration
```

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

Make sure you also have:

```bash
npm install drizzle-orm mysql2 dotenv
npm install -D drizzle-kit tsx
```

---

### 2. MySQL setup

Create a database (e.g. via MySQL Workbench):

```sql
CREATE DATABASE notes_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

---

### 3. Environment variables

Create a `.env` file in the project root:

```env
DATABASE_URL="mysql://USERNAME:PASSWORD@localhost:3306/notes_db"
```

Example with a dedicated user:

```env
DATABASE_URL="mysql://notes_user:your_password_here@localhost:3306/notes_db"
```

---

### 4. Drizzle config & migrations

`drizzle.config.ts`:

```ts
import "dotenv/config";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "mysql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
```

In development, you can simply push the schema:

```bash
npx drizzle-kit push
```

This will create the `notes` table based on `src/db/schema.ts`.

---

### 5. Run the app

```bash
npm run dev
```

Then open:

- `http://localhost:5173/notes` – notes list + create form
- Click on any note title to go to `/notes/:id` – detail page with edit + delete

---

## Notes on Optimistic Updates

The app uses **optimistic updates** for:

- Creating a note on `/notes`:
  - A temporary note with a negative `id` is added to the cache immediately.
  - If the server call fails, the previous list is restored (rollback).

- Updating a note on `/notes/:id`:
  - The note is updated in both the **detail** and **list** caches immediately.
  - On error, both caches are restored from the previous state.

- Deleting a note:
  - The note is removed from the list cache immediately.
  - If delete fails, the note is put back into the cache (rollback).

This provides a very fast UI while still keeping the client state in sync with the backend.

---
