# Global Education Network — Frontend

React + TypeScript + Vite frontend for the Global Education Network platform: email login (magic link → password), forgot/reset password, a "My account" page with invoice settings, and an admin panel for managing registrations. The API contract is documented in [`frontend-guide.md`](frontend-guide.md).

## Tech Stack

- **React 19** with TypeScript
- **Vite** — build tool
- **React Router 7** — client-side routing
- **Tailwind CSS 4** — utility-first styling (light + dark themes, semantic tokens in `src/index.css`)
- **Motion** — spring animations, drag-to-dismiss panels
- **Sonner** — toasts
- **Lucide React** — icons

## Getting Started

```bash
npm install
npm run dev
```

The dev server runs at `http://localhost:5173`.

## Environment Variables

Create a `.env` file in the project root:

```
VITE_API_URL=http://localhost:8000
```

## Project Structure

```
src/
  api/
    client.ts               — apiFetch (single-flight token refresh), logOut (ends the session server-side), endpoint functions
    errors.ts               — ApiError, parses string and 422 list `detail`
    types.ts                — API types and config options
    warmup.ts               — wakes the backend (Render free plan sleeps) on page load and on return to an idle tab
  context/
    CurrentUser.tsx         — loads /api/user/me once, shared via useCurrentUser
  lib/
    motion.ts               — spring presets, momentum projection
    overlay.ts              — scroll lock + Escape handling for overlays
    navigation.ts           — sidebar pages per mode (user / admin): add new pages here
    theme.ts                — light/dark theme (follows the OS until flipped, remembered)
  components/
    ui.tsx                  — Button, fields, Switch, SegmentedControl, Message, Skeleton…
    AuthLayout.tsx          — centered auth layout, animated step swaps, "Check your email"
    AppShell.tsx            — sidebar (drawer on phones) + page outlet for signed-in views
    Sidebar.tsx             — brand, "View as User | Admin" switch, page list, user + theme switch
    Page.tsx                — shared page layout: title, subtitle, actions
    Brand.tsx               — logo mark and name
    ThemeToggle.tsx         — sun/moon switch
    ThemedToaster.tsx       — Sonner, following the theme
    ProtectedRoute.tsx      — requires a token
    AdminRoute.tsx          — requires role "admin"
    PersonalInfo.tsx        — read-only profile rows
    InvoiceSettingsForm.tsx — shared by My Account and the admin panel
    RegistrationPanel.tsx   — admin slide-over / bottom sheet: Details, Invoice settings, Account
    Overlay.tsx             — confirm dialog
  pages/
    LoginPage.tsx           — email → magic link sent / password
    AuthCallback.tsx        — email-link landing: first password or new password
    ForgotPasswordPage.tsx  — request a reset link
    MyAccount.tsx           — profile + own invoice settings
    AdminPanel.tsx          — registrations list with search and filters
  App.tsx                   — routes (forwards email-link hashes to /auth/callback)
  main.tsx                  — entry point, starts the backend warm-up, MotionConfig, Toaster
```

## Routes

| Path | Description |
|---|---|
| `/login` | Email → "check your email" (first time) or password (returning user) |
| `/auth/callback` | Email-link landing: set first password, or choose a new one (`type=recovery`) |
| `/forgot-password` | Request a password reset link |
| `/` | Redirects to the first page of the last-used mode |
| `/account` | My Account: profile and invoice settings (signed in) |
| `/admin/registrations` | Registrations: search, filter, edit details, invoice settings, create account / set password, deactivate / reactivate (admins) |

## Scripts

- `npm run dev` — start dev server
- `npm run build` — production build
- `npm run preview` — preview production build
- `npm run lint` — run ESLint
