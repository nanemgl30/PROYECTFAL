import React from 'react';

interface HeaderProps {
  isAuthenticated: boolean;
  onLogout: () => void;
  logoUrl: string;
}

const Header: React.FC<HeaderProps> = ({ isAuthenticated, onLogout, logoUrl }) => {
  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="container mx-auto px-4 md:px-8 py-3 flex justify-between items-center">
        <div className="flex items-center">
          {logoUrl ? (
            <img src={logoUrl} alt="Clinic Logo" className="h-12 w-auto" />
          ) : (
            <div className="h-12 w-32 bg-gray-200 rounded flex items-center justify-center">
                <span className="text-sm text-gray-500">Logo</span>
            </div>
          )}
        </div>
        <nav>
          {isAuthenticated && (
            <button
              onClick={onLogout}
              className="px-4 py-2 bg-brand-red-500 text-white text-sm font-semibold rounded-md hover:bg-brand-red-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-red-500 transition-colors"
            >
              Cerrar Sesión
            </button>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Header;