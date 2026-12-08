# Frontend Implementation Guide — Global Education Network

Build the authentication and user dashboard for Global Education Network. The backend manages all Supabase auth — the frontend only makes HTTP calls and handles token storage. **No Supabase SDK needed.**

---

## Tech Stack

| Tool | Purpose |
|---|---|
| **React 18+** | UI framework |
| **TypeScript** | Type safety |
| **Vite** | Build tool |
| **React Router v6** | Client-side routing |
| **Tailwind CSS** | Styling |
| **Lucide React** | Icons |

### Project Setup

```bash
npm create vite@latest gen-frontend -- --template react-ts
cd gen-frontend
npm install react-router-dom
npm install -D tailwindcss @tailwindcss/vite
npm install lucide-react
```

### Environment Variable

```
VITE_API_URL=http://localhost:8000
```

---

## Design System

Dark theme matching the existing Global Education Network site. Modern, clean, minimal.

### Color Palette (Tailwind config)

```js
// tailwind.config.js — extend colors
colors: {
  bg: {
    primary: '#0a0f1a',    // page background — deep navy
    surface: '#111827',     // cards, inputs, elevated surfaces
    hover: '#1a2332',       // surface hover/active state
  },
  border: {
    DEFAULT: '#1e293b',     // input borders, dividers
    focus: '#3b82f6',       // input focus ring
  },
  accent: {
    DEFAULT: '#3b82f6',     // primary buttons, links, active states
    hover: '#2563eb',       // button hover
    light: '#60a5fa',       // branding text, secondary links
  },
  text: {
    primary: '#ffffff',     // headings, primary content
    secondary: '#94a3b8',   // descriptions, labels, muted text
    placeholder: '#64748b', // input placeholders
  },
  status: {
    error: '#ef4444',       // errors, required asterisks
    success: '#22c55e',     // success messages
  },
}
```

### Typography

- **Font**: `Inter` (import from Google Fonts) with `font-sans` fallback
- **Branding**: `GLOBAL EDUCATION NETWORK` — uppercase, `tracking-[0.2em]`, `text-accent-light`, `text-sm`
- **Page title**: `text-3xl` or `text-4xl`, `font-bold`, `text-white`
- **Subtitle**: `text-base`, `text-text-secondary`
- **Form labels**: `text-sm`, `text-white`, `font-medium`
- **Body text**: `text-text-secondary` for secondary, `text-white` for primary

### Component Specs

**Buttons:**
```
Primary:    bg-accent hover:bg-accent-hover text-white font-medium
            py-3 px-6 rounded-lg w-full
            transition-colors duration-200
            Add subtle glow on hover: shadow-lg shadow-accent/20

Secondary:  bg-transparent border border-border text-white
            py-3 px-6 rounded-lg
            hover:bg-bg-hover transition-colors duration-200

Disabled:   opacity-50 cursor-not-allowed
```

**Input fields:**
```
bg-bg-surface border border-border rounded-lg
py-3 px-4 w-full text-white placeholder:text-text-placeholder
focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus
transition-colors duration-200
```

**Cards:**
```
bg-bg-surface border border-border rounded-xl p-6
Optional: hover:border-border-focus transition-colors for interactive cards
```

**Error messages:**
```
text-status-error text-sm mt-1
Optionally with an AlertCircle icon from Lucide
```

**Success messages:**
```
text-status-success text-sm
With a CheckCircle icon from Lucide
```

**Loading states:**
```
Use a simple spinner (animate-spin on a Loader2 icon from Lucide)
Show on buttons during API calls: replace button text with spinner
Disable button while loading
```

### Layout

- Page background: `bg-bg-primary min-h-screen`
- Auth pages (login, callback): centered vertically and horizontally, max-width `28rem` (448px)
- App shell: top navbar + content area, content max-width `56rem` (896px), centered
- Spacing: `space-y-6` between form fields, `space-y-4` within sections
- All transitions smooth: `transition-all duration-200`

### Navbar

```
Fixed top, full width, bg-bg-primary border-b border-border
Left:  "Global Education Network" — text-white font-semibold text-lg
Right: User name + Logout button (text link style, text-text-secondary hover:text-white)
Height: h-16
Content below navbar gets pt-16
```

### Animations & Polish

- Smooth state transitions on the login page (fade between email → magic link message → password)
- Button loading spinners during API calls
- Input focus rings with accent color
- Subtle hover effects on cards and buttons
- Toast or inline error messages (not browser alerts)

---

## API Client Setup

Create a central API client module. All requests go through this.

### Base Configuration

```typescript
const API_URL = import.meta.env.VITE_API_URL

// Token helpers
function getAccessToken(): string | null {
  return localStorage.getItem("access_token")
}
function getRefreshToken(): string | null {
  return localStorage.getItem("refresh_token")
}
function setTokens(access: string, refresh: string) {
  localStorage.setItem("access_token", access)
  localStorage.setItem("refresh_token", refresh)
}
function clearTokens() {
  localStorage.removeItem("access_token")
  localStorage.removeItem("refresh_token")
}
```

### Authenticated Fetch with Auto-Refresh

```typescript
async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const headers = new Headers(options.headers)
  headers.set("Content-Type", "application/json")

  const token = getAccessToken()
  if (token) {
    headers.set("Authorization", `Bearer ${token}`)
  }

  let response = await fetch(`${API_URL}${path}`, { ...options, headers })

  // Auto-refresh on 401
  if (response.status === 401 && getRefreshToken()) {
    const refreshRes = await fetch(`${API_URL}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: getRefreshToken() }),
    })

    if (refreshRes.ok) {
      const data = await refreshRes.json()
      setTokens(data.access_token, data.refresh_token)
      headers.set("Authorization", `Bearer ${data.access_token}`)
      response = await fetch(`${API_URL}${path}`, { ...options, headers })
    } else {
      clearTokens()
      window.location.href = "/login"
    }
  }

  return response
}
```

---

## Backend Endpoints Reference

### Auth (no token required)

**POST /api/auth/login** — Start login flow
```
Request:  { "email": "user@example.com" }
Response: { "action": "check_email" }          — first-time user, magic link sent
          { "action": "password_required" }     — returning user
Error:    404 { "detail": "No registration found for this email" }
```

**POST /api/auth/login** — Password login (returning user)
```
Request:  { "email": "user@example.com", "password": "secret123" }
Response: { "access_token": "...", "refresh_token": "...", "token_type": "bearer" }
Error:    401 { "detail": "Invalid email or password" }
```

**POST /api/auth/setup-password** — Set password after magic link (Bearer required: token from URL hash)
```
Request:  { "password": "secret123" }
Headers:  Authorization: Bearer <access_token from magic link hash>
Response: { "access_token": "...", "refresh_token": "...", "token_type": "bearer" }
Error:    401 { "detail": "..." }
          409 { "detail": "Account already set up" }
```

**POST /api/auth/refresh** — Refresh tokens
```
Request:  { "refresh_token": "..." }
Response: { "access_token": "...", "refresh_token": "...", "token_type": "bearer" }
Error:    401 { "detail": "Invalid or expired refresh token" }
```

### User (Bearer token required)

**GET /api/user/me** — Current user profile
```
Response: { "id": "uuid", "email": "user@example.com", "name": "John Doe", "role": "user" }
Error:    401 — try refresh
          403 { "detail": "User not found" } — no internal User row, redirect to /login
```

**GET /api/user/config** — User preferences (key-value)
```
Response: { "theme": "dark", "language": "en" }    // or empty {}
```

**PUT /api/user/config** — Update preferences
```
Request:  { "theme": "light", "language": "no" }   // set value to null to clear it (key remains with null value)
Response: { "theme": "light", "language": "no" }    // full updated config
```

### Error Format

All errors return:
```json
{ "detail": "Human-readable error message" }
```

| Status | Meaning |
|---|---|
| 400 | Supabase auth error (OTP send failure, admin update failure) |
| 401 | Bad credentials or expired token |
| 403 | User not found in system (no User row) |
| 404 | No registration for this email |
| 409 | Account already set up (duplicate setup-password) |
| 422 | Validation error (bad email, password < 6 chars) |

---

## Pages to Implement

### 1. `/login` — Login Page

Centered card on dark background. Three states, smooth transitions between them.

**State 1 — Email Input (default):**
- "GLOBAL EDUCATION NETWORK" branding text (uppercase, accent blue, tracked)
- "Welcome Back" heading (large, bold, white)
- "Enter your email to continue" subtitle (secondary text)
- Email input field
- "Continue" button (primary, full-width)
- Error message area below button

**State 2 — Magic Link Sent:**
- Mail icon (Lucide `Mail`) centered, large, accent blue
- "Check your email" heading
- "We've sent a magic link to **{email}**. Click the link to continue." subtitle
- "Back to login" link (text link, accent blue)

**State 3 — Password Input (returning user):**
- "Welcome Back" heading
- Email displayed as read-only text (not editable, secondary color)
- Password input field (type="password")
- "Sign In" button (primary, full-width)
- "Use a different email" link below
- Error message area

### 2. `/auth/callback` — Magic Link Callback

Centered card. Parses tokens from URL hash on mount.

**On mount logic:**
```typescript
const hash = window.location.hash.substring(1)
const params = new URLSearchParams(hash)
const accessToken = params.get("access_token")
const refreshToken = params.get("refresh_token")
```

**If tokens missing:** redirect to `/login`

**If tokens present — show password form:**
- "Set Your Password" heading
- "Choose a password for future logins" subtitle
- Password input (min 6 chars)
- Confirm password input (must match)
- "Set Password" button (primary, full-width)
- On submit: `POST /api/auth/setup-password { password }` with Bearer token from hash
- On success: store the NEW tokens from response (not the hash ones), redirect to `/`
- On 409: redirect to `/login` with message "Account already set up"

### 3. `/` — Dashboard (protected)

App shell with navbar and content area.

**Navbar:**
- Left: "Global Education Network" logo text
- Right: user name (from `/api/user/me`) + "Log out" button

**Content — Personal Info tab:**

Fetch `GET /api/user/me` and `GET /api/user/config` in parallel on mount.

Display in a clean card layout:

```
┌─────────────────────────────────────────────────┐
│  Personal Information                           │
│                                                 │
│  ┌─────────────────────────────────────────┐    │
│  │  👤  Name         John Doe              │    │
│  ├─────────────────────────────────────────┤    │
│  │  ✉   Email        john@example.com      │    │
│  ├─────────────────────────────────────────┤    │
│  │  🔑  Role         User                  │    │
│  └─────────────────────────────────────────┘    │
│                                                 │
│  Preferences                                    │
│                                                 │
│  ┌─────────────────────────────────────────┐    │
│  │  theme       dark                       │    │
│  │  language    en                          │    │
│  └─────────────────────────────────────────┘    │
│  (or "No preferences set" if empty)             │
│                                                 │
└─────────────────────────────────────────────────┘
```

Use Lucide icons (`User`, `Mail`, `Shield`) instead of emojis. Each info row is a horizontal flex with icon + label + value. Use `text-text-secondary` for labels, `text-white` for values.

Show a loading skeleton while data is being fetched.

---

## Route Protection

```typescript
// ProtectedRoute component
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem("access_token")
  if (!token) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}
```

Routes:
```typescript
<Routes>
  <Route path="/login" element={<LoginPage />} />
  <Route path="/auth/callback" element={<AuthCallback />} />
  <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
</Routes>
```

---

## File Structure

```
src/
  api/
    client.ts          — apiFetch, token helpers, auto-refresh logic
  pages/
    LoginPage.tsx      — login form with 3 states
    AuthCallback.tsx   — magic link callback + set password
    Dashboard.tsx      — app shell with navbar + personal info
  components/
    ProtectedRoute.tsx — auth guard wrapper
    Navbar.tsx         — top navigation bar
    PersonalInfo.tsx   — user profile + config display
  App.tsx              — router setup
  main.tsx             — entry point
```

---

## Flow Summary

```
FIRST TIME USER:
  /login
    → enter email
    → POST /api/auth/login { email }
    ← { action: "check_email" }
    → show "Check your email" with mail icon

  User clicks magic link in email →

  /auth/callback#access_token=...&refresh_token=...
    → parse tokens from URL hash
    → show "Set Your Password" form
    → POST /api/auth/setup-password { password }  (Bearer: hash token)
    ← { access_token, refresh_token }
    → store NEW tokens → redirect to /

  /  (dashboard)
    → GET /api/user/me + GET /api/user/config (parallel)
    → render Personal Info tab


RETURNING USER:
  /login
    → enter email
    → POST /api/auth/login { email }
    ← { action: "password_required" }
    → show password field
    → POST /api/auth/login { email, password }
    ← { access_token, refresh_token }
    → store tokens → redirect to /

  /  (dashboard)
    → GET /api/user/me + GET /api/user/config (parallel)
    → render Personal Info tab


UNREGISTERED:
  /login
    → enter email
    → POST /api/auth/login { email }
    ← 404 { detail: "No registration found for this email" }
    → show error inline
```
