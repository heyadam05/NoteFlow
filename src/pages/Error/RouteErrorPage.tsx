import { FiAlertTriangle, FiHome, FiRefreshCw } from 'react-icons/fi';
import { Link, isRouteErrorResponse, useRouteError } from 'react-router-dom';
import './RouteErrorPage.css';

export function RouteErrorPage() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? error.statusText || 'The requested page could not be loaded.'
    : error instanceof Error
      ? error.message
      : 'An unexpected application error occurred.';

  return (
    <main className="route-error">
      <FiAlertTriangle />
      <h1>Something went wrong</h1>
      <p>{message}</p>
      <div>
        <button className="primary-button" onClick={() => window.location.reload()}>
          <FiRefreshCw /> Try again
        </button>
        <Link className="secondary-button" to="/">
          <FiHome /> Go to notes
        </Link>
      </div>
    </main>
  );
}
