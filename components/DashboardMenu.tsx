
import React from 'react';
import { UserRole } from '../types';
import { BriefcaseIcon } from './icons/BriefcaseIcon';
import { DocumentAddIcon } from './icons/DocumentAddIcon';

interface DashboardMenuProps {
  role: UserRole;
  activeView: string | null;
  onSelectView: (view: string) => void;
}

const DashboardMenu: React.FC<DashboardMenuProps> = ({ role, activeView, onSelectView }) => {
  const commonButtonStyles = "w-full flex items-center space-x-3 px-4 py-3 rounded-lg font-medium text-left transition-colors duration-200";
  const activeButtonStyles = "bg-brand-blue-600 text-white";
  const inactiveButtonStyles = "bg-white text-gray-700 hover:bg-brand-blue-50";

  const renderMenuForRole = () => {
    switch (role) {
      case UserRole.Contratacion:
        return (
          <>
            <button 
              onClick={() => onSelectView('create_eps')}
              className={`${commonButtonStyles} ${activeView === 'create_eps' ? activeButtonStyles : inactiveButtonStyles}`}
            >
              <DocumentAddIcon className="h-6 w-6" />
              <span>Crear Entidad (EPS)</span>
            </button>
            <button 
              onClick={() => onSelectView('manage_contracts')}
              className={`${commonButtonStyles} ${activeView === 'manage_contracts' ? activeButtonStyles : inactiveButtonStyles}`}
            >
              <BriefcaseIcon className="h-6 w-6" />
              <span>Gestionar Contratos</span>
            </button>
          </>
        );
      // Add cases for other roles here in the future
      default:
        return <p className="text-gray-500">No hay acciones disponibles para este rol.</p>;
    }
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-md space-y-2">
      <h3 className="font-bold text-lg text-brand-blue-800 mb-4 px-2">Menú de Acciones</h3>
      {renderMenuForRole()}
    </div>
  );
};

export default DashboardMenu;