Notes App – Drizzle + MySQL version

Files in this folder are meant to be copied into your existing TanStack Start notes app.

New / updated files:
- drizzle.config.ts
- src/db/schema.ts
- src/db/index.ts
- src/api/notes.ts
- src/utils/notes.ts
- src/routes/notes.tsx
- src/routes/notes_.$id.tsx

Remember to install dependencies:
  npm install drizzle-orm mysql2 dotenv
  npm install -D drizzle-kit tsx

Set DATABASE_URL in a .env file, for example:
  DATABASE_URL="mysql://user:password@localhost:3306/notes_db"

Then run:
  npx drizzle-kit push

And finally:
  npm run dev
