/**
 * Themed replacement for React Router's default error page (#86).
 */

import { isRouteErrorResponse, useRouteError } from 'react-router-dom';

export function RouteErrorPage() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-8 text-foreground">
      <div role="alert" className="max-w-md space-y-4 text-center">
        <h1 className="text-2xl font-semibold">{notFound ? 'Page not found' : 'Something went wrong'}</h1>
        <p className="text-muted-foreground">
          {notFound
            ? 'This page does not exist.'
            : 'This page hit an unexpected error. Reloading usually fixes it.'}
        </p>
        <div className="flex justify-center gap-3 pt-2">
          {!notFound && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-transform duration-150 ease-out hover:bg-primary/90 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Reload page
            </button>
          )}
          <a
            href="/"
            className="rounded-md border border-border px-4 py-2 text-sm font-medium transition-transform duration-150 ease-out hover:bg-muted active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Go to dashboard
          </a>
        </div>
      </div>
    </main>
  );
}
