import { useNavigate } from 'react-router-dom';
import { Zap, Activity, Cpu, BarChart2, ArrowRight } from 'lucide-react';
import Button from '../../components/common/Button';
import './WelcomePage.css';

const features = [
  {
    icon: Zap,
    title: 'Footstep energy harvesting',
    desc: 'A piezoelectric tile converts pedestrian footsteps into electrical energy, storing it in a battery that powers a street light.',
  },
  {
    icon: Activity,
    title: 'Footfall monitoring',
    desc: 'The tile counts every step and streams readings — voltage, current, battery level, and footfall totals — to the backend as they happen.',
  },
  {
    icon: Cpu,
    title: 'Single-tile prototype',
    desc: 'The current deployment is one instrumented tile. Its live state, history, and health are monitored from the admin dashboard.',
  },
  {
    icon: BarChart2,
    title: 'Pedestrian analytics',
    desc: 'Footfall data is aggregated into hourly profiles, day-part splits, and peak-activity reports that show how people move through a site.',
  },
];

const WelcomePage = () => {
  const navigate = useNavigate();

  return (
    <div className="welcome-page">

      <div className="welcome-glow" />

      <nav className="welcome-nav">
        <div className="welcome-logo">
          <div className="logo-icon"><Zap size={18} /></div>
          <span>KinetiStep</span>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate('/login')}>
          Sign In
        </Button>
      </nav>

      <section className="welcome-hero">
        <div className="hero-badge">
          <span className="hero-badge-dot" />
          IoT Kinetic Energy Harvesting Tile
        </div>
        <h1 className="hero-heading">
          Turn Every Step Into
          <span className="hero-highlight"> Usable Energy</span>
        </h1>
        <p className="hero-subtext">
          KinetiStep is an IoT-based kinetic energy harvester tile with footfall analytics.
          Each footstep generates electricity and is counted as a data point, so the same
          hardware both powers a street light and reveals how pedestrians use a space.
        </p>
        <div className="hero-cta">
          <Button
            variant="primary"
            size="lg"
            icon={ArrowRight}
            iconPosition="right"
            onClick={() => navigate('/login')}
          >
            View the Dashboard
          </Button>
          <Button variant="ghost" size="lg" onClick={() => navigate('/login')}>
            Sign In
          </Button>
        </div>

        <div className="hero-stats">
          {[
            { label: 'Prototype tile',  value: '1', note: 'single instrumented device' },
            { label: 'Live readings',   value: null, note: 'voltage · current · steps · battery' },
            { label: 'Analytics',       value: null, note: 'hourly profiles · peaks · day parts' },
            { label: 'Exports',         value: null, note: 'footfall CSV reports' },
          ].map((s) => (
            <div key={s.label} className="hero-stat">
              <span className="hero-stat-value">{s.value ?? '—'}</span>
              <span className="hero-stat-label">{s.label}</span>
              <span className="hero-stat-note">{s.note}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="welcome-features">
        <h2 className="features-heading">How the platform works</h2>
        <div className="features-grid">
          {features.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="feature-card">
              <div className="feature-icon"><Icon size={22} /></div>
              <h3>{title}</h3>
              <p>{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="welcome-bottom-cta">
        <h2>Where footfall data can go next</h2>
        <p>
          As additional tiles are deployed across walkways, stations, and campuses, the same
          readings can inform site planning, staffing during peak hours, and placement
          decisions — while every step keeps contributing harvested energy.
        </p>
        <Button variant="primary" size="lg" onClick={() => navigate('/login')}>
          Sign In to the Demo <ArrowRight size={16} style={{ marginLeft: 6 }} />
        </Button>
      </section>

      <footer className="welcome-footer">
        <p>© 2026 KinetiStep · IoT Kinetic Energy Harvester Tile with Footfall Analytics</p>
      </footer>
    </div>
  );
};

export default WelcomePage;
