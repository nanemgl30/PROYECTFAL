

import React, { useState, useMemo, useEffect } from 'react';
import { Patient, Sex, Eps, GenericCode, CupsCode, Agenda, Specialist, Resource, Specialty, ResourceType, AppointmentStatus, AppointmentSlot, CopayDetails, PaymentMethod, AppointmentDetails } from '../types';
import { DEPARTMENTS_WITH_MUNICIPALITIES } from '../utils/colombia';
import { SearchIcon } from './icons/SearchIcon';
import { UserIcon } from './icons/UserIcon';
import DatePickerInput from './DatePickerInput';
import AutocompleteInput from './AutocompleteInput';
import Calendar from './Calendar';
import { XIcon } from './icons/XIcon';
import { toYYYYMMDD } from '../utils/date';

interface AppointmentSchedulerProps {
    patients: Patient[];
    onSavePatients: (updatedList: Patient[]) => void;
    epsList: Eps[];
    cie10Codes: GenericCode[];
    institutionalCupsList: CupsCode[];
    agendas: Agenda[];
    specialists: Specialist[];
    resources: Resource[];
    onAgendasChange: (updater: React.SetStateAction<Agenda[]>) => void;
}

const calculateAge = (dob: string | Date): number | null => {
    if (!dob) return null;
    const birthDate = new Date(dob);
    if (isNaN(birthDate.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    return age;
};

const CreatePatientForm: React.FC<{
    documentNumber: string;
    onSave: (newPatient: Patient) => void;
    onCancel: () => void;
}> = ({ documentNumber, onSave, onCancel }) => {
    const initialFormData = {
        id: documentNumber,
        firstName: '',
        secondName: '',
        firstLastName: '',
        secondLastName: '',
        dateOfBirth: '',
        birthDepartment: '',
        birthCity: '',
        residenceDepartment: '',
        residenceCity: '',
        address: '',
        phone1: '',
        phone2: '',
        email: '',
        sex: Sex.Male,
    };

    const [formData, setFormData] = useState<Omit<Patient, 'dateOfBirth'> & { dateOfBirth: Date | null }>(() => ({...initialFormData, dateOfBirth: null}));
    const [age, setAge] = useState<number | null>(null);

    const birthMunicipalities = useMemo(() => {
        if (!formData.birthDepartment) return [];
        return DEPARTMENTS_WITH_MUNICIPALITIES.find(d => d.name === formData.birthDepartment)?.municipalities || [];
    }, [formData.birthDepartment]);
    
    const residenceMunicipalities = useMemo(() => {
        if (!formData.residenceDepartment) return [];
        return DEPARTMENTS_WITH_MUNICIPALITIES.find(d => d.name === formData.residenceDepartment)?.municipalities || [];
    }, [formData.residenceDepartment]);

    useEffect(() => {
        if (formData.dateOfBirth) {
            setAge(calculateAge(formData.dateOfBirth));
        } else {
            setAge(null);
        }
    }, [formData.dateOfBirth]);


    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        const finalValue = (name === 'email') ? value : value.toUpperCase();
        setFormData(prev => ({ ...prev, [name]: finalValue }));
    };

    const handleDateChange = (date: Date | null) => {
        setFormData(prev => ({...prev, dateOfBirth: date}));
    };
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.firstName || !formData.firstLastName || !formData.dateOfBirth) {
            alert('Los campos Primer Nombre, Primer Apellido y Fecha de Nacimiento son obligatorios.');
            return;
        }

        const newPatient: Patient = {
            ...formData,
            id: documentNumber,
            dateOfBirth: toYYYYMMDD(formData.dateOfBirth),
        };
        onSave(newPatient);
    };

    const labelStyles = "block text-sm font-medium text-gray-700 mb-1";
    const commonInputStyles = "block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-brand-blue-700 sm:text-sm bg-white text-gray-900";
    const uppercaseInputStyles = `${commonInputStyles} uppercase`;

    return (
        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div><label className={labelStyles}>Primer Nombre</label><input name="firstName" onChange={handleChange} className={uppercaseInputStyles} required /></div>
                <div><label className={labelStyles}>Segundo Nombre</label><input name="secondName" onChange={handleChange} className={uppercaseInputStyles} /></div>
                <div><label className={labelStyles}>Primer Apellido</label><input name="firstLastName" onChange={handleChange} className={uppercaseInputStyles} required /></div>
                <div><label className={labelStyles}>Segundo Apellido</label><input name="secondLastName" onChange={handleChange} className={uppercaseInputStyles} /></div>
            </div>
             <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-2">
                    <label className={labelStyles}>Fecha de Nacimiento</label>
                    <DatePickerInput selectedDate={formData.dateOfBirth} onDateChange={handleDateChange} />
                </div>
                 <div>
                    <label className={labelStyles}>Edad</label>
                    <input value={age !== null ? `${age} años` : ''} className={`${commonInputStyles} bg-gray-100`} readOnly />
                </div>
                <div>
                    <label className={labelStyles}>Sexo</label>
                    <select name="sex" value={formData.sex} onChange={handleChange} className={commonInputStyles}>
                        <option value={Sex.Male}>MASCULINO</option>
                        <option value={Sex.Female}>FEMENINO</option>
                    </select>
                </div>
             </div>
             <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                    <label className={labelStyles}>Dpto. de Nacimiento</label>
                    <select name="birthDepartment" value={formData.birthDepartment} onChange={handleChange} className={commonInputStyles}><option value="">SELECCIONE...</option>{DEPARTMENTS_WITH_MUNICIPALITIES.map(d => <option key={d.name} value={d.name}>{d.name}</option>)}</select>
                </div>
                 <div>
                    <label className={labelStyles}>Ciudad de Nacimiento</label>
                    <select name="birthCity" value={formData.birthCity} onChange={handleChange} className={commonInputStyles} disabled={!formData.birthDepartment}><option value="">SELECCIONE...</option>{birthMunicipalities.map(m => <option key={m} value={m}>{m}</option>)}</select>
                </div>
             </div>
             <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                    <label className={labelStyles}>Dpto. de Residencia</label>
                    <select name="residenceDepartment" value={formData.residenceDepartment} onChange={handleChange} className={commonInputStyles}><option value="">SELECCIONE...</option>{DEPARTMENTS_WITH_MUNICIPALITIES.map(d => <option key={d.name} value={d.name}>{d.name}</option>)}</select>
                </div>
                 <div>
                    <label className={labelStyles}>Ciudad de Residencia</label>
                    <select name="residenceCity" value={formData.residenceCity} onChange={handleChange} className={commonInputStyles} disabled={!formData.residenceDepartment}><option value="">SELECCIONE...</option>{residenceMunicipalities.map(m => <option key={m} value={m}>{m}</option>)}</select>
                </div>
                <div className="md:col-span-2">
                    <label className={labelStyles}>Dirección</label>
                    <input name="address" onChange={handleChange} className={uppercaseInputStyles} />
                </div>
            </div>
             <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div><label className={labelStyles}>Teléfono 1</label><input name="phone1" onChange={handleChange} className={uppercaseInputStyles} /></div>
                <div><label className={labelStyles}>Teléfono 2</label><input name="phone2" onChange={handleChange} className={uppercaseInputStyles} /></div>
                <div className="md:col-span-2"><label className={labelStyles}>Correo Electrónico</label><input name="email" type="email" onChange={handleChange} className={commonInputStyles} /></div>
             </div>

            <div className="flex justify-end space-x-4">
                <button type="button" onClick={onCancel} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 transition-colors font-semibold">Cancelar</button>
                <button type="submit" className="px-4 py-2 bg-brand-blue-700 text-white rounded-md hover:bg-brand-blue-800 transition-colors font-semibold">Guardar Paciente</button>
            </div>
        </form>
    );
};

const AppointmentScheduler: React.FC<AppointmentSchedulerProps> = ({ 
    patients, 
    onSavePatients, 
    epsList, 
    cie10Codes, 
    institutionalCupsList,
    agendas,
    specialists,
    resources,
    onAgendasChange
}) => {
    // Patient Search State
    const [documentNumber, setDocumentNumber] = useState('');
    const [searchResult, setSearchResult] = useState<'initial' | 'found' | 'not_found'>('initial');
    const [patient, setPatient] = useState<Patient | null>(null);
    const [isCreating, setIsCreating] = useState(false);

    // Appointment Details State
    const [selectedEpsId, setSelectedEpsId] = useState<string>('');
    const [selectedPlanId, setSelectedPlanId] = useState<string>('');
    const [selectedCie10, setSelectedCie10] = useState<GenericCode | null>(null);
    const [selectedCups, setSelectedCups] = useState<CupsCode | null>(null);
    const [authorizationNumber, setAuthorizationNumber] = useState('');
    const [isProcedureCovered, setIsProcedureCovered] = useState<boolean | null>(null);

    // Availability State
    const [selectedOwnerId, setSelectedOwnerId] = useState<string>('');
    const [availableDays, setAvailableDays] = useState<Set<string>>(new Set());
    const [selectedAvailabilityDate, setSelectedAvailabilityDate] = useState<Date | null>(null);

    // Booking Modal State
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [slotToBook, setSlotToBook] = useState<AppointmentSlot | null>(null);
    const [copayDetails, setCopayDetails] = useState<Partial<CopayDetails>>({ hasCopay: false });
    const [observation, setObservation] = useState('');

    const resetEntireForm = () => {
        setDocumentNumber('');
        setSearchResult('initial');
        setPatient(null);
        setIsCreating(false);
        resetSchedulingForm();
    };
    
    // --- Memos and Effects for dependent data ---
    const selectedEps = useMemo(() => epsList.find(e => e.id === selectedEpsId), [epsList, selectedEpsId]);
    const availablePlans = useMemo(() => {
        if (!selectedEps) return [];
        return selectedEps.contracts.filter(c => c.isActive).flatMap(c => c.plans);
    }, [selectedEps]);
    const selectedPlan = useMemo(() => availablePlans.find(p => p.id === selectedPlanId), [availablePlans, selectedPlanId]);
    
    useEffect(() => {
        if (selectedCups && selectedPlan) {
            const isCovered = selectedPlan.procedures.some(p => p.code === selectedCups.code);
            setIsProcedureCovered(isCovered);
        } else {
            setIsProcedureCovered(null);
        }
    }, [selectedCups, selectedPlan]);

    const availableOwners = useMemo(() => {
        if (!selectedCups) return [];

        const filterByAuthorization = (specs: Specialist[]): Specialist[] => {
            return specs.filter(spec =>
                spec.authorizedCupsIds && spec.authorizedCupsIds.includes(selectedCups.id)
            );
        };

        const { department, description } = selectedCups;
        const descLower = description.toLowerCase();
        
        if (department === 'RAYOS X') return resources.filter(r => r.type === ResourceType.XRay);
        if (department === 'TAC') return resources.filter(r => r.type === ResourceType.CT);
        if (department === 'MAMOGRAFIA') return resources.filter(r => r.type === ResourceType.Mammography);
        if (department === 'FISIOTERAPIA') return resources.filter(r => r.type === ResourceType.Physiotherapy);

        if (department === 'ECOGRAFIA') {
            let potentialSpecs: Specialist[] = [];
            if (descLower.includes('doppler')) {
                potentialSpecs = specialists.filter(s => s.specialty === Specialty.Vascular);
            } else if (descLower.includes('ginecologica') || descLower.includes('obstetrica') || descLower.includes('mama')) {
                potentialSpecs = specialists.filter(s => s.specialty === Specialty.Gynecology);
            } else {
                potentialSpecs = specialists.filter(s => s.specialty === Specialty.Radiology);
            }
            return filterByAuthorization(potentialSpecs);
        }

        if (department === 'CARDIOLOGIA') {
            if (descLower.includes('consulta') || descLower.includes('ecocardiograma')) {
                const potentialSpecs = specialists.filter(s => s.specialty === Specialty.Cardiology);
                return filterByAuthorization(potentialSpecs);
            }
            if (descLower.includes('holter') || descLower.includes('presion arterial')) return resources.filter(r => r.type === ResourceType.HolterMAPA);
            if (descLower.includes('esfuerzo') || descLower.includes('caminata') || descLower.includes('electrocardiograma de ritmo')) return resources.filter(r => r.type === ResourceType.StressTest);
            return resources.filter(r => [ResourceType.HolterMAPA, ResourceType.StressTest].includes(r.type));
        }
        
        if (department === 'MEDICINA NUCLEAR') {
            if (descLower.includes('consulta')) {
                const potentialSpecs = specialists.filter(s => s.specialty === Specialty.NuclearMedicine);
                return filterByAuthorization(potentialSpecs);
            }
            return resources.filter(r => r.type === ResourceType.NuclearMedicine);
        }

        if (department === 'GINECOLOGIA') {
            const potentialSpecs = specialists.filter(s => s.specialty === Specialty.Gynecology);
            return filterByAuthorization(potentialSpecs);
        }
        
        return [];
    }, [selectedCups, specialists, resources]);
    
    useEffect(() => {
        if (isProcedureCovered && selectedOwnerId) {
            const availableAgendas = agendas.filter(agenda => {
                if (agenda.ownerId !== selectedOwnerId) return false;
                
                if (agenda.isGroup) {
                    return agenda.slots.some(slot => slot.status !== AppointmentStatus.Blocked && slot.appointments.length < (agenda.capacity ?? 1));
                }
                return agenda.slots.some(slot => slot.status === AppointmentStatus.Available);
            });
            setAvailableDays(new Set(availableAgendas.map(a => a.date)));
        } else {
            setAvailableDays(new Set());
        }
    }, [isProcedureCovered, selectedOwnerId, agendas]);

    const agendaForSelectedDay = useMemo(() => {
        if (!selectedAvailabilityDate || !selectedOwnerId) return null;
        const dateString = toYYYYMMDD(selectedAvailabilityDate);
        return agendas.find(a => a.date === dateString && a.ownerId === selectedOwnerId);
    }, [selectedAvailabilityDate, selectedOwnerId, agendas]);

    // --- Handlers ---
    const handleSearch = () => {
        if (!documentNumber.trim()) return;
        const found = patients.find(p => p.id === documentNumber.trim());
        if (found) {
            setPatient(found);
            setSearchResult('found');
            setIsCreating(false);
        } else {
            setPatient(null);
            setSearchResult('not_found');
            setIsCreating(false);
        }
    };
    
    const handleCreateNewPatient = (newPatient: Patient) => {
        const updatedPatients = [...patients, newPatient];
        onSavePatients(updatedPatients);
        setPatient(newPatient);
        setSearchResult('found');
        setIsCreating(false);
        setDocumentNumber('');
    };

    const resetSchedulingForm = () => {
        setSelectedEpsId('');
        setSelectedPlanId('');
        setSelectedCie10(null);
        setSelectedCups(null);
        setIsProcedureCovered(null);
        setAuthorizationNumber('');
        setSelectedOwnerId('');
        setAvailableDays(new Set());
        setSelectedAvailabilityDate(null);
    };
    
    useEffect(resetSchedulingForm, [patient]);
    
    const openConfirmationModal = (slot: AppointmentSlot) => {
        setSlotToBook(slot);
        setIsConfirmModalOpen(true);
        setCopayDetails({ hasCopay: false });
        setObservation('');
    };

    const handleConfirmBooking = () => {
        if (!patient || !selectedCups || !selectedCie10 || !selectedPlanId || !selectedEpsId || !slotToBook || !agendaForSelectedDay) {
            alert("Error: faltan datos para confirmar la cita.");
            return;
        }

        const appointmentDetails: AppointmentDetails = {
            patientId: patient.id,
            cupsId: selectedCups.id,
            cie10Id: selectedCie10.id,
            epsId: selectedEpsId,
            planId: selectedPlanId,
            authorizationNumber: authorizationNumber || undefined,
            observation: observation || undefined,
            copay: { 
                hasCopay: copayDetails.hasCopay || false,
                amount: copayDetails.amount,
            },
        };

        onAgendasChange(prevAgendas => 
            prevAgendas.map(agenda => {
                if (agenda.id === agendaForSelectedDay.id) {
                    return {
                        ...agenda,
                        slots: agenda.slots.map(slot => {
                            if (slot.id === slotToBook.id) {
                                const newAppointments = [...slot.appointments, appointmentDetails];
                                let newStatus = slot.status;
                                if (agenda.isGroup) {
                                    if (newAppointments.length >= (agenda.capacity || 1)) {
                                        newStatus = AppointmentStatus.Booked; // Mark as full
                                    }
                                } else {
                                    newStatus = AppointmentStatus.Booked;
                                }
                                return {
                                    ...slot,
                                    status: newStatus,
                                    appointments: newAppointments,
                                };
                            }
                            return slot;
                        })
                    };
                }
                return agenda;
            })
        );
        
        setIsConfirmModalOpen(false);
        setSlotToBook(null);
        resetEntireForm();
        alert("¡Cita agendada exitosamente!");
    };


    // --- Render Methods ---
    
    const renderSchedulingForm = () => {
        const labelStyles = "block text-sm font-medium text-gray-700 mb-1";
        const commonInputStyles = "block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-brand-blue-700 sm:text-sm bg-white text-gray-900";
    
        return (
          <div className="mt-6 space-y-6">
            <h4 className="text-lg font-semibold text-brand-blue-700 border-t pt-4">Detalles del Agendamiento</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className={labelStyles}>EPS</label>
                    <select value={selectedEpsId} onChange={e => { setSelectedEpsId(e.target.value); setSelectedPlanId(''); }} className={commonInputStyles}>
                        <option value="">-- SELECCIONE EPS --</option>
                        {epsList.map(eps => <option key={eps.id} value={eps.id}>{eps.name}</option>)}
                    </select>
                </div>
                <div>
                    <label className={labelStyles}>Plan</label>
                    <select value={selectedPlanId} onChange={e => setSelectedPlanId(e.target.value)} className={commonInputStyles} disabled={!selectedEpsId}>
                        <option value="">-- SELECCIONE PLAN --</option>
                        {availablePlans.map(plan => <option key={plan.id} value={plan.id}>{plan.name}</option>)}
                    </select>
                </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <AutocompleteInput<GenericCode>
                    label="Diagnóstico (CIE-10)"
                    placeholder="Buscar código o descripción..."
                    items={cie10Codes}
                    value={selectedCie10}
                    onValueChange={setSelectedCie10}
                    filter={(item, term) => item.code.toLowerCase().includes(term) || item.description.toLowerCase().includes(term)}
                    renderItem={item => `${item.code} - ${item.description}`}
                    displayValue={item => `${item.code} - ${item.description}`}
                />
                 <AutocompleteInput<CupsCode>
                    label="Procedimiento (CUPS)"
                    placeholder="Buscar código o descripción..."
                    items={institutionalCupsList}
                    value={selectedCups}
                    onValueChange={(value) => { 
                        setSelectedCups(value); 
                        setAuthorizationNumber(''); 
                        setSelectedAvailabilityDate(null);
                        setSelectedOwnerId('');
                    }}
                    filter={(item, term) => item.proprietaryCode.toLowerCase().includes(term) || item.code.toLowerCase().includes(term) || item.description.toLowerCase().includes(term)}
                    renderItem={item => `${item.proprietaryCode} - ${item.description}`}
                    displayValue={item => `${item.proprietaryCode} - ${item.description}`}
                    disabled={!selectedPlan}
                />
            </div>
            
            {isProcedureCovered === false && selectedCups && (
                 <div className="p-3 text-center bg-red-100 border border-red-300 text-red-800 rounded-md font-semibold">
                    Procedimiento no contratado por este plan.
                 </div>
            )}

            {isProcedureCovered && (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="authorization" className={labelStyles}>Número de Autorización</label>
                            <input id="authorization" type="text" value={authorizationNumber} onChange={e => setAuthorizationNumber(e.target.value.toUpperCase())} className={`${commonInputStyles} uppercase`} />
                        </div>
                        <div>
                            <label htmlFor="owner" className={labelStyles}>Médico / Sala Asignada</label>
                            <select 
                                id="owner" 
                                value={selectedOwnerId} 
                                onChange={e => { setSelectedOwnerId(e.target.value); setSelectedAvailabilityDate(null); }}
                                className={commonInputStyles}
                                disabled={availableOwners.length === 0}
                            >
                                <option value="">-- Seleccione un recurso --</option>
                                {availableOwners.map(owner => (
                                    <option key={owner.id} value={owner.id}>{owner.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {selectedOwnerId && (
                        <div>
                            <h4 className="text-md font-semibold text-brand-blue-700 pt-2 mb-2">Disponibilidad de Agenda</h4>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="md:col-span-1">
                                    <Calendar 
                                        highlightedDates={availableDays}
                                        onDateChange={(date) => {
                                            const dateString = toYYYYMMDD(date);
                                            if(availableDays.has(dateString)) {
                                                setSelectedAvailabilityDate(date);
                                            }
                                        }}
                                        selectedDate={selectedAvailabilityDate}
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <h5 className="text-md font-semibold text-gray-800 mb-2">
                                        Cupos para {selectedAvailabilityDate ? selectedAvailabilityDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }) : '...'}
                                    </h5>
                                    <div className="border rounded-lg p-4 h-80 overflow-y-auto bg-gray-50 space-y-2">
                                        {selectedAvailabilityDate && agendaForSelectedDay ? (
                                            agendaForSelectedDay.slots.map(slot => {
                                                const isAvailable = agendaForSelectedDay.isGroup 
                                                    ? slot.appointments.length < (agendaForSelectedDay.capacity || 1) && slot.status !== AppointmentStatus.Blocked
                                                    : slot.status === AppointmentStatus.Available;

                                                if (isAvailable) {
                                                    return (
                                                        <button key={slot.id} onClick={() => openConfirmationModal(slot)} className="w-full flex items-center justify-between p-3 rounded-md cursor-pointer border-l-4 transition-all bg-white hover:bg-gray-100 border-gray-300 hover:border-brand-blue-600">
                                                            <span className="font-mono font-semibold text-gray-800">{slot.startTime}</span>
                                                            {agendaForSelectedDay.isGroup && <span className="text-xs text-gray-500">{slot.appointments.length} / {agendaForSelectedDay.capacity}</span>}
                                                            <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">Disponible</span>
                                                        </button>
                                                    );
                                                }
                                                
                                                if (slot.status === AppointmentStatus.Blocked) {
                                                     return (
                                                        <div key={slot.id} className="w-full flex items-center justify-between p-3 rounded-md bg-gray-200 border-l-4 border-gray-400 opacity-80" title={slot.blockReason}>
                                                            <span className="font-mono font-semibold text-gray-500 line-through">{slot.startTime}</span>
                                                            <div className="text-right">
                                                                <span className="px-2 py-1 text-xs font-semibold rounded-full bg-gray-300 text-gray-700">Bloqueado</span>
                                                                {slot.blockReason && <p className="text-xs text-gray-500 mt-1 truncate max-w-[150px]">{slot.blockReason}</p>}
                                                            </div>
                                                        </div>
                                                    );
                                                }
                                                
                                                // If not available and not blocked, it must be occupied
                                                const getStatusStyles = (status: AppointmentStatus): { borderColor: string; bgColor: string; textColor: string; label: string } => {
                                                    switch (status) {
                                                        case AppointmentStatus.Booked: return { borderColor: 'border-red-400', bgColor: 'bg-red-100', textColor: 'text-red-800', label: 'Pendiente' };
                                                        case AppointmentStatus.Confirmed: return { borderColor: 'border-blue-400', bgColor: 'bg-blue-100', textColor: 'text-blue-800', label: 'Confirmado' };
                                                        case AppointmentStatus.Completed: return { borderColor: 'border-green-400', bgColor: 'bg-green-100', textColor: 'text-green-800', label: 'Atendido' };
                                                        default: return { borderColor: 'border-gray-400', bgColor: 'bg-gray-100', textColor: 'text-gray-800', label: status };
                                                    }
                                                };
                                                
                                                const styles = getStatusStyles(slot.status);
                                                const occupiedLabel = agendaForSelectedDay.isGroup ? `${slot.appointments.length} / ${agendaForSelectedDay.capacity}` : styles.label;

                                                return (
                                                    <div key={slot.id} className={`w-full flex items-center justify-between p-3 rounded-md bg-gray-100 border-l-4 ${styles.borderColor} opacity-80`}>
                                                        <span className="font-mono font-semibold text-gray-500 line-through">{slot.startTime}</span>
                                                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${styles.bgColor} ${styles.textColor}`}>{occupiedLabel}</span>
                                                    </div>
                                                );
                                            })
                                        ) : (
                                            <p className="text-sm text-gray-500 text-center pt-4">Seleccione una fecha del calendario para ver los horarios.</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </>
            )}
          </div>
        );
    }
    
    const renderConfirmationModal = () => {
        if (!isConfirmModalOpen || !slotToBook) return null;
        
        const modalInputStyles = "block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-blue-600 bg-white text-gray-900";

        return (
            <div className="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center p-4" onClick={() => setIsConfirmModalOpen(false)}>
                <div className="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col transform animate-fade-in-scale" onClick={e => e.stopPropagation()}>
                    <div className="flex justify-between items-center p-5 border-b">
                        <h3 className="text-xl font-semibold text-brand-blue-800">Confirmar Cita - {slotToBook.startTime}</h3>
                        <button onClick={() => setIsConfirmModalOpen(false)} className="p-1 text-gray-400 hover:text-gray-800 rounded-full hover:bg-gray-100"><XIcon className="h-6 w-6" /></button>
                    </div>
                    <div className="p-6 space-y-4 overflow-y-auto">
                        <div className="flex items-center space-x-3">
                            <label htmlFor="hasCopay" className="font-medium text-gray-700">¿Tiene Copago?</label>
                            <input 
                                type="checkbox" 
                                id="hasCopay" 
                                checked={copayDetails.hasCopay} 
                                onChange={e => {
                                    if (e.target.checked) {
                                        setCopayDetails({ hasCopay: true, amount: copayDetails.amount });
                                    } else {
                                        setCopayDetails({ hasCopay: false });
                                    }
                                }} 
                                className="h-5 w-5 rounded border-gray-300 text-brand-blue-600 focus:ring-brand-blue-500" 
                            />
                        </div>

                        {copayDetails.hasCopay && (
                            <div className="p-4 border rounded-md bg-gray-50 space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Valor Copago</label>
                                    <input 
                                        type="number" 
                                        value={copayDetails.amount || ''} 
                                        onChange={e => setCopayDetails(prev => ({ ...prev, amount: parseFloat(e.target.value) || undefined }))} 
                                        className={modalInputStyles} 
                                        placeholder="0"
                                    />
                                </div>
                            </div>
                        )}

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Observación General</label>
                            <textarea value={observation} onChange={e => setObservation(e.target.value)} rows={4} className={modalInputStyles}></textarea>
                        </div>
                    </div>
                    <div className="p-4 border-t bg-gray-50 flex justify-end gap-3">
                        <button onClick={() => setIsConfirmModalOpen(false)} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 transition-colors font-semibold">Cancelar</button>
                        <button onClick={handleConfirmBooking} className="px-4 py-2 bg-brand-blue-700 text-white rounded-md hover:bg-brand-blue-800 transition-colors font-semibold">Confirmar Cita</button>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="p-6 bg-white rounded-lg shadow-md border border-gray-200 space-y-6">
            {isConfirmModalOpen && renderConfirmationModal()}
            <div>
                <label htmlFor="patient-search" className="block text-sm font-medium text-gray-700 mb-1">Buscar Paciente por Documento</label>
                <div className="flex space-x-2">
                    <input
                        id="patient-search"
                        type="text"
                        value={documentNumber}
                        onChange={(e) => setDocumentNumber(e.target.value)}
                        placeholder="Ingrese el número de documento"
                        className="block w-full max-w-sm px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-brand-blue-700 sm:text-sm bg-white text-gray-900"
                        onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    />
                    <button onClick={handleSearch} className="px-4 py-2 bg-brand-blue-700 text-white rounded-md hover:bg-brand-blue-800 transition-colors font-semibold flex items-center space-x-2">
                        <SearchIcon className="h-5 w-5" />
                        <span>Buscar</span>
                    </button>
                </div>
            </div>

            <hr/>

            {searchResult === 'not_found' && !isCreating && (
                <div className="text-center p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-yellow-800">No se encontró ningún paciente con el documento <span className="font-bold">{documentNumber}</span>.</p>
                    <button onClick={() => setIsCreating(true)} className="mt-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors font-semibold">
                        Crear Nuevo Paciente
                    </button>
                </div>
            )}
            
            {isCreating && searchResult === 'not_found' && (
                <div>
                    <h3 className="text-lg font-semibold text-brand-blue-800">Crear Nuevo Paciente - Documento: {documentNumber}</h3>
                    <CreatePatientForm documentNumber={documentNumber} onSave={handleCreateNewPatient} onCancel={() => setIsCreating(false)} />
                </div>
            )}

            {searchResult === 'found' && patient && (
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <h3 className="text-lg font-semibold text-brand-blue-800 flex items-center space-x-2">
                        <UserIcon className="h-6 w-6" />
                        <span>Paciente Seleccionado</span>
                    </h3>
                    <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div><strong className="text-gray-600">Nombre:</strong> {patient.firstName} {patient.secondName} {patient.firstLastName} {patient.secondLastName}</div>
                        <div><strong className="text-gray-600">Documento:</strong> {patient.id}</div>
                        <div><strong className="text-gray-600">Edad:</strong> {calculateAge(patient.dateOfBirth)} años</div>
                        <div><strong className="text-gray-600">Teléfono:</strong> {patient.phone1}</div>
                        <div className="md:col-span-2"><strong className="text-gray-600">Email:</strong> {patient.email}</div>
                    </div>
                    {renderSchedulingForm()}
                </div>
            )}

        </div>
    );
};

export default AppointmentScheduler;