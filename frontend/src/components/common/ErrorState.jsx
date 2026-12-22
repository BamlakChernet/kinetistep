import { AlertTriangle, RefreshCw, WifiOff, SearchX, ServerCrash } from 'lucide-react';
import Button from './Button';
import './ErrorState.css';

const kindMeta = {
  network:      { icon: WifiOff,      title: 'Connection problem',    hint: 'Check that the backend server is running, then retry.' },
  not_found:    { icon: SearchX,      title: 'No data yet',           hint: 'The tile has not uploaded any readings for this request.' },
  validation:   { icon: AlertTriangle, title: 'Invalid request',       hint: 'A request parameter was rejected. Adjust the selection and retry.' },
  server:       { icon: ServerCrash,  title: 'Server error',          hint: 'The backend reported a problem. Retry in a moment.' },
  unauthorized: { icon: AlertTriangle, title: 'Session expired',       hint: 'Your session has expired. Please sign in again.' },
  forbidden:    { icon: AlertTriangle, title: 'Access denied',         hint: 'You do not have permission to access this resource.' },
};

const ErrorState = ({ error, onRetry, compact = false }) => {
  const kind = error?.kind || 'network';
  const meta = kindMeta[kind] || kindMeta.server;
  const Icon = meta.icon;

  const body = (
    <div className="error-state-body">
      <span className="error-state-icon"><Icon size={compact ? 22 : 34} /></span>
      <div>
        <p className="error-state-title">{error?.kind ? meta.title : 'Something went wrong'}</p>
        <p className="error-state-hint">{error?.message || meta.hint}</p>
      </div>
      {onRetry && (
        <Button variant="ghost" size="sm" icon={RefreshCw} onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );

  if (compact) return <div className="error-state error-state-compact">{body}</div>;
  return <div className="error-state">{body}</div>;
};

export default ErrorState;
