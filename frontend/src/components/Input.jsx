export default function Input({ label, error, className = "", icon, iconPosition = "left", ...props }) {
  return (
    <label className="block">
      {label && (
        <span className="mb-2 block text-sm font-semibold text-primary-900">
          {label}
          {props.required && <span className="text-red-500 ml-1">*</span>}
        </span>
      )}
      <div className="relative">
        {icon && iconPosition === "left" && (
          <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 flex items-center">
            {icon}
          </div>
        )}
        <input
          className={`w-full px-4 py-2.5 rounded-lg border-2 border-slate-200 text-slate-900 placeholder-slate-400 transition-all duration-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-500 focus:ring-opacity-20 bg-white ${
            icon && iconPosition === "left" ? "pl-10" : ""
          } ${
            icon && iconPosition === "right" ? "pr-10" : ""
          } ${
            error ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""
          } ${className}`.trim()}
          {...props}
        />
        {icon && iconPosition === "right" && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 flex items-center">
            {icon}
          </div>
        )}
      </div>
      {error && <p className="mt-1.5 text-sm font-medium text-red-600">{error}</p>}
    </label>
  );
}