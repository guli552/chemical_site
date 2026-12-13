# ChemLab – Chemistry Learning Platform (8th grade, Turkmenistan)

Foundation only: login/registration, student and admin dashboards, category management,
analytics, 3 languages (TK / RU / EN), light/dark themes. **No chemistry content is included** –
the database is already prepared for topics, tasks, quizzes and results.

Stack: React + Vite + TypeScript + Tailwind · Node.js + Express + TypeScript · **PostgreSQL only** (`pg`).

## 1. Requirements
- Node.js 18+ (https://nodejs.org)
- PostgreSQL 14+ installed locally, running on port 5432

## 2. Install
```bash
cd chemistry-learning-platform
copy .env.example .env        # Windows   (Linux/macOS: cp .env.example .env)
npm run install:all
```
Open `.env` and check `DB_PASSWORD` = the password of your PostgreSQL user `postgres`.

## 3. Database (create + migrate + admin account, one command)
```bash
npm run db:setup
```
This runs three safe, repeatable steps (you can also run them one by one):
| Command | What it does |
|---|---|
| `npm run db:create --prefix server` | creates database `chemistry_learning` if missing |
| `npm run db:migrate` | applies SQL files from `server/src/migrations` once |
| `npm run db:seed` | creates the admin account **once** (never duplicated, never overwritten) |

Manual alternative in psql: `CREATE DATABASE chemistry_learning;` then run `npm run db:migrate`.

## 4. Start
```bash
npm run dev
```
- Website: http://localhost:5173
- API: http://localhost:4000 (health check: http://localhost:4000/api/health)

For classroom use on the same Wi-Fi: run `npm run dev --prefix client -- --host`, set
`CLIENT_ORIGIN=http://<your-pc-ip>:5173` in `.env`, restart, and open that address on student devices.

## 5. Log in as the teacher (admin)
Username `admin_him` · Password `123123123` → change the password in **Profile** after the first login.

## 6. Students
Students click **Sign up** on the login page, fill the form and land on their dashboard.
Registration always creates the `STUDENT` role – there is no way to register as admin.

## 7. Quick test checklist
1. Sign in as admin → dashboard shows zeros (real DB numbers).
2. **Categories → New category**: fill all 3 languages, upload an image, tick *Published*, save.
3. Sign out, register a student → the category appears; open it (empty topics state).
4. Back as admin → **Students**: search, open the student, edit, deactivate (they are signed out at once), delete.
5. Switch language (TK/RU/EN) and theme – reload the page, the choice is kept.
6. Try opening `/admin` as a student – you are redirected; calling `/api/admin/*` returns 403.

## Project structure
```
client/src  components, pages (+pages/admin), layouts, contexts, hooks, services, i18n, locales/{tk,ru,en}, types
server/src  config, routes, middleware, services, database (migrate/createDb), migrations (*.sql), seeds
```
Database: `users, sessions, user_preferences, categories, category_translations, activity_logs` (001) and the empty
future tables `topics, topic_translations, explanations, educational_materials, tasks, quizzes, quiz_questions,
quiz_answers, student_submissions, student_progress` (002). Add new changes as `003_*.sql`.

## Security notes
bcrypt (cost 12, `bcryptjs`) · random session token in an HTTP-only cookie, only its SHA-256 hash is stored · role checked on the
server for every request · zod validation · parameterised SQL only · helmet · rate limit on login/register (failed attempts) ·
uploads limited to 2 MB images. For internet deployment use HTTPS and set `COOKIE_SECURE=true`, `NODE_ENV=production`,
then `npm run build --prefix client`; the server serves `client/dist` automatically.

## 8. Topic management (admin)

Topics live under categories and support **TK / RU / EN** translations (one topic row + `topic_translations`).

1. Sign in as admin → **Topics** in the sidebar (or open a category → book icon).
2. **New topic**: choose category, fill title + short description in all three languages, publish if ready.
3. Reorder with the up/down arrows (order is per category).
4. Publish / hide, edit, or delete. If the topic already has explanations, materials, tasks or quizzes, deletion asks for an extra confirmation and removes related rows via `ON DELETE CASCADE`.
5. Students only see **published** topics inside **published** categories on the category detail page.

No sample Chemistry lesson text is shipped – the tables for explanations, materials, tasks and quizzes are ready for later content.

Database: topics were introduced in migration `002_future_content.sql`. After pull, run `npm run db:migrate` if that migration is not applied yet.
