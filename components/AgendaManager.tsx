import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Specialist, Resource, Agenda, AppointmentSlot, AppointmentStatus, ResourceType } from '../types';
import { XIcon } from './icons/XIcon';
import { PlusIcon } from './icons/PlusIcon';
import { LockClosedIcon } from './icons/LockClosedIcon';
import { LockOpenIcon } from './icons/LockOpenIcon';
import Calendar from './Calendar';
import { formatDateToDDMMYYYY, toYYYYMMDD } from '../utils/date';
import { CalendarDaysIcon } from './icons/CalendarDaysIcon';
import { PencilIcon } from './icons/PencilIcon';
import { TrashIcon } from './icons/TrashIcon';

interface AgendaManagerProps {
    specialists: Specialist[];
    resources: Resource[];
    agendas: Agenda[];
    onAgendasChange: (updater: React.SetStateAction<Agenda[]>) => void;
}

const WEEKDAYS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
const WEEKDAYS_FULL = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

const AgendaManager: React.FC<AgendaManagerProps> = ({ specialists, resources, agendas, onAgendasChange }) => {
    const [viewMode, setViewMode] = useState<'specialist' | 'resource'>('specialist');
    const [selectedOwnerId, setSelectedOwnerId] = useState<string | null>(null);
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [isAgendaModalOpen, setIsAgendaModalOpen] = useState(false);
    const [agendaToEdit, setAgendaToEdit] = useState<Agenda | null>(null);
    const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
    const [blockReason, setBlockReason] = useState('');
    const [selectedSlots, setSelectedSlots] = useState<Set<string>>(new Set());
    const [showDeletionWarning, setShowDeletionWarning] = useState(false);

    const owners = useMemo(() => {
        return viewMode === 'specialist' ? specialists : resources;
    }, [viewMode, specialists, resources]);

    const sortedOwners = useMemo(() => {
        return [...owners].sort((a, b) => a.name.localeCompare(b.name));
    }, [owners]);

    const selectedOwner = useMemo(() => {
        return owners.find(o => o.id === selectedOwnerId) || null;
    }, [owners, selectedOwnerId]);

    const currentAgenda = useMemo(() => {
        if (!selectedOwnerId) return null;
        const dateString = toYYYYMMDD(selectedDate);
        return agendas.find(a => a.date === dateString && a.ownerId === selectedOwnerId) || null;
    }, [agendas, selectedOwnerId, selectedDate]);
    
    const currentAgendaSlots = useMemo(() => currentAgenda?.slots || [], [currentAgenda]);

    const existingAgendasForOwner = useMemo(() => {
        if (!selectedOwnerId) return [];
        return agendas.filter(a => a.ownerId === selectedOwnerId);
    }, [selectedOwnerId, agendas]);

    const highlightedDates = useMemo(() => {
        return new Set(existingAgendasForOwner.map(a => a.date));
    }, [existingAgendasForOwner]);

    useEffect(() => {
      setSelectedOwnerId(null); // Reset selection when switching view mode
    }, [viewMode]);

    const handleDateChange = useCallback((date: Date) => {
        setSelectedDate(date);
        setSelectedSlots(new Set());
    }, []);
    
    const handleToggleSlotSelection = (slotId: string) => {
        setSelectedSlots(prev => {
            const newSet = new Set(prev);
            if (newSet.has(slotId)) {
                newSet.delete(slotId);
            } else {
                newSet.add(slotId);
            }
            return newSet;
        });
    };

    const handleSelectAllToggle = () => {
        const allSlotIds = currentAgendaSlots.map(s => s.id);
        const areAllSelected = allSlotIds.length > 0 && allSlotIds.every(id => selectedSlots.has(id));

        if (areAllSelected) {
            setSelectedSlots(new Set());
        } else {
            setSelectedSlots(new Set(allSlotIds));
        }
    };

    const formatTime = (date: Date) => {
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${hours}:${minutes}`;
    };

    const openCreateModal = () => {
        setAgendaToEdit(null);
        setIsAgendaModalOpen(true);
    };

    const openEditModal = () => {
        setAgendaToEdit(currentAgenda);
        setIsAgendaModalOpen(true);
    };

    const handleSaveAgenda = (formData: any, isEditing: boolean, agendaBeingEdited: Agenda | null) => {
        const { ownerId, startDate, endDate, startTime, endTime, days, duration, isGroup, capacity } = formData;
    
        if (isEditing && agendaBeingEdited) {
            const hasAppointments = agendaBeingEdited.slots.some(s => s.appointments.length > 0);
            if (hasAppointments) {
                let oldDuration = 15;
                if (agendaBeingEdited.slots.length > 1) {
                    const start = new Date(`1970-01-01T${agendaBeingEdited.slots[0].startTime}`);
                    const next = new Date(`1970-01-01T${agendaBeingEdited.slots[1].startTime}`);
                    oldDuration = (next.getTime() - start.getTime()) / 60000;
                }
                const oldStartTime = agendaBeingEdited.slots.length > 0 ? agendaBeingEdited.slots[0].startTime : '';
                const oldEndTime = agendaBeingEdited.slots.length > 0 ? agendaBeingEdited.slots[agendaBeingEdited.slots.length - 1].endTime : '';
    
                const timesChanged = oldStartTime !== startTime || oldEndTime !== endTime || oldDuration !== duration;
                
                if (timesChanged) {
                    if (!window.confirm('Esta agenda tiene citas programadas. Modificar los horarios eliminará estas citas existentes. ¿Desea continuar?')) {
                        setIsAgendaModalOpen(false);
                        return; // Abort
                    }
                }
            }
        }
    
        onAgendasChange(prevAgendas => {
            let newAgendas = [...prevAgendas];
            const start = startDate;
            const end = endDate;
    
            for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
                if (days[d.getDay()] || isEditing) { // For editing, always process the single day
                    const dateString = toYYYYMMDD(d);
                    const existingAgendaIndex = newAgendas.findIndex(a => a.date === dateString && a.ownerId === ownerId);
                    
                    const slots: AppointmentSlot[] = [];
                    if (duration > 0) {
                        const [startHour, startMinute] = startTime.split(':').map(Number);
                        const [endHour, endMinute] = endTime.split(':').map(Number);
                        let currentTime = new Date(d.getFullYear(), d.getMonth(), d.getDate(), startHour, startMinute);
                        const endDateTime = new Date(d.getFullYear(), d.getMonth(), d.getDate(), endHour, endMinute);
    
                        while (currentTime < endDateTime) {
                            const slotStartTime = formatTime(currentTime);
                            const nextTime = new Date(currentTime.getTime() + duration * 60000);
                            if (nextTime > endDateTime) break;
                            const slotEndTime = formatTime(nextTime);
                            slots.push({
                                id: `slot-${dateString}-${ownerId}-${slotStartTime}`,
                                startTime: slotStartTime,
                                endTime: slotEndTime,
                                status: AppointmentStatus.Available,
                                appointments: [],
                            });
                            currentTime = nextTime;
                        }
                    }
    
                    if (existingAgendaIndex > -1) {
                        newAgendas[existingAgendaIndex].slots = slots;
                        newAgendas[existingAgendaIndex].isGroup = isGroup;
                        newAgendas[existingAgendaIndex].capacity = capacity;
                    } else {
                        newAgendas.push({
                            id: `agenda-${dateString}-${ownerId}`,
                            date: dateString,
                            ownerType: viewMode,
                            ownerId: ownerId,
                            slots: slots,
                            isGroup: isGroup,
                            capacity: capacity,
                        });
                    }
                }
            }
            return newAgendas;
        });
        setIsAgendaModalOpen(false);
    };

    const handleAttemptDelete = () => {
        const agendaToDelete = currentAgenda;
        if (!agendaToDelete) return;

        const hasAppointments = agendaToDelete.slots.some(
            (slot) => slot.appointments && slot.appointments.length > 0
        );

        if (hasAppointments) {
            setShowDeletionWarning(true);
            return;
        }

        if (
            window.confirm(
                '¿Está seguro de que desea eliminar la agenda para este día? Esta acción no se puede deshacer.'
            )
        ) {
            const agendaIdToDelete = agendaToDelete.id;

            onAgendasChange((prevAgendas) => 
                prevAgendas.filter((agenda) => agenda.id !== agendaIdToDelete)
            );
        }
    };
    
    const updateSlotsStatus = (newStatus: AppointmentStatus, reason?: string) => {
        if (selectedSlots.size === 0 || !currentAgenda) return;
        
        onAgendasChange(prevAgendas => 
            prevAgendas.map(agenda => {
                if (agenda.id === currentAgenda.id) {
                    return {
                        ...agenda,
                        slots: agenda.slots.map(slot => {
                            if (selectedSlots.has(slot.id)) {
                                return { 
                                    ...slot, 
                                    status: newStatus,
                                    blockReason: newStatus === AppointmentStatus.Blocked ? reason : undefined
                                };
                            }
                            return slot;
                        })
                    };
                }
                return agenda;
            })
        );
        setSelectedSlots(new Set());
    };


    const renderSlotStatus = (slot: AppointmentSlot) => {
        const baseClasses = "px-2 py-1 text-xs font-semibold rounded-full";
        if (currentAgenda?.isGroup) {
            const capacity = currentAgenda.capacity || 1;
            const occupied = slot.appointments.length;
            const isFull = occupied >= capacity;
            const color = isFull ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800';

             if (slot.status === AppointmentStatus.Blocked) {
                return <span className={`${baseClasses} bg-gray-200 text-gray-700`}>Bloqueado</span>;
            }

            return <span className={`${baseClasses} ${color}`}>{occupied} / {capacity} Ocupados</span>
        }

        switch (slot.status) {
            case AppointmentStatus.Available: return <span className={`${baseClasses} bg-green-100 text-green-800`}>Disponible</span>;
            case AppointmentStatus.Blocked: return <span className={`${baseClasses} bg-gray-200 text-gray-700`}>Bloqueado</span>;
            case AppointmentStatus.Booked: return <span className={`${baseClasses} bg-red-100 text-red-800`}>Pendiente</span>;
            case AppointmentStatus.Completed: return <span className={`${baseClasses} bg-green-100 text-green-800`}>Atendido</span>;
            case AppointmentStatus.Confirmed: return <span className={`${baseClasses} bg-blue-100 text-blue-800`}>Confirmado</span>;
            default: return null;
        }
    };
    
    const SelectionControls = () => (
        <div className="space-y-4">
            <div>
                <div className="flex border border-gray-300 rounded-lg p-1">
                    <button onClick={() => setViewMode('specialist')} className={`w-1/2 py-2 text-sm font-semibold rounded-md transition-colors ${viewMode === 'specialist' ? 'bg-brand-blue-700 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>Médicos</button>
                    <button onClick={() => setViewMode('resource')} className={`w-1/2 py-2 text-sm font-semibold rounded-md transition-colors ${viewMode === 'resource' ? 'bg-brand-blue-700 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>Salas</button>
                </div>
            </div>
            <div>
                <select value={selectedOwnerId || ''} onChange={(e) => setSelectedOwnerId(e.target.value)} className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-brand-blue-700 sm:text-sm bg-white text-gray-900">
                    <option value="">-- Seleccione {viewMode === 'specialist' ? 'un médico' : 'una sala'} --</option>
                    {sortedOwners.map(owner => <option key={owner.id} value={owner.id}>{owner.name}</option>)}
                </select>
            </div>
        </div>
    );

    return (
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
            {isAgendaModalOpen && <AgendaModal 
                onClose={() => setIsAgendaModalOpen(false)} 
                onSave={handleSaveAgenda} 
                owner={selectedOwner}
                existingAgendas={existingAgendasForOwner}
                agendaToEdit={agendaToEdit}
            />}
             {showDeletionWarning && (
                <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4" onClick={() => setShowDeletionWarning(false)}>
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-md transform animate-fade-in-scale" onClick={e => e.stopPropagation()}>
                        <div className="p-6 text-center">
                            <h3 className="text-xl font-semibold text-brand-red-600">No se puede eliminar la agenda</h3>
                            <p className="mt-4 text-gray-600">
                                Esta agenda tiene citas asignadas. Por favor, primero debe trasladar o cancelar todas las citas de este día para poder eliminarla.
                            </p>
                        </div>
                        <div className="p-4 border-t bg-gray-50 flex justify-center">
                            <button onClick={() => setShowDeletionWarning(false)} className="px-6 py-2 bg-brand-blue-700 text-white rounded-md hover:bg-brand-blue-800 transition-colors font-semibold">Entendido</button>
                        </div>
                    </div>
                </div>
            )}


            {isBlockModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center p-4" onClick={() => setIsBlockModalOpen(false)}>
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-md transform animate-fade-in-scale" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between items-center p-5 border-b">
                            <h3 className="text-xl font-semibold text-brand-blue-800">Motivo del Bloqueo</h3>
                            <button onClick={() => setIsBlockModalOpen(false)} className="p-1 text-gray-400 hover:text-gray-800 rounded-full hover:bg-gray-100"><XIcon className="h-6 w-6" /></button>
                        </div>
                        <div className="p-6 space-y-4">
                            <label htmlFor="blockReason" className="block text-sm font-medium text-gray-700">Por favor, ingrese una observación para el bloqueo:</label>
                            <textarea 
                                id="blockReason"
                                rows={4}
                                value={blockReason}
                                onChange={(e) => setBlockReason(e.target.value)}
                                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-blue-600 sm:text-sm bg-white text-gray-900"
                                placeholder="Ej: Mantenimiento de equipo..."
                            />
                        </div>
                        <div className="p-4 border-t bg-gray-50 flex justify-end gap-3">
                            <button onClick={() => setIsBlockModalOpen(false)} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 transition-colors font-semibold">Cancelar</button>
                            <button 
                                onClick={() => {
                                    updateSlotsStatus(AppointmentStatus.Blocked, blockReason);
                                    setIsBlockModalOpen(false);
                                    setBlockReason('');
                                }}
                                className="px-4 py-2 bg-brand-red-500 text-white rounded-md hover:bg-brand-red-600 transition-colors font-semibold"
                            >
                                Bloquear Cupos
                            </button>
                        </div>
                    </div>
                </div>
            )}
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Panel: Controls */}
                <div className="lg:col-span-1">
                    <SelectionControls />
                    {selectedOwnerId && (
                        <div className="mt-4 space-y-4">
                            <Calendar selectedDate={selectedDate} onDateChange={handleDateChange} highlightedDates={highlightedDates} />
                        </div>
                    )}
                </div>

                {/* Right Panel: Agenda View */}
                <div className="lg:col-span-2">
                    <div className="border rounded-lg p-4 h-[75vh] flex flex-col">
                    {selectedOwnerId ? (
                        currentAgenda ? (
                        <>
                            <div className="flex-shrink-0 flex flex-wrap justify-between items-center gap-2 mb-4">
                                <h3 className="font-semibold text-brand-blue-800">
                                    Agenda del {selectedDate.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
                                </h3>
                                <div className="flex items-center space-x-2">
                                     <button onClick={openEditModal} className="flex items-center space-x-1.5 px-3 py-1.5 bg-yellow-500 text-white rounded-md hover:bg-yellow-600 text-xs font-semibold">
                                        <PencilIcon className="h-4 w-4" />
                                        <span>Modificar</span>
                                    </button>
                                     <button onClick={handleAttemptDelete} className="flex items-center space-x-1.5 px-3 py-1.5 bg-red-600 text-white rounded-md hover:bg-red-700 text-xs font-semibold">
                                        <TrashIcon className="h-4 w-4" />
                                        <span>Eliminar</span>
                                    </button>
                                </div>
                            </div>
                             <div className="flex-shrink-0 flex justify-end items-center mb-4">
                                <div className="flex items-center space-x-2">
                                    {currentAgendaSlots.length > 0 && (
                                        <div className="flex items-center pr-2">
                                            <input 
                                                type="checkbox"
                                                id="select-all"
                                                className="h-4 w-4 text-brand-blue-600 border-gray-300 rounded focus:ring-brand-blue-500"
                                                checked={currentAgendaSlots.length > 0 && selectedSlots.size === currentAgendaSlots.length}
                                                onChange={handleSelectAllToggle}
                                            />
                                            <label htmlFor="select-all" className="ml-2 text-xs font-medium text-gray-700">Sel. Todos</label>
                                        </div>
                                    )}
                                    <button onClick={() => { if(selectedSlots.size > 0) setIsBlockModalOpen(true)}} disabled={selectedSlots.size === 0} className="flex items-center space-x-2 px-3 py-1.5 bg-gray-500 text-white rounded-md hover:bg-gray-600 disabled:bg-gray-300 text-xs font-semibold">
                                        <LockClosedIcon className="h-4 w-4" />
                                        <span>Bloquear</span>
                                    </button>
                                    <button onClick={() => updateSlotsStatus(AppointmentStatus.Available)} disabled={selectedSlots.size === 0} className="flex items-center space-x-2 px-3 py-1.5 bg-gray-500 text-white rounded-md hover:bg-gray-600 disabled:bg-gray-300 text-xs font-semibold">
                                        <LockOpenIcon className="h-4 w-4" />
                                        <span>Desbloquear</span>
                                    </button>
                                </div>
                            </div>
                            <div className="flex-grow overflow-y-auto pr-2">
                                    <div className="space-y-2">
                                        {currentAgenda.slots.map(slot => (
                                            <div key={slot.id} onClick={() => handleToggleSlotSelection(slot.id)}
                                                className={`flex items-center p-3 rounded-md cursor-pointer border-l-4 transition-all ${selectedSlots.has(slot.id) ? 'bg-blue-100 border-blue-600' : 'bg-gray-50 hover:bg-gray-100 border-gray-300'}`}
                                            >
                                                <input 
                                                    type="checkbox"
                                                    checked={selectedSlots.has(slot.id)}
                                                    onChange={() => handleToggleSlotSelection(slot.id)}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="h-5 w-5 text-brand-blue-600 border-gray-300 rounded focus:ring-brand-blue-500 mr-4"
                                                />
                                                <div className="flex-grow flex items-center justify-between">
                                                    <div className="font-mono font-semibold text-gray-800">{slot.startTime}</div>
                                                    {renderSlotStatus(slot)}
                                                </div>
                                                 {slot.status === AppointmentStatus.Blocked && slot.blockReason && (
                                                    <p className="ml-4 text-xs text-gray-500 italic truncate max-w-xs" title={slot.blockReason}>
                                                        - {slot.blockReason}
                                                    </p>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                            </div>
                        </>
                    ) : (
                         <div className="flex flex-col items-center justify-center h-full text-gray-500">
                            <p className="mb-4">No hay agenda creada para esta fecha.</p>
                            <button onClick={openCreateModal} className="flex items-center justify-center space-x-2 px-4 py-2 bg-brand-blue-700 text-white rounded-md hover:bg-brand-blue-800 transition-colors font-semibold text-sm">
                                <PlusIcon className="h-5 w-5" />
                                <span>Crear Agenda</span>
                            </button>
                        </div>
                    )
                    ) : (
                         <div className="flex items-center justify-center h-full text-gray-500">
                             <div className="p-4 text-center">
                                <CalendarDaysIcon className="mx-auto h-12 w-12 text-gray-400" />
                                <h3 className="mt-2 text-sm font-medium text-gray-900">Ver Agenda Diaria</h3>
                                <p className="mt-1 text-sm">
                                    Seleccione un médico o sala para ver el calendario y las agendas.
                                </p>
                            </div>
                        </div>
                    )}
                    </div>
                </div>
            </div>
        </div>
    );
};


const AgendaModal: React.FC<{
    onClose: () => void;
    onSave: (formData: any, isEditing: boolean, agendaToEdit: Agenda | null) => void;
    owner: Specialist | Resource | null;
    existingAgendas: Agenda[];
    agendaToEdit?: Agenda | null;
}> = ({ onClose, onSave, owner, existingAgendas, agendaToEdit }) => {
    
    const [startDate, setStartDate] = useState<Date | null>(null);
    const [endDate, setEndDate] = useState<Date | null>(null);
    const isPhysiotherapy = (owner as Resource)?.type === ResourceType.Physiotherapy;

    const [formData, setFormData] = useState({
        startTime: '08:00',
        endTime: '17:00',
        days: { 0: false, 1: true, 2: true, 3: true, 4: true, 5: true, 6: false }, // Mon-Fri
        duration: 15,
        isGroup: isPhysiotherapy,
        capacity: isPhysiotherapy ? 5 : 1,
    });
    const isEditing = !!agendaToEdit;

    useEffect(() => {
        if (isEditing && agendaToEdit) {
             let duration = 15;
            if (agendaToEdit.slots.length > 1) {
                const start = new Date(`1970-01-01T${agendaToEdit.slots[0].startTime}`);
                const next = new Date(`1970-01-01T${agendaToEdit.slots[1].startTime}`);
                duration = (next.getTime() - start.getTime()) / 60000;
            }

            setFormData(prev => ({
                ...prev,
                startTime: agendaToEdit.slots.length > 0 ? agendaToEdit.slots[0].startTime : '08:00',
                endTime: agendaToEdit.slots.length > 0 ? agendaToEdit.slots[agendaToEdit.slots.length - 1].endTime : '17:00',
                duration,
                isGroup: agendaToEdit.isGroup || false,
                capacity: agendaToEdit.capacity || 1,
            }));
            const agendaDate = new Date(agendaToEdit.date.replace(/-/g, '/'));
            setStartDate(agendaDate);
            setEndDate(agendaDate);
        } else {
            // Set defaults for new agendas
            setFormData(prev => ({
                ...prev,
                isGroup: isPhysiotherapy,
                capacity: isPhysiotherapy ? 5 : 1
            }));
        }
    }, [agendaToEdit, isEditing, isPhysiotherapy]);


    const highlightedDates = useMemo(() => new Set(existingAgendas.map(a => a.date)), [existingAgendas]);
    
    const futureAgendas = useMemo(() => {
        const todayStr = toYYYYMMDD(new Date());
        return existingAgendas
            .filter(a => a.date >= todayStr)
            .sort((a, b) => a.date.localeCompare(b.date));
    }, [existingAgendas]);

    const handleDayToggle = (dayIndex: number) => {
        setFormData(prev => ({...prev, days: {...prev.days, [dayIndex]: !prev.days[dayIndex]}}));
    };

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        if (type === 'checkbox') {
            const checked = (e.target as HTMLInputElement).checked;
            setFormData(prev => ({ ...prev, [name]: checked }));
        } else {
            setFormData(prev => ({
                ...prev,
                [name]: type === 'number' ? parseInt(value) : value,
            }));
        }
    };
    
    const handleSubmit = () => {
        if (!owner) {
            alert("Error: No se ha seleccionado un médico o sala.");
            return;
        }
        if (!startDate || !endDate) {
            alert("Por favor, seleccione un rango de fechas en el calendario.");
            return;
        }
         if (endDate < startDate) {
            alert("La fecha de fin no puede ser anterior a la fecha de inicio.");
            return;
        }
        if (!formData.startTime || !formData.endTime) {
            alert("Por favor, ingrese una hora de inicio y fin válidas.");
            return;
        }
        onSave({
            ...formData,
            startDate,
            endDate,
            ownerId: owner.id,
        }, isEditing, agendaToEdit || null);
    };

    const labelStyles = "block text-sm font-medium text-gray-700 mb-1";
    const commonInputStyles = "block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-brand-blue-700 sm:text-sm bg-white text-gray-900";

    return (
         <div className="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[95vh] flex flex-col transform animate-fade-in-scale" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b">
                    <h3 className="text-xl font-semibold text-brand-blue-800">
                        {isEditing ? 'Modificar Agenda' : 'Crear Nueva Agenda'} para: <span className="text-brand-blue-600">{owner?.name}</span>
                    </h3>
                    <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-800 rounded-full hover:bg-gray-100"><XIcon className="h-6 w-6" /></button>
                </div>
                <div className="p-6 flex-grow overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Left side: Calendar and existing agendas */}
                    <div className="space-y-4">
                        <div className={isEditing ? 'opacity-50 pointer-events-none' : ''}>
                             <label className={labelStyles}>Seleccione el Rango de Fechas</label>
                             <Calendar 
                                startDate={startDate}
                                endDate={endDate}
                                onDateRangeChange={(start, end) => {
                                    setStartDate(start);
                                    setEndDate(end);
                                }}
                                highlightedDates={highlightedDates}
                             />
                        </div>
                         <div>
                            <h4 className="text-md font-semibold text-gray-800 mb-2">Agendas Ya Programadas</h4>
                            <div className="h-40 overflow-y-auto space-y-2 border rounded-lg p-3 bg-gray-50">
                                {futureAgendas.length > 0 ? (
                                    futureAgendas.map(agenda => (
                                        <div key={agenda.id} className="text-sm p-2 bg-white rounded-md border">
                                            <span className="font-semibold text-brand-blue-700">{formatDateToDDMMYYYY(agenda.date)}:</span>
                                            <span className="text-gray-600 ml-2">
                                                {agenda.slots[0]?.startTime} - {agenda.slots[agenda.slots.length - 1]?.endTime}
                                            </span>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-sm text-gray-500 text-center py-4">
                                        No hay agendas futuras.
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                    {/* Right side: Form inputs */}
                    <div className="space-y-4">
                        {isPhysiotherapy && (
                            <div className="p-4 border rounded-md bg-blue-50 grid grid-cols-2 gap-4 items-center">
                                <div className="flex items-center space-x-3">
                                    <input 
                                        type="checkbox" 
                                        id="isGroup" 
                                        name="isGroup"
                                        checked={formData.isGroup} 
                                        onChange={handleFormChange}
                                        className="h-5 w-5 rounded border-gray-300 text-brand-blue-600 focus:ring-brand-blue-500"
                                    />
                                    <label htmlFor="isGroup" className="font-medium text-gray-700">Agenda Grupal</label>
                                </div>
                                <div>
                                    <label htmlFor="capacity" className={labelStyles}>Capacidad por Cupo</label>
                                    <select id="capacity" name="capacity" value={formData.capacity} onChange={handleFormChange} className={commonInputStyles} disabled={!formData.isGroup}>
                                        {Array.from({ length: 10 }, (_, i) => i + 1).map(c => <option key={c} value={c}>{c} Pacientes</option>)}
                                    </select>
                                </div>
                            </div>
                        )}
                        <div className="grid grid-cols-2 gap-4">
                           <div>
                                <label htmlFor="startTime" className={labelStyles}>Hora de Inicio</label>
                                <input id="startTime" name="startTime" type="time" value={formData.startTime} onChange={handleFormChange} className={commonInputStyles} />
                           </div>
                           <div>
                                <label htmlFor="endTime" className={labelStyles}>Hora de Fin</label>
                                <input id="endTime" name="endTime" type="time" value={formData.endTime} onChange={handleFormChange} className={commonInputStyles} />
                           </div>
                        </div>
                        <div>
                            <label htmlFor="duration" className={labelStyles}>Duración del Cupo (minutos)</label>
                             <select id="duration" name="duration" value={formData.duration} onChange={handleFormChange} className={commonInputStyles}>
                                {isPhysiotherapy 
                                 ? [15, 30, 45, 60].map(d => <option key={d} value={d}>{d} min</option>)
                                 : [5, 10, 15, 20, 25, 30].map(d => <option key={d} value={d}>{d} min</option>)
                                }
                            </select>
                        </div>
                        <div className={isEditing ? 'opacity-50 pointer-events-none' : ''}>
                            <label className={labelStyles}>Días de la Semana</label>
                            <div className="flex justify-around bg-gray-100 p-2 rounded-lg">
                                {Object.entries(formData.days).map(([dayIndex, selected]) => (
                                    <div key={dayIndex} className="text-center">
                                        <span className="text-xs text-gray-500">{WEEKDAYS_FULL[parseInt(dayIndex)]}</span>
                                        <button onClick={() => handleDayToggle(parseInt(dayIndex))}
                                            className={`mt-1 w-10 h-10 rounded-full font-semibold text-sm transition-all transform hover:scale-110 ${selected ? 'bg-brand-blue-700 text-white shadow-md' : 'bg-gray-200 text-gray-700'}`}>
                                            {WEEKDAYS[parseInt(dayIndex)]}
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
                <div className="p-4 border-t bg-gray-50 flex justify-end gap-3">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 transition-colors font-semibold">Cancelar</button>
                    <button onClick={handleSubmit} className="px-4 py-2 bg-brand-blue-700 text-white rounded-md hover:bg-brand-blue-800 transition-colors font-semibold">
                        {isEditing ? 'Guardar Cambios' : 'Crear Agenda'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AgendaManager;