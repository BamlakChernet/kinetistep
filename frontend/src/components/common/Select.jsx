import './Select.css';

const Select = ({ label, options = [], value, onChange, placeholder, className = '' }) => (
  <div className={`select-group ${className}`}>
    {label && <label className="select-label">{label}</label>}
    <select
      className="select-field"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
  </div>
);

export default Select;
