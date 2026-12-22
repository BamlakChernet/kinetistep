import './Input.css';

const Input = ({
  label,
  error,
  hint,
  icon: Icon,
  rightIcon: RightIcon,
  onRightIconClick,
  className = '',
  ...props
}) => {
  return (
    <div className={`input-group ${error ? 'input-error' : ''} ${className}`}>
      {label && <label className="input-label">{label}</label>}
      <div className="input-wrapper">
        {Icon && <span className="input-icon-left"><Icon size={16} /></span>}
        <input className={`input-field ${Icon ? 'has-icon-left' : ''} ${RightIcon ? 'has-icon-right' : ''}`} {...props} />
        {RightIcon && (
          <button type="button" className="input-icon-right" onClick={onRightIconClick}>
            <RightIcon size={16} />
          </button>
        )}
      </div>
      {error && <span className="input-error-msg">{error}</span>}
      {hint && !error && <span className="input-hint">{hint}</span>}
    </div>
  );
};

export default Input;
