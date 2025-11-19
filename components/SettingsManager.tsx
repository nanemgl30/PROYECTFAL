

import React, { useState, useEffect, useMemo } from 'react';
import { InstitutionalSettings, ProcedurePreparation, CupsCode } from '../types';
import { formatDateToDDMMYYYY, parseDDMMYYYY } from '../utils/date';
import { PlusIcon } from './icons/PlusIcon';
import { TrashIcon } from './icons/TrashIcon';
import { PencilIcon } from './icons/PencilIcon';
import { XIcon } from './icons/XIcon';
import DatePickerInput from './DatePickerInput';

interface SettingsManagerProps {
    initialSettings: InstitutionalSettings;
    onSave: (updatedSettings: InstitutionalSettings) => void;
    institutionalCupsList: CupsCode[];
}

const SettingsManager: React.FC<SettingsManagerProps> = ({ 
    initialSettings, 
    onSave,
    institutionalCupsList,
}) => {
    const [settings, setSettings] = useState<InstitutionalSettings>(initialSettings);
    const [isSaved, setIsSaved] = useState(false);
    
    // State for the new preparation management modal
    const [isPrepModalOpen, setIsPrepModalOpen] = useState(false);
    const [prepModalMode, setPrepModalMode] = useState<'create' | 'edit'>('create');
    const [currentPrepData, setCurrentPrepData] = useState<Partial<ProcedurePreparation>>({});
    const [foundProcedureName, setFoundProcedureName] = useState<string | null>(null);

    useEffect(() => {
        setSettings(initialSettings);
    }, [initialSettings]);
    
    const cupsNameMap = useMemo(() => {
        const map = new Map<string, string>();
        institutionalCupsList.forEach(cup => {
            map.set(cup.code, cup.description);
            map.set(cup.proprietaryCode, cup.description);
        });
        return map;
    }, [institutionalCupsList]);


    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        
        let processedValue: string | number;

        if (name === 'email') {
            processedValue = value;
        } else if (type === 'number') {
            processedValue = parseInt(value, 10) || 0;
        } else {
            processedValue = value.toUpperCase();
        }

        setSettings(prev => ({
            ...prev,
            [name]: processedValue,
        }));
    };

    const handleSettingsDateChange = (fieldName: string, date: Date | null) => {
        setSettings(prev => ({
            ...prev,
            [fieldName]: date ? formatDateToDDMMYYYY(date) : ''
        }));
    };

    const handleSaveSettings = () => {
        onSave(settings);
        setIsSaved(true);
        setTimeout(() => setIsSaved(false), 3000);
    };
    
    // --- Preparation Management Handlers ---

    const openPrepModal = (mode: 'create' | 'edit', data: Partial<ProcedurePreparation> = {}) => {
        setPrepModalMode(mode);
        setCurrentPrepData(data);
        setIsPrepModalOpen(true);
        
        // Initial lookup for edit mode
        if (mode === 'edit' && data.code) {
            const code = data.code.trim();
            const foundName = cupsNameMap.get(code);
            setFoundProcedureName(foundName || 'CÓDIGO NO ENCONTRADO EN CUPS INSTITUCIONALES');
        } else {
            setFoundProcedureName(null);
        }
    };

    const closePrepModal = () => {
        setIsPrepModalOpen(false);
        setCurrentPrepData({});
        setFoundProcedureName(null);
    };

    const handlePrepFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        const finalValue = name === 'instructions' ? value : value.toUpperCase();
        setCurrentPrepData(prev => ({ ...prev, [name]: finalValue }));

        if (name === 'code') {
            const code = finalValue.trim();
            if (code) {
                const foundName = cupsNameMap.get(code);
                setFoundProcedureName(foundName || 'CÓDIGO NO ENCONTRADO EN CUPS INSTITUCIONALES');
            } else {
                setFoundProcedureName(null);
            }
        }
    };

    const handleSavePreparation = () => {
        if (!currentPrepData.code || !currentPrepData.instructions) {
            alert('El código del procedimiento y las instrucciones son obligatorios.');
            return;
        }

        let updatedPreparations: ProcedurePreparation[];
        if (prepModalMode === 'create') {
            const newPrep: ProcedurePreparation = {
                id: `prep-${Date.now()}`,
                code: currentPrepData.code.trim(),
                instructions: currentPrepData.instructions.trim()
            };
            updatedPreparations = [...(settings.procedurePreparations || []), newPrep];
        } else {
            updatedPreparations = (settings.procedurePreparations || []).map(p => 
                p.id === currentPrepData.id ? { ...p, ...currentPrepData } as ProcedurePreparation : p
            );
        }
        
        setSettings(prev => ({
            ...prev,
            procedurePreparations: updatedPreparations
        }));
        closePrepModal();
    };

    const handleDeletePreparation = (id: string) => {
        if (!window.confirm('¿Está seguro de que desea eliminar esta preparación?')) return;
        
        const updatedPreparations = (settings.procedurePreparations || []).filter(p => p.id !== id);
        setSettings(prev => ({
            ...prev,
            procedurePreparations: updatedPreparations
        }));
    };

    // --- Styling and Render Helpers ---
    
    const commonInputStyles = "block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-brand-blue-700 sm:text-sm bg-white text-gray-900 disabled:bg-gray-100";
    const uppercaseInputStyles = `${commonInputStyles} uppercase`;
    const labelStyles = "block text-sm font-medium text-gray-700 mb-1";

    const renderFormSection = (title: string, children: React.ReactNode) => (
        <div className="p-6 bg-white rounded-lg shadow-md border border-gray-200">
            <h3 className="text-xl font-semibold text-brand-blue-800 border-b pb-3 mb-4">{title}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {children}
            </div>
        </div>
    );
    
    const renderPrepModal = () => (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center p-4" onClick={closePrepModal}>
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col transform animate-fade-in-scale" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b">
                    <h3 className="text-xl font-semibold text-brand-blue-800">
                        {prepModalMode === 'create' ? 'Añadir Nueva Preparación' : 'Editar Preparación'}
                    </h3>
                    <button onClick={closePrepModal} className="p-1 text-gray-400 hover:text-gray-800 rounded-full hover:bg-gray-100">
                        <XIcon className="h-6 w-6" />
                    </button>
                </div>
                <div className="p-6 space-y-4 overflow-y-auto">
                    <div>
                        <label htmlFor="prep-code" className={labelStyles}>Código del Procedimiento (CUPS)</label>
                        <input id="prep-code" name="code" value={currentPrepData.code || ''} onChange={handlePrepFormChange} className={uppercaseInputStyles} placeholder="Ej: 874101" />
                        {foundProcedureName && (
                            <p className={`mt-2 text-sm ${foundProcedureName.includes('NO ENCONTRADO') ? 'text-red-600 font-semibold' : 'text-gray-600'}`}>
                                {foundProcedureName}
                            </p>
                        )}
                    </div>
                    <div>
                        <label htmlFor="prep-instructions" className={labelStyles}>Instrucciones de Preparación</label>
                        <textarea id="prep-instructions" name="instructions" value={currentPrepData.instructions || ''} onChange={handlePrepFormChange} rows={12} className={commonInputStyles} placeholder="Detalle las instrucciones para el paciente aquí..."></textarea>
                    </div>
                </div>
                <div className="p-4 border-t bg-gray-50 flex justify-end gap-3">
                    <button onClick={closePrepModal} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 transition-colors font-semibold">Cancelar</button>
                    <button onClick={handleSavePreparation} className="px-4 py-2 bg-brand-blue-700 text-white rounded-md hover:bg-brand-blue-800 transition-colors font-semibold">Guardar Preparación</button>
                </div>
            </div>
        </div>
    );
    
    return (
        <div className="space-y-6">
            {isPrepModalOpen && renderPrepModal()}
            {renderFormSection('Datos Institucionales', <>
                <div>
                    <label htmlFor="name" className={labelStyles}>Nombre de la Fundación</label>
                    <input id="name" name="name" value={settings.name} onChange={handleChange} className={uppercaseInputStyles} />
                </div>
                 <div>
                    <label htmlFor="nit" className={labelStyles}>NIT</label>
                    <input id="nit" name="nit" value={settings.nit} onChange={handleChange} className={uppercaseInputStyles} />
                </div>
                <div>
                    <label htmlFor="address" className={labelStyles}>Dirección</label>
                    <input id="address" name="address" value={settings.address} onChange={handleChange} className={uppercaseInputStyles} />
                </div>
                 <div>
                    <label htmlFor="contactPhone" className={labelStyles}>Teléfono de Contacto</label>
                    <input id="contactPhone" name="contactPhone" value={settings.contactPhone} onChange={handleChange} className={uppercaseInputStyles} />
                </div>
                <div className="md:col-span-2">
                    <label htmlFor="email" className={labelStyles}>Correo Electrónico</label>
                    <input id="email" name="email" type="email" value={settings.email} onChange={handleChange} className={commonInputStyles} />
                </div>
            </>)}
            
             {renderFormSection('Parámetros de Facturación', <>
                <div className="md:col-span-2">
                    <label htmlFor="dianResolution" className={labelStyles}>Resolución DIAN</label>
                    <input id="dianResolution" name="dianResolution" value={settings.dianResolution} onChange={handleChange} className={uppercaseInputStyles} />
                </div>
                 <div>
                    <label htmlFor="dianResolutionStartDate" className={labelStyles}>Inicio de Vigencia</label>
                    <DatePickerInput
                        selectedDate={parseDDMMYYYY(settings.dianResolutionStartDate)}
                        onDateChange={(date) => handleSettingsDateChange('dianResolutionStartDate', date)}
                    />
                </div>
                 <div>
                    <label htmlFor="dianResolutionEndDate" className={labelStyles}>Fin de Vigencia</label>
                    <DatePickerInput
                        selectedDate={parseDDMMYYYY(settings.dianResolutionEndDate)}
                        onDateChange={(date) => handleSettingsDateChange('dianResolutionEndDate', date)}
                    />
                </div>
                <div>
                    <label htmlFor="invoiceRangeStart" className={labelStyles}>Rango de Fact. (Inicio)</label>
                    <input id="invoiceRangeStart" name="invoiceRangeStart" type="number" value={settings.invoiceRangeStart} onChange={handleChange} className={commonInputStyles} />
                </div>
                 <div>
                    <label htmlFor="invoiceRangeEnd" className={labelStyles}>Rango de Fact. (Fin)</label>
                    <input id="invoiceRangeEnd" name="invoiceRangeEnd" type="number" value={settings.invoiceRangeEnd} onChange={handleChange} className={commonInputStyles} />
                </div>
                <div>
                    <label htmlFor="invoicePrefix" className={labelStyles}>Prefijo de Factura</label>
                    <input id="invoicePrefix" name="invoicePrefix" value={settings.invoicePrefix} onChange={handleChange} className={uppercaseInputStyles} />
                </div>
                <div>
                    <label htmlFor="nextInvoiceNumber" className={labelStyles}>Próximo Número de Factura</label>
                    <input id="nextInvoiceNumber" name="nextInvoiceNumber" type="number" value={settings.nextInvoiceNumber} onChange={handleChange} className={commonInputStyles} />
                </div>
                 <div className="md:col-span-2">
                    <label htmlFor="currency" className={labelStyles}>Moneda</label>
                    <input id="currency" name="currency" value={settings.currency} onChange={handleChange} placeholder="Ej: COP" className={uppercaseInputStyles} />
                </div>
            </>)}

            {renderFormSection('Gestión de Preparaciones de Procedimientos',
                <div className="md:col-span-2 space-y-4">
                    <div className="flex justify-end">
                        <button 
                            onClick={() => openPrepModal('create')}
                            className="flex items-center space-x-2 px-4 py-2 bg-brand-blue-700 text-white rounded-md hover:bg-brand-blue-800 transition-colors font-semibold text-sm">
                            <PlusIcon className="h-5 w-5"/>
                            <span>Añadir Preparación</span>
                        </button>
                    </div>
                    <div className="border rounded-lg overflow-hidden">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Código</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Procedimiento</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Instrucciones (Extracto)</th>
                                    <th scope="col" className="relative px-6 py-3"><span className="sr-only">Acciones</span></th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {(settings.procedurePreparations || []).map(prep => {
                                    const procedureName = cupsNameMap.get(prep.code);
                                    return (
                                        <tr key={prep.id}>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{prep.code}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {procedureName ? procedureName : <span className="text-red-600 font-semibold">No Encontrado</span>}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 truncate max-w-lg" title={prep.instructions}>
                                                {prep.instructions.substring(0, 80)}{prep.instructions.length > 80 ? '...' : ''}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                                <button 
                                                    onClick={() => openPrepModal('edit', prep)} 
                                                    className="p-2 rounded-full text-gray-500 hover:bg-blue-100 hover:text-brand-blue-700 transition-colors"
                                                    title="Editar Preparación"
                                                >
                                                    <PencilIcon className="h-5 w-5"/>
                                                </button>
                                                <button 
                                                    onClick={() => handleDeletePreparation(prep.id)} 
                                                    className="p-2 rounded-full text-gray-500 hover:bg-red-100 hover:text-brand-red-500 transition-colors"
                                                    title="Eliminar Preparación"
                                                >
                                                    <TrashIcon className="h-5 w-5"/>
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                        {(settings.procedurePreparations || []).length === 0 && (
                            <p className="text-center text-gray-500 p-8">No hay preparaciones configuradas. Añada una para comenzar.</p>
                        )}
                    </div>
                </div>
            )}

            <div className="flex justify-end items-center mt-8">
                {isSaved && <p className="text-green-600 mr-4 font-semibold transition-opacity duration-300">¡Configuración guardada!</p>}
                <button
                    onClick={handleSaveSettings}
                    className="px-6 py-2 bg-brand-blue-700 text-white font-semibold rounded-md shadow-sm hover:bg-brand-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-blue-700 transition-all"
                >
                    Guardar Cambios Generales
                </button>
            </div>
        </div>
    );
};

export default SettingsManager;