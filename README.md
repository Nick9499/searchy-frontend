# Searchy Frontend 🔍

A modern, high-performance web interface for the **Searchy** intelligent search and document platform. Built with **React 19**, **Vite**, **TypeScript**, **Tailwind CSS**, and **shadcn/ui** styled with the custom **Cyan brand color scheme**.

---

## 🚀 Tech Stack

- **Framework**: [React 19](https://react.dev) + [TypeScript](https://www.typescriptlang.org/)
- **Build Tool**: [Vite 6](https://vitejs.dev/)
- **Runtime**: Tested and optimized for **Node.js v24**
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) with custom `@keyframes` and `@tailwindcss/animate`
- **UI System**: [shadcn/ui](https://ui.shadcn.com/) tokens configured with **Cyan** brand identity:
  - Cyan Primary: `hsl(189 94% 43%)`
  - Dark mode and light mode glassmorphism
  - Radix UI primitives (`@radix-ui/react-*`)
  - Icons: [Lucide React](https://lucide.dev)
  - Notifications: [Sonner](https://sonner.emilkowal.ski/)

---

## ⚡ Features & Backend Integration

Fully integrated with the **Searchy Backend** (`origin/master`):

| Endpoint | Method | Frontend Feature |
| :--- | :--- | :--- |
| `/api/users/signup` | `POST` | Account creation with input validation |
| `/api/users/verify-otp` | `POST` | 6-digit OTP code verification for Email, Reset Password, and Login |
| `/api/users/resend-otp` | `POST` | Resend OTP with 60-second cooldown timer |
| `/api/users/login` | `POST` | Password login, unverified account (403) handling & 30-day periodic check |
| `/api/users/forgot-password` | `POST` | Password recovery code delivery |
| `/api/users/reset-password` | `POST` | Password reset with OTP code verification |
| `/api/users/google` | `POST` | Google OAuth authentication handler |
| `/api/users/me` | `GET` | Authenticated profile retrieval (`Bearer <token>`) |
| `/api/users/me` | `PATCH` | Update user name and email |
| `/api/users/me` | `DELETE` | Permanently delete account with confirmation modal |
| `/health` | `GET` | Real-time backend status indicator pill in the UI |

### Additional Highlights
- **Omnibox Search Interface**: Fast keyword and semantic search experience with category filters (Documents, Code, Notes) and `⌘K` / `Ctrl+K` keyboard shortcut.
- **Document Explorer Preview**: Visual metrics for storage utilization, query latency, and drop-to-index zone.
- **Standalone / Demo Mode**: Explore and test the UI even when the backend is offline.
- **Automatic Vite Proxy**: Pre-configured proxy in `vite.config.ts` forward `/api` requests to `http://localhost:3000` to avoid CORS issues.

---

## 🛠️ Getting Started

### 1. Requirements
- Node.js **>= 20** (tested on **Node.js v24.20.0**)
- npm **>= 10**

### 2. Install Dependencies
```bash
npm install
```

### 3. Run Development Server
```bash
npm run dev
```
The app will be available at `http://localhost:5173`.

### 4. Build for Production
```bash
npm run build
```

---

## 🎨 Brand Palette (Cyan)

```css
/* Light mode */
--primary: 189 94% 43%;
--ring: 189 94% 43%;

/* Dark mode */
--primary: 189 94% 45%;
--ring: 189 94% 45%;
```
