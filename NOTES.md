The notes feature relies on Postgres RLS as the tenant boundary.
The `notes` policies check `memberships` with `auth.uid()`, so users can select and insert notes only for groups they belong to.
The insert policy also requires `author_id = auth.uid()` to prevent one member from creating a note as another user.
The API route intentionally does not filter by tenant in application code; it forwards the caller's bearer token through the existing Supabase client helper and lets RLS decide.
For validation, `POST /api/notes` uses `zod` to require UUIDs and non-empty note bodies before attempting the insert.
I used AI to inspect the repository, map the Supabase/RLS boundary, set up the local Docker Supabase environment, and draft the migration, API route, and tests.
I verified the behavior with the provided database harness by running queries as seeded users under the `authenticated` role.
I also added a small local UI tester that uses a development-only token helper so the browser exercises the same RLS-protected API route.
