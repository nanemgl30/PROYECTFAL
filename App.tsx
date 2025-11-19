

import React, { useState, useCallback, useEffect } from 'react';
import { UserRole, Eps, CupsCode, GenericCode, InstitutionalSettings, AccountingAccount, CostCenter, TaxRule, Patient, Specialist, Resource, Agenda, AppointmentSlot, AppointmentStatus, AppointmentDetails, PaymentMethod } from './types';
import Header from './components/Header';
import EmployeeLogin from './components/EmployeeLogin';
import EmployeeDashboard from './components/EmployeeDashboard';
import { MOCK_EPS_LIST, MOCK_INSTITUTIONAL_CUPS_LIST, MOCK_CIE10_CODES, MOCK_ACCOUNTING_ACCOUNTS, MOCK_COST_CENTERS, MOCK_TAX_RULES, MOCK_PATIENTS, MOCK_SPECIALISTS, MOCK_RESOURCES } from './constants';
import { toYYYYMMDD } from './utils/date';

const initialSettings: InstitutionalSettings = {
    name: 'Nombre de la Clínica',
    nit: '000.000.000-0',
    address: 'Dirección de la Clínica',
    contactPhone: 'N/A',
    email: 'contacto@clinica.com',
    headerLogoBase64: '',
    loginLogoBase64: '',
    dianResolution: '',
    dianResolutionStartDate: '',
    dianResolutionEndDate: '',
    invoicePrefix: 'F',
    invoiceRangeStart: 1,
    invoiceRangeEnd: 1000,
    nextInvoiceNumber: 1,
    currency: 'COP',
    procedurePreparations: []
};

// Function to generate slots for a day
const generateSlotsForDay = (dateString: string, ownerId: string, duration: number, startTime: string, endTime: string): AppointmentSlot[] => {
    const slots: AppointmentSlot[] = [];
    
    const [startHour, startMinute] = startTime.split(':').map(Number);
    const [endHour, endMinute] = endTime.split(':').map(Number);

    let currentTime = new Date(dateString);
    currentTime.setUTCHours(startHour, startMinute, 0, 0);

    const endDateTime = new Date(dateString);
    endDateTime.setUTCHours(endHour, endMinute, 0, 0);

    while (currentTime < endDateTime) {
        const slotStartTime = currentTime.toUTCString().substring(17, 22);
        currentTime.setMinutes(currentTime.getMinutes() + duration);
        if (currentTime > endDateTime) break;
        const slotEndTime = currentTime.toUTCString().substring(17, 22);
        
        slots.push({
            id: `slot-${dateString}-${ownerId}-${slotStartTime}`,
            startTime: slotStartTime,
            endTime: slotEndTime,
            status: AppointmentStatus.Available,
            appointments: [],
        });
    }
    return slots;
};

// Generate some mock agendas for the new specialist
const generateInitialAgendas = (): Agenda[] => {
    const agendas: Agenda[] = [];
    const specialistId = 'spec-8'; // Dra. Valentina Nuñez
    const xrayRoomId = 'res-1'; // Sala de Rayos X 1
    const year = 2025;
    const month = 10; // November (0-indexed is 10)

    // A few days in November 2025 for Specialist
    const specialistDays = [18, 19, 20, 25, 26, 27]; 

    specialistDays.forEach(day => {
        const date = new Date(Date.UTC(year, month, day));
        const dateString = toYYYYMMDD(date);
        agendas.push({
            id: `agenda-${dateString}-${specialistId}`,
            date: dateString,
            ownerType: 'specialist',
            ownerId: specialistId,
            slots: generateSlotsForDay(dateString, specialistId, 15, '08:00', '17:00'),
        });
    });

    // A few days in November 2025 for X-Ray Room
    const xrayDays = [24, 25, 26];
    xrayDays.forEach(day => {
        const date = new Date(Date.UTC(year, month, day));
        const dateString = toYYYYMMDD(date);
        agendas.push({
            id: `agenda-${dateString}-${xrayRoomId}`,
            date: dateString,
            ownerType: 'resource',
            ownerId: xrayRoomId,
            slots: generateSlotsForDay(dateString, xrayRoomId, 15, '08:00', '17:00'),
        });
    });


    // --- Create Mock Appointments ---
    const appointmentsToCreate = [
        // Specialist Appointments
        { 
            date: '2025-11-18', 
            startTime: '08:00', 
            status: AppointmentStatus.Booked, 
            patientId: '12345678', // Carlos Gomez
            cupsId: 'cups-master-881201', // ECOGRAFIA DE MAMA
            cie10Id: 'cie10-17', // DOLOR EN EL PECHO
            auth: 'AUTH-CG-001',
            copay: { hasCopay: false },
            ownerId: specialistId,
        },
        { 
            date: '2025-11-18', 
            startTime: '08:30', 
            status: AppointmentStatus.Confirmed, 
            patientId: '98765432', // Maria Perez
            cupsId: 'cups-master-881401', // ECOGRAFIA GINECOLOGICA
            cie10Id: 'cie10-20', // EXAMEN GINECOLOGICO
            auth: 'AUTH-MP-002',
            copay: { hasCopay: true, amount: 4700 },
            ownerId: specialistId,
        },
        { 
            date: '2025-11-19', 
            startTime: '09:00', 
            status: AppointmentStatus.Booked, 
            patientId: '55556666', // Juan Restrepo
            cupsId: 'cups-master-881141', // ECOGRAFIA DE TIROIDES
            cie10Id: 'cie10-25', // MALESTAR Y FATIGA
            auth: 'AUTH-JR-003',
            copay: { hasCopay: false },
            ownerId: specialistId,
        },
        // X-Ray Room Appointments
        {
            date: '2025-11-24',
            startTime: '10:00',
            status: AppointmentStatus.Booked,
            patientId: '10102020', // Sofia Castillo
            cupsId: 'cups-master-871121', // RX TORAX
            cie10Id: 'cie10-15', // TOS
            auth: 'AUTH-SC-004',
            copay: { hasCopay: true, amount: 5200 },
            ownerId: xrayRoomId,
        },
        {
            date: '2025-11-24',
            startTime: '10:30',
            status: AppointmentStatus.Confirmed,
            patientId: '12345678', // Carlos Gomez
            cupsId: 'cups-master-870001', // RX CRANEO
            cie10Id: 'cie10-18', // CEFALEA
            auth: 'AUTH-CG-005',
            copay: { hasCopay: false },
            ownerId: xrayRoomId,
        }
    ];

    appointmentsToCreate.forEach(apptData => {
        const agenda = agendas.find(a => a.date === apptData.date && a.ownerId === apptData.ownerId);
        if (agenda) {
            const slot = agenda.slots.find(s => s.startTime === apptData.startTime);
            if (slot) {
                slot.status = apptData.status;
                const appointment: AppointmentDetails = {
                    patientId: apptData.patientId,
                    cupsId: apptData.cupsId,
                    epsId: 'eps-800088702-2', // SURA
                    planId: 'plan-800088702-2', // Contributivo
                    cie10Id: apptData.cie10Id,
                    authorizationNumber: apptData.auth,
                    copay: apptData.copay,
                    observation: `Cita de prueba para ${patientIdToName(apptData.patientId)}.`,
                };
                slot.appointments.push(appointment);
            }
        }
    });

    return agendas;
};

const patientIdToName = (id: string) => {
    const patient = MOCK_PATIENTS.find(p => p.id === id);
    return patient ? `${patient.firstName} ${patient.firstLastName}` : 'paciente';
}


const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<{ username: string; role: UserRole } | null>(null);
  const [epsList, setEpsList] = useState<Eps[]>(MOCK_EPS_LIST);
  const [institutionalCupsList, setInstitutionalCupsList] = useState<CupsCode[]>(MOCK_INSTITUTIONAL_CUPS_LIST);
  const [orderingCupsList, setOrderingCupsList] = useState<GenericCode[]>([]);
  const [cie10Codes, setCie10Codes] = useState<GenericCode[]>(MOCK_CIE10_CODES);
  const [settings, setSettings] = useState<InstitutionalSettings>(initialSettings);
  const [accountingAccounts, setAccountingAccounts] = useState<AccountingAccount[]>(MOCK_ACCOUNTING_ACCOUNTS);
  const [costCenters, setCostCenters] = useState<CostCenter[]>(MOCK_COST_CENTERS);
  const [taxRules, setTaxRules] = useState<TaxRule[]>(MOCK_TAX_RULES);
  const [patients, setPatients] = useState<Patient[]>(MOCK_PATIENTS);
  const [specialists, setSpecialists] = useState<Specialist[]>(MOCK_SPECIALISTS);
  const [resources] = useState<Resource[]>(MOCK_RESOURCES);
  const [agendas, setAgendas] = useState<Agenda[]>(generateInitialAgendas);

  useEffect(() => {
    const fetchOrderingCups = async () => {
      try {
        const response = await fetch('/cups_ordenamiento.csv');
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        let csvText = await response.text();
        
        // Remove BOM if present
        if (csvText.charCodeAt(0) === 0xFEFF) {
          csvText = csvText.substring(1);
        }

        const lines = csvText.trim().split('\n');
        lines.shift(); // Remove header row

        const parsedData: GenericCode[] = lines
          .map(line => {
            const parts = line.split(';');
            const code = parts[0];
            const description = parts.slice(1).join(';'); // Join the rest in case of semicolons in description
            if (code && description) {
              return {
                id: `ord-${code.trim()}`,
                code: code.trim(),
                description: description.trim(),
              };
            }
            return null;
          })
          .filter((item): item is GenericCode => item !== null);

        setOrderingCupsList(parsedData);
      } catch (error) {
        console.error("Failed to fetch and parse ordering CUPS data:", error);
      }
    };

    fetchOrderingCups();
  }, []);


  const handleLoginSuccess = useCallback((username: string, role: UserRole) => {
    setCurrentUser({ username, role });
  }, []);

  const handleLogout = () => {
    setCurrentUser(null);
  };

  const handleSaveContractChanges = (updatedEpsList: Eps[]) => {
    console.log("Saving EPS changes:", updatedEpsList);
    setEpsList(updatedEpsList);
  };

  const handleSaveInstitutionalCups = (updatedList: CupsCode[]) => {
    console.log("Saving Institutional CUPS:", updatedList);
    setInstitutionalCupsList(updatedList);
  };

  const handleSaveOrderingCups = (updatedList: GenericCode[]) => {
    console.log("Saving Ordering CUPS:", updatedList);
    setOrderingCupsList(updatedList);
  };

  const handleSaveCie10Codes = (updatedList: GenericCode[]) => {
    console.log("Saving CIE-10 Codes:", updatedList);
    setCie10Codes(updatedList);
  };

  const handleSaveSettings = (updatedSettings: InstitutionalSettings) => {
    console.log("Saving Institutional Settings:", updatedSettings);
    setSettings(updatedSettings);
  };

  const handleSaveAccountingAccounts = (updatedList: AccountingAccount[]) => {
    console.log("Saving Accounting Accounts:", updatedList);
    setAccountingAccounts(updatedList);
  };

  const handleSaveCostCenters = (updatedList: CostCenter[]) => {
      console.log("Saving Cost Centers:", updatedList);
      setCostCenters(updatedList);
  };

  const handleSaveTaxRules = (updatedList: TaxRule[]) => {
      console.log("Saving Tax Rules:", updatedList);
      setTaxRules(updatedList);
  };

  const handleSavePatients = (updatedList: Patient[]) => {
      console.log("Saving Patients:", updatedList);
      setPatients(updatedList);
  };

  const handleSaveSpecialists = (updatedList: Specialist[]) => {
      console.log("Saving Specialists:", updatedList);
      setSpecialists(updatedList);
  };

  const handleAgendasChange = (updater: React.SetStateAction<Agenda[]>) => {
      setAgendas(updater);
  };


  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">
      <Header isAuthenticated={!!currentUser} onLogout={handleLogout} logoUrl={settings.headerLogoBase64} />
      <main className="container mx-auto p-4 md:p-8">
        {!currentUser ? (
          <EmployeeLogin onLoginSuccess={handleLoginSuccess} logoUrl={settings.loginLogoBase64} />
        ) : (
          <EmployeeDashboard 
            currentUser={currentUser}
            epsList={epsList}
            onSaveContractChanges={handleSaveContractChanges}
            institutionalCupsList={institutionalCupsList}
            orderingCupsList={orderingCupsList}
            cie10Codes={cie10Codes}
            onSaveInstitutionalCups={handleSaveInstitutionalCups}
            onSaveOrderingCups={handleSaveOrderingCups}
            onSaveCie10Codes={handleSaveCie10Codes}
            settings={settings}
            onSaveSettings={handleSaveSettings}
            accountingAccounts={accountingAccounts}
            costCenters={costCenters}
            taxRules={taxRules}
            onSaveAccountingAccounts={handleSaveAccountingAccounts}
            onSaveCostCenters={handleSaveCostCenters}
            onSaveTaxRules={handleSaveTaxRules}
            patients={patients}
            onSavePatients={handleSavePatients}
            specialists={specialists}
            onSaveSpecialists={handleSaveSpecialists}
            resources={resources}
            agendas={agendas}
            onAgendasChange={handleAgendasChange}
          />
        )}
      </main>
      <footer className="text-center p-4 text-gray-500 text-sm">
        <p>&copy; {new Date().getFullYear()} {settings.name}. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default App;