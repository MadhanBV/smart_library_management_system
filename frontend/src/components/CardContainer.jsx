import Header from "./Header";

export default function CardContainer({ title, description, children, className = "" }) {
  return (
    <div className="flex flex-col min-h-screen bg-gradient-to-br from-slate-50 via-white to-primary-50 animate-fadeIn">
      <Header />
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6 py-8">
        <div className={`w-full max-w-md bg-white rounded-2xl shadow-elevated overflow-hidden animate-slideUp ${className}`.trim()}>
          {/* Decorative top border with gradient animation */}
          <div className="h-1.5 bg-gradient-to-r from-primary-500 via-accent-500 to-primary-600"></div>

          <div className="p-6 sm:p-8">
            {(title || description) && (
              <div className="mb-8">
                {title && (
                  <h1 className="text-2xl sm:text-3xl font-bold text-primary-900 mb-2 animate-slideIn">
                    {title}
                  </h1>
                )}
                {description && (
                  <p className="text-slate-600 text-sm sm:text-base leading-relaxed animate-slideIn">
                    {description}
                  </p>
                )}
              </div>
            )}
            <div className="animate-slideUp">
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
