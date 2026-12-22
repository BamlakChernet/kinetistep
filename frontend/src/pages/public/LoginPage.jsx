import { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { User, Phone, Lock, Zap, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/Toast';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import './LoginPage.css';

const isMockAuth = import.meta.env.VITE_USE_MOCK_AUTH !== 'false' &&
                   (import.meta.env.VITE_USE_MOCK ?? 'true') !== 'false';

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const { addToast } = useToast();
  const sessionExpired = location.state?.sessionExpired === true;

  const [adminForm, setAdminForm] = useState({ name: '', phone: '' });
  const [adminErrors, setAdminErrors] = useState({});
  const [adminLoading, setAdminLoading] = useState(false);

  const [bizForm, setBizForm] = useState({ phone: '', password: '' });
  const [bizErrors, setBizErrors] = useState({});
  const [bizLoading, setBizLoading] = useState(false);

  const validateAdmin = () => {
    const e = {};
    if (!adminForm.name.trim()) e.name = 'Full name is required.';
    if (!adminForm.phone.trim()) e.phone = 'Phone number is required.';
    else if (!/^\+?[0-9]{9,15}$/.test(adminForm.phone.replace(/\s/g, '')))
      e.phone = 'Enter a valid phone number.';
    return e;
  };

  const handleAdminSubmit = async (evt) => {
    evt.preventDefault();
    const errs = validateAdmin();
    if (Object.keys(errs).length) { setAdminErrors(errs); return; }
    setAdminErrors({});
    setAdminLoading(true);
    try {
      const user = await login({ name: adminForm.name.trim(), phone: adminForm.phone.trim() });
      addToast({ message: `Welcome, ${user.name.split(' ')[0]}!`, type: 'success' });
      navigate('/admin');
    } catch (err) {
      addToast({ message: err.message, type: 'error' });
      setAdminErrors({ phone: err.message });
    } finally {
      setAdminLoading(false);
    }
  };

  const fillAdminDemo = () =>
    setAdminForm({ name: 'Abebe Girma', phone: '+251911000001' });

  const validateBiz = () => {
    const e = {};
    if (!bizForm.phone.trim()) e.phone = 'Phone number is required.';
    if (!bizForm.password) e.password = 'Password is required.';
    return e;
  };

  const handleBizSubmit = async (evt) => {
    evt.preventDefault();
    const errs = validateBiz();
    if (Object.keys(errs).length) { setBizErrors(errs); return; }
    setBizErrors({});
    setBizLoading(true);
    try {
      const user = await login({ phone: bizForm.phone.trim(), password: bizForm.password });
      addToast({ message: `Welcome, ${user.name.split(' ')[0]}!`, type: 'success' });
      navigate('/business');
    } catch (err) {
      const msg = err?.status === 401
        ? 'Invalid phone number or password.'
        : err.message || 'Login failed. Please try again.';
      addToast({ message: msg, type: 'error' });
      setBizErrors({ password: msg });
    } finally {
      setBizLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-glow" />

      <div className="login-card">
        <div className="login-logo">
          <div className="login-logo-icon"><Zap size={20} /></div>
          <span>KinetiStep</span>
        </div>

        {sessionExpired && (
          <div className="login-session-expired-banner">
            Your session has expired. Please sign in again.
          </div>
        )}

        <div className="login-section">
          <h1 className="login-heading">Administrator</h1>
          <p className="login-sub">Demo access — enter the admin name and phone number.</p>

          <form className="login-form" onSubmit={handleAdminSubmit} noValidate>
            <Input
              label="Full Name"
              type="text"
              placeholder="e.g. Abebe Girma"
              icon={User}
              value={adminForm.name}
              onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
              error={adminErrors.name}
              autoComplete="name"
            />
            <Input
              label="Phone Number"
              type="tel"
              placeholder="+251 9XX XXX XXX"
              icon={Phone}
              value={adminForm.phone}
              onChange={(e) => setAdminForm({ ...adminForm, phone: e.target.value })}
              error={adminErrors.phone}
              autoComplete="tel"
            />
            <Button type="submit" variant="secondary" size="md" fullWidth loading={adminLoading}>
              Sign in as Admin
            </Button>
          </form>

          <div className="login-demo" style={{ marginTop: 10 }}>
            <div className="demo-btns">
              <button className="demo-btn" onClick={fillAdminDemo}
                title="Fills the Administrator demo user (Abebe Girma)">
                Fill Admin Demo user
              </button>
            </div>
            <p className="demo-hint">
              Admin demo is simulated locally — no backend account required.
            </p>
          </div>
        </div>

        <div className="login-divider" />

        {isMockAuth ? (

          <div className="login-section">
            <h2 className="login-section-heading">Business Client (Demo)</h2>
            <p className="login-sub">Use the demo account to explore Business features.</p>
            <div className="demo-btns" style={{ marginTop: 8 }}>
              <button className="demo-btn"
                onClick={() => setAdminForm({ name: 'Dawit Bekele', phone: '+251911100001' })}
                title="Fills the Business Client demo user">
                Fill Business Demo user
              </button>
            </div>
            <p className="demo-hint">
              This fills the demo sign-in form above. Submit it to open the Business demo dashboard.
            </p>
          </div>
        ) : (

          <div className="login-section">
            <h2 className="login-section-heading">Business Client</h2>
            <p className="login-sub">Sign in with your registered phone and password.</p>

            <form className="login-form" onSubmit={handleBizSubmit} noValidate>
              <Input
                label="Phone Number"
                type="tel"
                placeholder="+251 9XX XXX XXX"
                icon={Phone}
                value={bizForm.phone}
                onChange={(e) => setBizForm({ ...bizForm, phone: e.target.value })}
                error={bizErrors.phone}
                autoComplete="tel"
              />
              <Input
                label="Password"
                type="password"
                placeholder="Your password"
                icon={Lock}
                value={bizForm.password}
                onChange={(e) => setBizForm({ ...bizForm, password: e.target.value })}
                error={bizErrors.password}
                autoComplete="current-password"
              />
              <Button type="submit" variant="primary" size="md" fullWidth loading={bizLoading}>
                Sign in as Business Client
              </Button>
            </form>

            <p className="login-create-account">
              No account yet?{' '}
              <Link to="/signup" className="login-create-link">Create a Business account</Link>
            </p>
          </div>
        )}

        <Link to="/" className="login-back">
          <ArrowLeft size={14} /> Back to home
        </Link>
      </div>
    </div>
  );
};

export default LoginPage;
