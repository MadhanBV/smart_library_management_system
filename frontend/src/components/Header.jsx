import { useNavigate } from "react-router-dom";

export default function Header() {
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-50 border-b border-primary-100 bg-white/95 backdrop-blur-sm shadow-subtle animate-slideIn">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <div 
            className="flex items-center gap-3 cursor-pointer hover:opacity-75 transition-opacity duration-200 group" 
            onClick={() => navigate("/")}
          >
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-br from-primary-500 to-primary-600 shadow-md group-hover:shadow-lg group-hover:scale-110 transition-all duration-200">
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 6.253v13m0-13C6.5 6.253 2 10.753 2 16.5S6.5 26.5 12 26.5s10-4.5 10-10.5S17.5 6.253 12 6.253z"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-primary-900 group-hover:text-primary-700 transition-colors duration-200">
                Presidency University
              </h1>
              <p className="text-xs text-slate-500">Library Access Portal</p>
            </div>
          </div>
          <nav className="hidden md:flex items-center gap-6">
            <button
              onClick={() => navigate("/")}
              className="text-sm font-medium text-slate-600 hover:text-primary-600 hover:bg-primary-50 px-3 py-2 rounded-lg transition-all duration-200"
            >
              Home
            </button>
            <button
              onClick={() => navigate("/dashboard")}
              className="text-sm font-medium text-slate-600 hover:text-primary-600 hover:bg-primary-50 px-3 py-2 rounded-lg transition-all duration-200"
            >
              Dashboard
            </button>
          </nav>
        </div>
      </div>
    </header>
  );
}
