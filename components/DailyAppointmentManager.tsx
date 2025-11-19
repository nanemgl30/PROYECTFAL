

import React, { useState, useMemo, useEffect } from 'react';
import { Agenda, AppointmentStatus, Patient, CupsCode, Specialist, Resource, Eps, AppointmentDetails, AppointmentSlot, GenericCode, PaymentMethod, CopayDetails } from '../types';
import DatePickerInput from './DatePickerInput';
import { SearchIcon } from './icons/SearchIcon';
import { PencilIcon } from './icons/PencilIcon';
import { XIcon } from './icons/XIcon';
import AutocompleteInput from './AutocompleteInput';

// Define a type for the combined appointment object for easier handling
type FullAppointmentInfo = {
    details: AppointmentDetails;
    slot: AppointmentSlot;
    agenda: Agenda;
};


interface DailyAppointmentManagerProps {
    agendas: Agenda[];
    onAgendasChange: (updater: React.SetStateAction<Agenda[]>) => void;
    patients: Patient[];
    specialists: Specialist[];
    resources: Resource[];
    institutionalCupsList: CupsCode[];
    epsList: Eps[];
    cie10Codes: GenericCode[];
}

const DailyAppointmentManager: React.FC<DailyAppointmentManagerProps> = ({
    agendas,
    onAgendasChange,
    patients,
    specialists,
    resources,
    institutionalCupsList,
    epsList,
    cie10Codes,
}) => {
    // State for filters and modals
    const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<AppointmentStatus | 'ALL'>('ALL');
    const [ownerFilter, setOwnerFilter] = useState<string>('ALL');

    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [appointmentToEdit, setAppointmentToEdit] = useState<FullAppointmentInfo | null>(null);

    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [appointmentToConfirm, setAppointmentToConfirm] = useState<FullAppointmentInfo | null>(null);

    // Memos for efficient data lookup
    const patientMap = useMemo(() => new Map(patients.map(p => [p.id, p])), [patients]);
    const cupsMap = useMemo(() => new Map(institutionalCupsList.map(c => [c.id, c])), [institutionalCupsList]);
    const cie10Map = useMemo(() => new Map(cie10Codes.map(c => [c.id, c])), [cie10Codes]);
    const epsMap = useMemo(() => new Map(epsList.map(e => [e.id, e])), [epsList]);
    const owners = useMemo(() => [...specialists, ...resources], [specialists, resources]);
    const ownerMap = useMemo(() => new Map(owners.map(o => [o.id, o.name])), [owners]);

    const dailyAppointments: FullAppointmentInfo[] = useMemo(() => {
        if (!selectedDate) return [];
        const dateString = selectedDate.toISOString().split('T')[0];
        
        return agendas
            .filter(agenda => agenda.date === dateString)
            .flatMap(agenda => 
                agenda.slots.flatMap(slot => 
                    slot.appointments.map(details => ({
                        details,
                        slot,
                        agenda
                    }))
                )
            )
            .sort((a, b) => a.slot.startTime.localeCompare(b.slot.startTime));
    }, [selectedDate, agendas]);
    
    const filteredAppointments = useMemo(() => {
        const term = searchTerm.toLowerCase();
        return dailyAppointments
            .filter(appt => statusFilter === 'ALL' || appt.slot.status === statusFilter) // This needs to be on appt.details.status once refactored
            .filter(appt => ownerFilter === 'ALL' || appt.agenda.ownerId === ownerFilter)
            .filter(appt => {
                if (!term) return true;
                const patient = patientMap.get(appt.details.patientId);
                const eps = epsMap.get(appt.details.epsId);

                const patientMatch = patient ? 
                    (`${patient.firstName} ${patient.secondName || ''} ${patient.firstLastName} ${patient.secondLastName || ''}`.toLowerCase().includes(term) ||
                    patient.id.toLowerCase().includes(term))
                    : false;

                const epsMatch = eps ? eps.name.toLowerCase().includes(term) : false;
                
                return patientMatch || epsMatch;
            });
    }, [dailyAppointments, searchTerm, statusFilter, ownerFilter, patientMap, epsMap]);

    // --- Modal Handlers ---

    const openEditModal = (appointment: FullAppointmentInfo) => {
        setAppointmentToEdit(appointment);
        setIsEditModalOpen(true);
    };

    const handleSaveChanges = (updatedDetails: AppointmentDetails) => {
        if (!appointmentToEdit) return;

        const { agenda, slot } = appointmentToEdit;

        onAgendasChange(prevAgendas => 
            prevAgendas.map(a => {
                if (a.id !== agenda.id) return a;
                return {
                    ...a,
                    slots: a.slots.map(s => {
                        if (s.id !== slot.id) return s;
                        return { 
                            ...s, 
                            appointments: s.appointments.map(appt => 
                                appt.patientId === updatedDetails.patientId ? updatedDetails : appt
                            )
                        };
                    })
                };
            })
        );

        setIsEditModalOpen(false);
        setAppointmentToEdit(null);
    };


    const openPaymentModal = (appointment: FullAppointmentInfo) => {
        setAppointmentToConfirm(appointment);
        setIsPaymentModalOpen(true);
    };

   const handleProcessPaymentAndConfirm = (agendaId: string, slotId: string, patientId: string, paymentInfo: Partial<CopayDetails>) => {
        onAgendasChange(prevAgendas => 
            prevAgendas.map(agenda => {
                if (agenda.id !== agendaId) return agenda;
                
                return {
                    ...agenda,
                    slots: agenda.slots.map(slot => {
                        if (slot.id !== slotId) return slot;

                        const appointmentIndex = slot.appointments.findIndex(a => a.patientId === patientId);
                        if (appointmentIndex === -1) return slot;

                        const updatedAppointments = [...slot.appointments];
                        const updatedAppointment = {
                            ...updatedAppointments[appointmentIndex],
                            copay: {
                                ...updatedAppointments[appointmentIndex].copay,
                                ...paymentInfo
                            }
                        };
                        updatedAppointments[appointmentIndex] = updatedAppointment;
                        
                        // For non-group appointments, status on slot is the source of truth
                        // For group appointments, this logic needs refinement, but for now we update the slot status
                        const newStatus = AppointmentStatus.Confirmed;

                        return {
                            ...slot,
                            status: newStatus,
                            appointments: updatedAppointments
                        };
                    })
                };
            })
        );

        setIsPaymentModalOpen(false);
        setAppointmentToConfirm(null);
    };


    // --- Render Methods ---
    
    const getStatusColorClass = (status: AppointmentStatus) => {
        switch (status) {
            case AppointmentStatus.Booked: return 'border-red-500';
            case AppointmentStatus.Confirmed: return 'border-blue-500';
            case AppointmentStatus.Completed: return 'border-green-500';
            default: return 'border-gray-300';
        }
    };
    
    const renderStatusBadge = (status: AppointmentStatus) => {
        const baseClasses = "px-2.5 py-1 text-xs font-semibold rounded-full inline-block";
        switch (status) {
            case AppointmentStatus.Booked: 
                return <span className={`${baseClasses} bg-red-100 text-red-800`}>Pendiente</span>;
            case AppointmentStatus.Confirmed:
                return <span className={`${baseClasses} bg-blue-100 text-blue-800`}>Confirmado</span>;
            case AppointmentStatus.Completed:
                return <span className={`${baseClasses} bg-green-100 text-green-800`}>Atendido</span>;
            default:
                return <span className={`${baseClasses} bg-gray-100 text-gray-800`}>{status}</span>;
        }
    };

    return (
        <div className="bg-white rounded-lg shadow-md border border-gray-200">
            {isEditModalOpen && appointmentToEdit && (
                <EditAppointmentModal
                    appointment={appointmentToEdit}
                    onClose={() => setIsEditModalOpen(false)}
                    onSave={handleSaveChanges}
                    epsList={epsList}
                    institutionalCupsList={institutionalCupsList}
                    cie10Codes={cie10Codes}
                />
            )}
             {isPaymentModalOpen && appointmentToConfirm && (
                <PaymentConfirmationModal
                    appointment={appointmentToConfirm}
                    onClose={() => setIsPaymentModalOpen(false)}
                    onConfirm={(paymentInfo) => {
                        if (appointmentToConfirm) {
                            handleProcessPaymentAndConfirm(appointmentToConfirm.agenda.id, appointmentToConfirm.slot.id, appointmentToConfirm.details.patientId, paymentInfo);
                        }
                    }}
                />
            )}

            <div className="p-4 border-b space-y-4 md:space-y-0 md:flex md:items-center md:justify-between">
                <div className="flex-grow flex flex-col md:flex-row items-center space-y-2 md:space-y-0 md:space-x-2">
                     <div className="relative w-full md:max-w-xs">
                        <input 
                            type="text" 
                            placeholder="Buscar por paciente, cédula o EPS..." 
                            value={searchTerm} 
                            onChange={e => setSearchTerm(e.target.value)} 
                            className="block w-full px-3 py-2 pl-10 border bg-white border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-blue-600 sm:text-sm"
                        />
                        <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                    </div>
                     <select 
                        value={statusFilter} 
                        onChange={e => setStatusFilter(e.target.value as AppointmentStatus | 'ALL')}
                        className="block w-full md:max-w-[180px] px-3 py-2 border bg-white border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-blue-600 sm:text-sm"
                    >
                        <option value="ALL">Todos los Estados</option>
                        <option value={AppointmentStatus.Booked}>Pendiente</option>
                        <option value={AppointmentStatus.Confirmed}>Confirmado</option>
                        <option value={AppointmentStatus.Completed}>Atendido</option>
                    </select>
                    <select 
                        value={ownerFilter} 
                        onChange={e => setOwnerFilter(e.target.value)}
                        className="block w-full md:max-w-xs px-3 py-2 border bg-white border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-blue-600 sm:text-sm"
                    >
                        <option value="ALL">Todos los Médicos/Salas</option>
                        {owners.map(owner => <option key={owner.id} value={owner.id}>{owner.name}</option>)}
                    </select>
                </div>
                <div className="w-full md:w-64">
                    <DatePickerInput selectedDate={selectedDate} onDateChange={setSelectedDate} />
                </div>
            </div>
            
            <div className="p-4 bg-gray-50 space-y-3">
                 {filteredAppointments.length > 0 ? (
                    filteredAppointments.map(appointment => {
                        const { details, slot, agenda } = appointment;
                        const patient = patientMap.get(details.patientId);
                        const procedure = cupsMap.get(details.cupsId);
                        const cie10 = cie10Map.get(details.cie10Id);
                        const ownerName = ownerMap.get(agenda.ownerId);
                        const eps = epsMap.get(details.epsId);

                        return (
                            <div key={`${slot.id}-${details.patientId}`} className={`relative bg-white p-4 rounded-lg shadow-sm border-l-8 ${getStatusColorClass(slot.status)} overflow-hidden hover:shadow-md transition-shadow`}>
                                <div className="grid grid-cols-12 gap-x-4 gap-y-2 items-center">
                                    {/* Time & Status */}
                                    <div className="col-span-12 sm:col-span-1 text-center sm:text-left">
                                        <p className="font-mono text-xl font-bold text-brand-blue-700">{slot.startTime}</p>
                                        {renderStatusBadge(slot.status)}
                                    </div>
                                    {/* Patient Info */}
                                    <div className="col-span-12 sm:col-span-3">
                                        <p className="text-lg font-bold text-gray-800">{patient ? `${patient.firstLastName} ${patient.firstName}` : 'N/A'}</p>
                                        <p className="text-sm text-gray-500">C.C. {patient ? patient.id : 'N/A'}</p>
                                        <p className="text-sm text-gray-500 truncate" title={eps ? eps.name : ''}>{eps ? eps.name : 'N/A'}</p>
                                    </div>
                                    {/* Procedure Info */}
                                    <div className="col-span-12 sm:col-span-4">
                                        <p className="text-md font-semibold text-gray-800" title={procedure ? `[${procedure.proprietaryCode}] ${procedure.description}` : ''}>
                                            <span className="font-bold text-brand-blue-700">[{procedure?.proprietaryCode}]</span> {procedure ? procedure.description : 'N/A'}
                                        </p>
                                        <p className="text-xs text-gray-500 font-mono" title={`CUPS: ${procedure?.code} | CIE-10: ${cie10?.code}`}>{`CUPS: ${procedure?.code} | CIE-10: ${cie10?.code}`}</p>
                                        <p className="text-sm text-gray-500">{ownerName || 'N/A'}</p>
                                    </div>
                                    {/* Copay */}
                                    <div className="col-span-12 sm:col-span-2 text-center">
                                        <p className="font-bold text-lg text-brand-blue-600">{(details.copay.amount || 0).toLocaleString('es-CO', { style: 'currency', currency: 'COP' })}</p>
                                    </div>
                                    {/* Actions */}
                                    <div className="col-span-12 sm:col-span-2 flex sm:flex-col items-center justify-end sm:justify-center space-x-2 sm:space-x-0 sm:space-y-2">
                                        {slot.status === AppointmentStatus.Booked && (
                                            <>
                                                <button
                                                    onClick={() => openEditModal(appointment)}
                                                    className="p-2 bg-gray-100 text-gray-600 text-xs font-bold rounded-full hover:bg-gray-200 transition-colors shadow-sm"
                                                    title="Editar Cita"
                                                >
                                                   <PencilIcon className="h-5 w-5" />
                                                </button>
                                                <button
                                                    onClick={() => openPaymentModal(appointment)}
                                                    className="px-4 py-2 bg-green-500 text-white text-sm font-bold rounded-md hover:bg-green-600 transition-colors shadow-sm"
                                                >
                                                    Confirmar
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                                 {details.observation && (
                                    <div className="mt-4 pt-3 border-t border-gray-200 col-span-12">
                                        <p className="text-sm text-gray-700">
                                            <span className="font-semibold">Observación:</span> {details.observation}
                                        </p>
                                    </div>
                                )}
                            </div>
                        );
                    })
                 ) : (
                    <div className="text-center py-16 px-4">
                        <p className="text-gray-500">No se encontraron citas que coincidan con los filtros para la fecha seleccionada.</p>
                    </div>
                 )}
            </div>
        </div>
    );
};

// -- Edit Appointment Modal --
const EditAppointmentModal: React.FC<{
    appointment: FullAppointmentInfo;
    onClose: () => void;
    onSave: (details: AppointmentDetails) => void;
    epsList: Eps[];
    institutionalCupsList: CupsCode[];
    cie10Codes: GenericCode[];
}> = ({ appointment, onClose, onSave, epsList, institutionalCupsList, cie10Codes }) => {
    const [formData, setFormData] = useState(appointment.details);

    const handleSave = () => {
        onSave(formData);
    };

    const labelStyles = "block text-sm font-medium text-gray-700 mb-1";
    
    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col transform animate-fade-in-scale" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b">
                    <h3 className="text-xl font-semibold text-brand-blue-800">Editar Cita</h3>
                    <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-800 rounded-full hover:bg-gray-100"><XIcon className="h-6 w-6" /></button>
                </div>
                <div className="p-6 space-y-4 overflow-y-auto">
                    {/* Simplified form for editing core details */}
                    <div>
                        <label className={labelStyles}>Copago</label>
                        <input 
                            type="number" 
                            value={formData.copay.amount || ''}
                            onChange={e => setFormData(p => ({...p, copay: {...p.copay, amount: parseFloat(e.target.value) || 0, hasCopay: !!e.target.value}}))}
                            className="block w-full px-3 py-2 border bg-white border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-blue-600 sm:text-sm"
                        />
                    </div>
                     <div>
                        <label className={labelStyles}>Observación</label>
                        <textarea
                            rows={3}
                            value={formData.observation || ''}
                            onChange={e => setFormData(p => ({...p, observation: e.target.value}))}
                            className="block w-full px-3 py-2 border bg-white border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-blue-600 sm:text-sm"
                        />
                    </div>
                </div>
                <div className="p-4 border-t bg-gray-50 flex justify-end gap-3">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 transition-colors font-semibold">Cancelar</button>
                    <button onClick={handleSave} className="px-4 py-2 bg-brand-blue-700 text-white rounded-md hover:bg-brand-blue-800 transition-colors font-semibold">Guardar Cambios</button>
                </div>
            </div>
        </div>
    );
}

// -- Payment Confirmation Modal --
const PaymentConfirmationModal: React.FC<{
    appointment: FullAppointmentInfo;
    onClose: () => void;
    onConfirm: (paymentInfo: Partial<CopayDetails>) => void;
}> = ({ appointment, onClose, onConfirm }) => {
    const copayAmount = appointment.details.copay.amount || 0;
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.Cash);
    const [amountReceived, setAmountReceived] = useState<number | undefined>();
    const change = (paymentMethod === PaymentMethod.Cash && amountReceived && amountReceived >= copayAmount) ? amountReceived - copayAmount : 0;
    
    const handleConfirm = () => {
        onConfirm({
            paymentMethod,
            amountReceived,
            change,
        });
    };

    const inputStyles = "block w-full px-3 py-2 border bg-white border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-blue-600 sm:text-sm";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md transform animate-fade-in-scale" onClick={e => e.stopPropagation()}>
                 <div className="flex justify-between items-center p-5 border-b">
                    <h3 className="text-xl font-semibold text-brand-blue-800">Confirmación y Pago</h3>
                    <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-800 rounded-full hover:bg-gray-100"><XIcon className="h-6 w-6" /></button>
                </div>

                <div className="p-6">
                {copayAmount > 0 ? (
                    <div className="space-y-4">
                        <div className="text-center p-4 bg-blue-50/70 border border-blue-200 rounded-lg">
                            <p className="text-sm font-medium text-blue-600">Total a Pagar</p>
                            <p className="text-4xl font-bold text-brand-blue-700">{copayAmount.toLocaleString('es-CO', { style: 'currency', currency: 'COP' })}</p>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Transacción</label>
                            <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value as PaymentMethod)} className={inputStyles}>
                                <option value={PaymentMethod.Cash}>Efectivo</option>
                                <option value={PaymentMethod.Debit}>Tarjeta Débito</option>
                                <option value={PaymentMethod.Credit}>Tarjeta Crédito</option>
                            </select>
                        </div>
                        {paymentMethod === PaymentMethod.Cash && (
                             <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Valor Recibido</label>
                                    <input type="number" value={amountReceived || ''} onChange={e => setAmountReceived(parseFloat(e.target.value) || undefined)} className={inputStyles} placeholder="0"/>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Vuelto</label>
                                    <input type="text" readOnly value={change.toLocaleString('es-CO', { style: 'currency', currency: 'COP' })} className={`${inputStyles} bg-gray-100 font-semibold`} />
                                </div>
                             </div>
                        )}
                    </div>
                ) : (
                    <p className="text-center text-gray-600 py-8">Esta cita no requiere copago.</p>
                )}
                </div>
                
                 <div className="p-4 border-t bg-gray-50 flex justify-end gap-3">
                    <button onClick={onClose} className="px-5 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 transition-colors font-semibold">Cancelar</button>
                    <button onClick={handleConfirm} className="px-5 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors font-semibold shadow-sm border-2 border-green-700 hover:border-green-800">Confirmar Cita</button>
                </div>
            </div>
        </div>
    );
}

export default DailyAppointmentManager;