import React, { useState, useMemo, useEffect } from 'react';
import { Specialist, CupsCode } from '../types';
import AutocompleteInput from './AutocompleteInput';
import { TrashIcon } from './icons/TrashIcon';
import { PlusIcon } from './icons/PlusIcon';

interface SpecialistAuthorizationsProps {
    specialists: Specialist[];
    onSave: (updatedSpecialists: Specialist[]) => void;
    institutionalCupsList: CupsCode[];
}

const SpecialistAuthorizations: React.FC<SpecialistAuthorizationsProps> = ({ specialists, onSave, institutionalCupsList }) => {
    const [localSpecialists, setLocalSpecialists] = useState<Specialist[]>([]);
    const [selectedSpecialistId, setSelectedSpecialistId] = useState<string>('');
    const [cupsToAdd, setCupsToAdd] = useState<CupsCode | null>(null);

    useEffect(() => {
        setLocalSpecialists(JSON.parse(JSON.stringify(specialists)));
    }, [specialists]);

    const selectedSpecialist = useMemo(() => {
        return localSpecialists.find(s => s.id === selectedSpecialistId);
    }, [localSpecialists, selectedSpecialistId]);

    const authorizedCups = useMemo(() => {
        if (!selectedSpecialist) return [];
        const authorizedIds = new Set(selectedSpecialist.authorizedCupsIds || []);
        return institutionalCupsList.filter(cup => authorizedIds.has(cup.id));
    }, [selectedSpecialist, institutionalCupsList]);
    
    const availableCupsToAdd = useMemo(() => {
        if (!selectedSpecialist) return institutionalCupsList;
        const authorizedIds = new Set(selectedSpecialist.authorizedCupsIds || []);
        return institutionalCupsList.filter(cup => !authorizedIds.has(cup.id));
    }, [selectedSpecialist, institutionalCupsList]);

    const handleAddCups = () => {
        if (!cupsToAdd || !selectedSpecialistId) return;

        setLocalSpecialists(prev => 
            prev.map(spec => {
                if (spec.id === selectedSpecialistId) {
                    const updatedIds = Array.from(new Set([...(spec.authorizedCupsIds || []), cupsToAdd.id]));
                    return { ...spec, authorizedCupsIds: updatedIds };
                }
                return spec;
            })
        );
        setCupsToAdd(null);
    };

    const handleRemoveCups = (cupsIdToRemove: string) => {
        if (!selectedSpecialistId) return;

        setLocalSpecialists(prev =>
            prev.map(spec => {
                if (spec.id === selectedSpecialistId) {
                    const updatedIds = (spec.authorizedCupsIds || []).filter(id => id !== cupsIdToRemove);
                    return { ...spec, authorizedCupsIds: updatedIds };
                }
                return spec;
            })
        );
    };

    const handleSaveChanges = () => {
        onSave(localSpecialists);
        alert('Cambios guardados exitosamente.');
    };

    const commonInputStyles = "block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-brand-blue-700 sm:text-sm bg-white text-gray-900";

    return (
        <div className="space-y-6">
            <div className="p-6 bg-white rounded-lg shadow-md border border-gray-200">
                <h3 className="text-xl font-semibold text-brand-blue-800 mb-4">Seleccionar Especialista</h3>
                <select 
                    value={selectedSpecialistId} 
                    onChange={e => setSelectedSpecialistId(e.target.value)}
                    className={commonInputStyles}
                >
                    <option value="">-- Seleccione un médico --</option>
                    {specialists.map(spec => <option key={spec.id} value={spec.id}>{spec.name}</option>)}
                </select>
            </div>

            {selectedSpecialist && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Add Procedures Section */}
                    <div className="p-6 bg-white rounded-lg shadow-md border border-gray-200">
                        <h3 className="text-xl font-semibold text-brand-blue-800 mb-4">Añadir Procedimiento Autorizado</h3>
                        <div className="space-y-2">
                             <AutocompleteInput<CupsCode>
                                label="Buscar Procedimiento (CUPS)"
                                placeholder="Buscar por código o descripción..."
                                items={availableCupsToAdd}
                                value={cupsToAdd}
                                onValueChange={setCupsToAdd}
                                filter={(item, term) => item.proprietaryCode.toLowerCase().includes(term) || item.description.toLowerCase().includes(term)}
                                renderItem={item => `${item.proprietaryCode} - ${item.description}`}
                                displayValue={item => `${item.proprietaryCode} - ${item.description}`}
                            />
                            <div className="text-right">
                                <button
                                    onClick={handleAddCups}
                                    disabled={!cupsToAdd}
                                    className="flex items-center space-x-2 px-4 py-2 bg-brand-blue-700 text-white rounded-md hover:bg-brand-blue-800 transition-colors font-semibold text-sm disabled:bg-gray-400"
                                >
                                    <PlusIcon className="h-5 w-5" />
                                    <span>Añadir</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Authorized Procedures Section */}
                    <div className="p-6 bg-white rounded-lg shadow-md border border-gray-200">
                        <h3 className="text-xl font-semibold text-brand-blue-800 mb-4">Procedimientos Autorizados</h3>
                        <div className="max-h-96 overflow-y-auto pr-2 space-y-2">
                            {authorizedCups.length > 0 ? (
                                authorizedCups.map(cup => (
                                    <div key={cup.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-md border">
                                        <div className="text-sm">
                                            <p className="font-semibold text-gray-800">{cup.description}</p>
                                            <p className="text-xs text-gray-500">{cup.proprietaryCode}</p>
                                        </div>
                                        <button 
                                            onClick={() => handleRemoveCups(cup.id)}
                                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-full"
                                            title="Eliminar autorización"
                                        >
                                            <TrashIcon className="h-5 w-5" />
                                        </button>
                                    </div>
                                ))
                            ) : (
                                <p className="text-center text-gray-500 py-8">Este especialista no tiene procedimientos autorizados.</p>
                            )}
                        </div>
                    </div>
                </div>
            )}
             <div className="flex justify-end mt-4">
                <button
                    onClick={handleSaveChanges}
                    className="px-6 py-2 bg-green-600 text-white font-semibold rounded-md shadow-sm hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-700 transition-all"
                >
                    Guardar Todos los Cambios
                </button>
            </div>
        </div>
    );
};

export default SpecialistAuthorizations;
