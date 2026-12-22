import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { User, Phone, Lock, Zap, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/Toast';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import './SignupPage.css';

const SignupPage = () => {
  const navigate = useNavigate();
  const { signup } = useAuth();
  const { addToast } = useToast();

  const [form, setForm] = useState({ name: '', phone: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Full name is required.';
    if (!form.phone.trim()) {
      e.phone = 'Phone number is required.';
    } else if (!/^\+?[0-9]{7,15}$/.test(form.phone.replace(/\s/g, ''))) {
      e.phone = 'Enter a valid phone number (e.g. +251911000001).';
    }
    if (!form.password) {
      e.password = 'Password is required.';
    } else if (form.password.length < 6) {
      e.password = 'Password must be at least 6 characters.';
    }
    if (!form.confirm) {
      e.confirm = 'Please confirm your password.';
    } else if (form.password !== form.confirm) {
      e.confirm = 'Passwords do not match.';
    }
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setLoading(true);
    try {
      await signup({ name: form.name.trim(), phone: form.phone.trim(), password: form.password });
      addToast({ message: 'Account created! Please sign in.', type: 'success' });
      navigate('/login');
    } catch (err) {
      const msg = err?.message || 'Signup failed. Please try again.';

      if (err?.status === 409) {
        setErrors({ phone: 'An account with this phone number already exists.' });
      } else {
        setErrors({ form: msg });
      }
      addToast({ message: msg, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signup-page">
      <div className="login-glow" />

      <div className="login-card">
        <div className="login-logo">
          <div className="login-logo-icon"><Zap size={20} /></div>
          <span>KinetiStep</span>
        </div>

        <h1 className="login-heading">Create Business account</h1>
        <p className="login-sub">Register to access footfall analytics and reports.</p>

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          {errors.form && (
            <p className="signup-form-error">{errors.form}</p>
          )}
          <Input
            label="Full Name"
            type="text"
            placeholder="e.g. Dawit Bekele"
            icon={User}
            value={form.name}
            onChange={set('name')}
            error={errors.name}
            autoComplete="name"
          />
          <Input
            label="Phone Number"
            type="tel"
            placeholder="+251 9XX XXX XXX"
            icon={Phone}
            value={form.phone}
            onChange={set('phone')}
            error={errors.phone}
            autoComplete="tel"
          />
          <Input
            label="Password"
            type="password"
            placeholder="At least 6 characters"
            icon={Lock}
            value={form.password}
            onChange={set('password')}
            error={errors.password}
            autoComplete="new-password"
          />
          <Input
            label="Confirm Password"
            type="password"
            placeholder="Repeat your password"
            icon={Lock}
            value={form.confirm}
            onChange={set('confirm')}
            error={errors.confirm}
            autoComplete="new-password"
          />
          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
          >
            Create account
          </Button>
        </form>

        <div className="signup-login-link">
          Already have an account?{' '}
          <Link to="/login" className="signup-link">Sign in</Link>
        </div>

        <Link to="/" className="login-back">
          <ArrowLeft size={14} /> Back to home
        </Link>
      </div>
    </div>
  );
};

export default SignupPage;
