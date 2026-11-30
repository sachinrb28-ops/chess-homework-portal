# Brilliance Chess Academy — Chessmate Homework Portal

A role-based chess homework portal built with Next.js 16, React 19 and Supabase.

## Live application
https://chess-homework-portal.vercel.app

## Current capabilities
- Supabase email/password authentication
- Roles: admin, coach, student and parent
- Admin roster management: role assignment, coach assignment and parent linking
- Coach dashboard limited to students assigned to that coach
- Homework creation for one or multiple students with instructions, due date and optional FEN chess position
- Student text answers and private PDF/image attachments (10 MB maximum)
- Coach/admin submission review with written feedback and a score from 0–100
- Parent view of linked students' homework and feedback
- Responsive dashboard for desktop and mobile

## Architecture
- Next.js App Router and TypeScript
- Supabase Auth and Postgres
- Row Level Security on application tables
- Private Supabase Storage bucket: `homework-submissions`
- Vercel Git deployments from the `main` branch (Node.js 22)

## Local development
1. Install dependencies: `npm install`
2. Create `.env.local` with:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or the Supabase publishable key if the client is configured for it)
3. Run `npm run dev`
4. Open `http://localhost:3000`

Never put a Supabase service-role or secret key in a `NEXT_PUBLIC_*` variable or browser code.

## Account setup
1. Users register from the sign-up screen.
2. New profiles are created with the default `student` role.
3. An existing admin changes roles and links coaches/parents in the roster panel.
4. Coaches can assign work only to students linked to their coach profile.
5. Parents see homework for students whose profile links to their parent account.

The first administrator must be promoted through a trusted database/admin setup process. Do not let users choose their own role during public sign-up.

## Storage
The `homework-submissions` bucket is private. Objects are stored under the submitting student's user ID and are read through short-lived signed URLs. Accepted file types: PDF, JPEG, PNG and WebP. Maximum size: 10 MB.

## Production security checklist
- Enable Supabase leaked-password protection.
- Keep email confirmation settings aligned with the sign-up instructions shown in the UI.
- Keep RLS enabled and review policies after schema changes.
- Test all four roles using separate accounts before onboarding families.
- Configure a custom domain and review Vercel/Supabase production settings.
- Set backups and an operational process for account recovery.

## Important limitations / next development areas
- Admin roster is currently managed by changing roles and relationships for self-registered accounts; bulk import and admin-issued invitations are not yet implemented.
- Chess positions are displayed as static FEN boards; move entry and interactive analysis are not implemented.
- Each submission currently supports one attachment.
- Automated notifications, class/batch scheduling and attendance are not yet implemented.
