import { useState } from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Outlet,
  Route,
  Routes,
} from "react-router";
import { errorMessage } from "./api";
import { AuthProvider, useAuth } from "./auth/AuthContext";
import { LoginForm } from "./auth/LoginForm";
import { RequireAuth } from "./auth/RequireAuth";
import { BookList } from "./books/BookList";
import { BookDetail } from "./books/BookDetail";
import { BookForm } from "./books/BookForm";
import { secondaryButton } from "./ui";

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginForm />} />
      <Route element={<RequireAuth />}>
        <Route element={<Shell />}>
          <Route path="/books" element={<BookList />} />
          <Route path="/books/new" element={<BookForm />} />
          <Route path="/books/:id/edit" element={<BookForm />} />
          <Route path="/books/:id" element={<BookDetail />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/books" replace />} />
    </Routes>
  );
}

function Shell() {
  const { user, logout } = useAuth();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between p-4">
          <Link to="/books" className="text-lg font-semibold">
            My Library
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <span>{user?.username}</span>
            <button
              type="button"
              className={secondaryButton}
              onClick={() =>
                logout().catch((err) => setError(errorMessage(err)))
              }
            >
              Log out
            </button>
          </div>
        </div>
        {error && (
          <p
            role="alert"
            className="mx-auto max-w-4xl px-4 pb-2 text-sm text-red-700"
          >
            {error}
          </p>
        )}
      </header>
      <main className="mx-auto max-w-4xl p-4">
        <Outlet />
      </main>
    </div>
  );
}
