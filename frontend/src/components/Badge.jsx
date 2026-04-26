export default function Badge({ children, label, status, variant, size = "md", className = "", icon, ...props }) {
  // If status is provided, use it to determine style
  if (status) {
    const statusStyles = {
      occupied: { bg: "bg-blue-100", text: "text-blue-700", label: "Occupied" },
      reserved: { bg: "bg-yellow-100", text: "text-yellow-700", label: "Reserved" },
      available: { bg: "bg-green-100", text: "text-green-700", label: "Available" },
    };
    
    const style = statusStyles[status] || statusStyles.available;
    const baseStyles = "inline-flex items-center gap-1.5 font-semibold rounded-full px-3 py-1.5 text-sm";
    
    return (
      <span className={`${baseStyles} ${style.bg} ${style.text}`.trim()} {...props}>
        {icon && <span className="flex-shrink-0">{icon}</span>}
        {label || style.label}
      </span>
    );
  }

  // Default badge behavior
  const baseStyles = "inline-flex items-center gap-1.5 font-semibold rounded-full transition-all duration-200";

  const variants = {
    primary: "bg-primary-100 text-primary-700",
    success: "bg-green-100 text-green-700",
    warning: "bg-yellow-100 text-yellow-700",
    danger: "bg-red-100 text-red-700",
    info: "bg-blue-100 text-blue-700",
    accent: "bg-accent-100 text-accent-700",
  };

  const sizes = {
    sm: "px-2 py-1 text-xs",
    md: "px-3 py-1.5 text-sm",
    lg: "px-4 py-2 text-base",
  };

  const variantClass = variants[variant] || variants.primary;
  const sizeClass = sizes[size] || sizes.md;

  return (
    <span className={`${baseStyles} ${variantClass} ${sizeClass} ${className}`.trim()} {...props}>
      {icon && <span className="flex-shrink-0">{icon}</span>}
      {children || label}
    </span>
  );
}
