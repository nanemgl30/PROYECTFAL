

import React, { useState } from 'react';
import { UserRole, Eps, CupsCode, GenericCode, InstitutionalSettings, AccountingAccount, CostCenter, TaxRule, Specialist, Resource, Agenda, Patient } from '../types';
import ContractManager from './ContractManager';
import MasterTablesManager from './MasterTablesManager';
import SettingsManager from './SettingsManager';
import AccountingManager from './AccountingManager';
import ProcedureBilling from './ProcedureBilling';
import AccountsReceivable from './AccountsReceivable';
import FinancialReports from './FinancialReports';
import CashierClosing from './CashierClosing';
import AgendaManager from './AgendaManager';
import { BriefcaseIcon } from './icons/BriefcaseIcon';
import { DatabaseIcon } from './icons/DatabaseIcon';
import { CogIcon } from './icons/CogIcon';
import { CalculatorIcon } from './icons/CalculatorIcon';
import { ChevronLeftIcon } from './icons/ChevronLeftIcon';
import { ReceiptIcon } from './icons/ReceiptIcon';
import { CollectionIcon } from './icons/CollectionIcon';
import { ChartBarIcon } from './icons/ChartBarIcon';
import { CashIcon } from './icons/CashIcon';
import { CalendarDaysIcon } from './icons/CalendarDaysIcon';
import AppointmentScheduler from './AppointmentScheduler';
import CancelAppointmentView from './CancelAppointmentView';
import RescheduleAppointmentView from './RescheduleAppointmentView';
import { CalendarPlusIcon } from './icons/CalendarPlusIcon';
import { CalendarXMarkIcon } from './icons/CalendarXMarkIcon';
import { ArrowPathIcon } from './icons/ArrowPathIcon';
import { ClipboardCheckIcon } from './icons/ClipboardCheckIcon';
import DailyAppointmentManager from './DailyAppointmentManager';
import { UserCheckIcon } from './icons/UserCheckIcon';
import SpecialistAuthorizations from './SpecialistAuthorizations';


interface EmployeeDashboardProps {
  currentUser: { username: string; role: UserRole };
  epsList: Eps[];
  onSaveContractChanges: (updatedEpsList: Eps[]) => void;
  institutionalCupsList: CupsCode[];
  orderingCupsList: GenericCode[];
  cie10Codes: GenericCode[];
  onSaveInstitutionalCups: (updatedList: CupsCode[]) => void;
  onSaveOrderingCups: (updatedList: GenericCode[]) => void;
  onSaveCie10Codes: (updatedList: GenericCode[]) => void;
  settings: InstitutionalSettings;
  onSaveSettings: (updatedSettings: InstitutionalSettings) => void;
  accountingAccounts: AccountingAccount[];
  costCenters: CostCenter[];
  taxRules: TaxRule[];
  onSaveAccountingAccounts: (updatedList: AccountingAccount[]) => void;
  onSaveCostCenters: (updatedList: CostCenter[]) => void;
  onSaveTaxRules: (updatedList: TaxRule[]) => void;
  patients: Patient[];
  onSavePatients: (updatedList: Patient[]) => void;
  specialists: Specialist[];
  onSaveSpecialists: (updatedList: Specialist[]) => void;
  resources: Resource[];
  agendas: Agenda[];
  onAgendasChange: (updater: React.SetStateAction<Agenda[]>) => void;
}

const EmployeeDashboard: React.FC<EmployeeDashboardProps> = ({ 
  currentUser, 
  epsList,
  onSaveContractChanges,
  institutionalCupsList,
  orderingCupsList,
  cie10Codes,
  onSaveInstitutionalCups,
  onSaveOrderingCups,
  onSaveCie10Codes,
  settings,
  onSaveSettings,
  accountingAccounts,
  costCenters,
  taxRules,
  onSaveAccountingAccounts,
  onSaveCostCenters,
  onSaveTaxRules,
  patients,
  onSavePatients,
  specialists,
  onSaveSpecialists,
  resources,
  agendas,
  onAgendasChange,
}) => {
  const [activeView, setActiveView] = useState<string | null>(null);
  const commonButtonClass = "flex flex-col items-center justify-center p-8 bg-brand-blue-50 rounded-lg shadow-sm hover:shadow-xl hover:bg-brand-blue-100 transition-all duration-300 transform hover:-translate-y-1";

  const getViewTitle = (view: string | null): string => {
      switch(view) {
          // Contratacion
          case 'manage_contracts': return 'Gestión de Entidades y Contratos';
          case 'master_tables': return 'Gestión de Tablas Maestras';
          case 'specialist_authorizations': return 'Autorizaciones de Médicos';
          case 'settings': return 'Configuración Institucional';
          case 'accounting': return 'Parametrización Contable';
          // Financial
          case 'billing': return 'Facturación de Procedimientos';
          case 'accounts_receivable': return 'Cuentas por Cobrar (Cartera)';
          case 'financial_reports': return 'Reportes Financieros';
          case 'cashier_closing': return 'Cierre de Caja';
          // Scheduler / Agent
          case 'agenda_manager': return 'Gestión de Agendas';
          case 'schedule_appointment': return 'Agendar Cita';
          case 'cancel_appointment': return 'Cancelar Cita';
          case 'reschedule_appointment': return 'Reagendar Cita';
          case 'daily_appointment_manager': return 'Gestión de Citas';
          default: return `Bienvenido, ${currentUser.username}`;
      }
  };

  const getViewSubtitle = (view: string | null): string => {
    if (!view) {
        if (currentUser.role === UserRole.Contratacion) return 'Seleccione una opción para comenzar desde el panel de contratación.';
        if (currentUser.role === UserRole.Financial) return 'Seleccione una opción para comenzar desde el panel financiero.';
        if (currentUser.role === UserRole.Scheduler || currentUser.role === UserRole.Agent) return 'Seleccione un módulo para empezar a gestionar las citas y agendas.';
        return 'Panel de Control';
    }
    if (currentUser.role === UserRole.Scheduler || currentUser.role === UserRole.Agent) {
        switch(view) {
            case 'daily_appointment_manager': return 'Confirme y siga el estado de las citas programadas para el día.';
            case 'agenda_manager': return 'Cree, bloquee y administre las agendas de los médicos y las salas.';
            case 'schedule_appointment': return 'Busque pacientes, verifique la cobertura y asigne nuevas citas.';
            case 'cancel_appointment': return 'Busque una cita existente para proceder con su cancelación.';
            case 'reschedule_appointment': return 'Modifique la fecha u hora de una cita ya programada.';
        }
    }
    return 'Administre los parámetros y datos maestros de la sección.';
};

  const renderPanel = () => {
    switch (currentUser.role) {
      case UserRole.Contratacion:
        return (
          <div className="p-8 bg-white rounded-lg shadow-md">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <button onClick={() => setActiveView('manage_contracts')} className={commonButtonClass}>
                <BriefcaseIcon className="h-16 w-16 text-brand-blue-600 mb-4" />
                <span className="text-xl font-semibold text-brand-blue-800">Gestionar Contratos</span>
                <p className="text-gray-500 mt-2 text-sm">Administrar entidades, contratos y CUPS.</p>
              </button>
              <button onClick={() => setActiveView('master_tables')} className={commonButtonClass}>
                <DatabaseIcon className="h-16 w-16 text-brand-blue-600 mb-4" />
                <span className="text-xl font-semibold text-brand-blue-800">Tablas Maestras</span>
                <p className="text-gray-500 mt-2 text-sm">Gestionar códigos CUPS y CIE-10.</p>
              </button>
               <button onClick={() => setActiveView('specialist_authorizations')} className={commonButtonClass}>
                <UserCheckIcon className="h-16 w-16 text-brand-blue-600 mb-4" />
                <span className="text-xl font-semibold text-brand-blue-800">Autorizaciones de Médicos</span>
                <p className="text-gray-500 mt-2 text-sm">Definir los CUPS que realiza cada especialista.</p>
              </button>
               <button onClick={() => setActiveView('settings')} className={commonButtonClass}>
                <CogIcon className="h-16 w-16 text-brand-blue-600 mb-4" />
                <span className="text-xl font-semibold text-brand-blue-800">Configuración</span>
                <p className="text-gray-500 mt-2 text-sm">Ajustes institucionales y globales.</p>
              </button>
              <button onClick={() => setActiveView('accounting')} className={commonButtonClass}>
                <CalculatorIcon className="h-16 w-16 text-brand-blue-600 mb-4" />
                <span className="text-xl font-semibold text-brand-blue-800">Parametrización Contable</span>
                <p className="text-gray-500 mt-2 text-sm">Definir reglas financieras y contables.</p>
              </button>
            </div>
          </div>
        );

      case UserRole.Financial:
        return (
          <div className="p-8 bg-white rounded-lg shadow-md">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <button onClick={() => setActiveView('billing')} className={commonButtonClass}>
                <ReceiptIcon className="h-16 w-16 text-brand-blue-600 mb-4" />
                <span className="text-xl font-semibold text-brand-blue-800">Facturación</span>
                <p className="text-gray-500 mt-2 text-sm">Crear y gestionar facturas de venta.</p>
              </button>
              <button onClick={() => setActiveView('accounts_receivable')} className={commonButtonClass}>
                <CollectionIcon className="h-16 w-16 text-brand-blue-600 mb-4" />
                <span className="text-xl font-semibold text-brand-blue-800">Cartera</span>
                <p className="text-gray-500 mt-2 text-sm">Administrar cuentas por cobrar.</p>
              </button>
               <button onClick={() => setActiveView('financial_reports')} className={commonButtonClass}>
                <ChartBarIcon className="h-16 w-16 text-brand-blue-600 mb-4" />
                <span className="text-xl font-semibold text-brand-blue-800">Reportes</span>
                <p className="text-gray-500 mt-2 text-sm">Generar informes financieros.</p>
              </button>
              <button onClick={() => setActiveView('cashier_closing')} className={commonButtonClass}>
                <CashIcon className="h-16 w-16 text-brand-blue-600 mb-4" />
                <span className="text-xl font-semibold text-brand-blue-800">Cierre de Caja</span>
                <p className="text-gray-500 mt-2 text-sm">Realizar cierres de caja diarios.</p>
              </button>
            </div>
          </div>
        );
        
      case UserRole.Agent:
      case UserRole.Scheduler:
        return (
          <div className="p-8 bg-white rounded-lg shadow-md">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
               <button onClick={() => setActiveView('schedule_appointment')} className={commonButtonClass}>
                <CalendarPlusIcon className="h-16 w-16 text-brand-blue-600 mb-4" />
                <span className="text-xl font-semibold text-brand-blue-800">Agendar Cita</span>
                <p className="text-gray-500 mt-2 text-sm">Buscar disponibilidad y crear nuevas citas.</p>
              </button>
              <button onClick={() => setActiveView('daily_appointment_manager')} className={commonButtonClass}>
                <ClipboardCheckIcon className="h-16 w-16 text-brand-blue-600 mb-4" />
                <span className="text-xl font-semibold text-brand-blue-800">Gestión de Citas</span>
                <p className="text-gray-500 mt-2 text-sm">Confirmar y seguir las citas del día.</p>
              </button>
              <button onClick={() => setActiveView('cancel_appointment')} className={commonButtonClass}>
                <CalendarXMarkIcon className="h-16 w-16 text-brand-blue-600 mb-4" />
                <span className="text-xl font-semibold text-brand-blue-800">Cancelar Cita</span>
                <p className="text-gray-500 mt-2 text-sm">Buscar y cancelar una cita existente.</p>
              </button>
              <button onClick={() => setActiveView('reschedule_appointment')} className={commonButtonClass}>
                <ArrowPathIcon className="h-16 w-16 text-brand-blue-600 mb-4" />
                <span className="text-xl font-semibold text-brand-blue-800">Reagendar Cita</span>
                <p className="text-gray-500 mt-2 text-sm">Cambiar la fecha u hora de una cita.</p>
              </button>
              <button onClick={() => setActiveView('agenda_manager')} className={commonButtonClass}>
                <CalendarDaysIcon className="h-16 w-16 text-brand-blue-600 mb-4" />
                <span className="text-xl font-semibold text-brand-blue-800">Gestión de Agendas</span>
                <p className="text-gray-500 mt-2 text-sm">Crear, bloquear y administrar agendas de médicos y salas.</p>
              </button>
            </div>
          </div>
        );

      default:
        return (
            <div className="text-center p-8 bg-white rounded-lg shadow-md">
                <h2 className="text-2xl font-bold text-brand-blue-700">Bienvenido, {currentUser.username}</h2>
                <p className="mt-2 text-gray-600">No hay acciones disponibles para este rol en este momento.</p>
            </div>
        );
    }
  };

  const renderActiveView = () => {
    let viewComponent;
    switch(activeView) {
      // Contratacion Views
      case 'manage_contracts':
          viewComponent = <ContractManager epsList={epsList} onSave={onSaveContractChanges} />;
          break;
      case 'master_tables':
          viewComponent = <MasterTablesManager 
                              institutionalCupsList={institutionalCupsList}
                              orderingCupsList={orderingCupsList}
                              cie10Codes={cie10Codes}
                              onSaveInstitutionalCups={onSaveInstitutionalCups}
                              onSaveOrderingCups={onSaveOrderingCups}
                              onSaveCie10Codes={onSaveCie10Codes}
                          />;
          break;
      case 'specialist_authorizations':
          viewComponent = <SpecialistAuthorizations
                              specialists={specialists}
                              onSave={onSaveSpecialists}
                              institutionalCupsList={institutionalCupsList}
                          />;
          break;
      case 'settings':
          viewComponent = <SettingsManager 
                              initialSettings={settings} 
                              onSave={onSaveSettings}
                              institutionalCupsList={institutionalCupsList}
                          />;
          break;
      case 'accounting':
          viewComponent = <AccountingManager
                              accountingAccounts={accountingAccounts}
                              costCenters={costCenters}
                              taxRules={taxRules}
                              onSaveAccountingAccounts={onSaveAccountingAccounts}
                              onSaveCostCenters={onSaveCostCenters}
                              onSaveTaxRules={onSaveTaxRules}
                          />;
          break;
      // Financial Views
      case 'billing':
          viewComponent = <ProcedureBilling />;
          break;
      case 'accounts_receivable':
          viewComponent = <AccountsReceivable />;
          break;
      case 'financial_reports':
          viewComponent = <FinancialReports />;
          break;
      case 'cashier_closing':
          viewComponent = <CashierClosing />;
          break;
      // Scheduler / Agent Views
      case 'agenda_manager':
          viewComponent = <AgendaManager
                              specialists={specialists}
                              resources={resources}
                              agendas={agendas}
                              onAgendasChange={onAgendasChange}
                          />;
          break;
      case 'schedule_appointment':
        viewComponent = <AppointmentScheduler 
                            patients={patients} 
                            onSavePatients={onSavePatients}
                            epsList={epsList}
                            cie10Codes={cie10Codes}
                            institutionalCupsList={institutionalCupsList}
                            agendas={agendas}
                            specialists={specialists}
                            resources={resources}
                            onAgendasChange={onAgendasChange}
                        />;
        break;
      case 'cancel_appointment':
        viewComponent = <CancelAppointmentView />;
        break;
      case 'reschedule_appointment':
        viewComponent = <RescheduleAppointmentView />;
        break;
      case 'daily_appointment_manager':
          viewComponent = <DailyAppointmentManager
                              agendas={agendas}
                              onAgendasChange={onAgendasChange}
                              patients={patients}
                              specialists={specialists}
                              resources={resources}
                              institutionalCupsList={institutionalCupsList}
                              epsList={epsList}
                              cie10Codes={cie10Codes}
                          />;
          break;
      default:
          viewComponent = null;
    }
    return (
        <div>
          <button onClick={() => setActiveView(null)} className="mb-4 flex items-center space-x-2 text-brand-blue-600 hover:underline font-semibold">
            <ChevronLeftIcon className="h-5 w-5" />
            <span>Volver al Panel</span>
          </button>
          {viewComponent}
        </div>
      );
  }

  return (
    <div>
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-brand-blue-700">{getViewTitle(activeView)}</h1>
          <p className="mt-1 text-gray-600">{getViewSubtitle(activeView)}</p>
        </div>
        {activeView ? renderActiveView() : renderPanel()}
    </div>
  );
};

export default EmployeeDashboard;