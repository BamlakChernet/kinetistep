import './LoadingSpinner.css';

const LoadingSpinner = ({ size = 'md', text, fullPage = false }) => {
  if (fullPage) {
    return (
      <div className="spinner-fullpage">
        <div className={`spinner spinner-${size}`} />
        {text && <p className="spinner-text">{text}</p>}
      </div>
    );
  }

  return (
    <div className="spinner-container">
      <div className={`spinner spinner-${size}`} />
      {text && <p className="spinner-text">{text}</p>}
    </div>
  );
};

export default LoadingSpinner;
