

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Eps, MasterContract, Plan, CupsCode } from '../types';
import { PlusIcon } from './icons/PlusIcon';
import { TrashIcon } from './icons/TrashIcon';
import { PencilIcon } from './icons/PencilIcon';
import { SearchIcon } from './icons/SearchIcon';
import { UploadIcon } from './icons/UploadIcon';
import { XIcon } from './icons/XIcon';
import { formatDateToDDMMYYYY, formatDateToYYYYMMDD, parseDDMMYYYY } from '../utils/date';
import DatePickerInput from './DatePickerInput';


type ModalMode = 'createEps' | 'editEps' | 'createContract' | 'editContract' | 'createPlan' | 'editPlan' | 'createProcedure' | 'editProcedure';

interface ModalState {
    isOpen: boolean;
    mode: ModalMode | null;
    data?: any;
}

// Sub-component moved outside for performance optimization
const Section: React.FC<{title: string; buttonLabel: string; onButtonClick: () => void; buttonDisabled?: boolean; children: React.ReactNode;}> = ({ title, buttonLabel, onButtonClick, buttonDisabled = false, children }) => (
    <div className="bg-white rounded-lg shadow-md border border-gray-200">
        <header className="flex justify-between items-center p-4 border-b bg-gray-50 rounded-t-lg">
            <h3 className="text-lg font-semibold text-brand-blue-800">{title}</h3>
            <button onClick={onButtonClick} disabled={buttonDisabled} className="flex items-center space-x-2 text-sm text-brand-blue-600 font-semibold hover:underline disabled:opacity-50 disabled:cursor-not-allowed disabled:no-underline">
                <PlusIcon className="h-4 w-4" />
                <span>{buttonLabel}</span>
            </button>
        </header>
        <div className="p-4">{children}</div>
    </div>
);


const ContractManager: React.FC<{
    epsList: Eps[];
    onSave: (updatedEpsList: Eps[]) => void;
    startWithCreateEps?: boolean;
    allowEpsCreation?: boolean;
}> = ({ epsList, onSave, startWithCreateEps = false, allowEpsCreation = true }) => {
    const [localEpsList, setLocalEpsList] = useState<Eps[]>([]);
    const [selectedEpsId, setSelectedEpsId] = useState<string | null>(null);
    const [selectedContractId, setSelectedContractId] = useState<string | null>(null);
    const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

    const [modalState, setModalState] = useState<ModalState>({ isOpen: false, mode: null, data: null });
    const [formData, setFormData] = useState<any>({});
    const [procedureSearchTerm, setProcedureSearchTerm] = useState('');
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        setLocalEpsList(JSON.parse(JSON.stringify(epsList)));
    }, [epsList]);

    useEffect(() => {
        if (startWithCreateEps) {
            openModal('createEps');
        }
    }, [startWithCreateEps]);
    
    useEffect(() => {
        setSelectedContractId(null);
        setSelectedPlanId(null);
    }, [selectedEpsId]);

    useEffect(() => {
        setSelectedPlanId(null);
    }, [selectedContractId]);

    const sortedEpsListForDropdown = useMemo(() => {
        return [...localEpsList].sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }));
    }, [localEpsList]);

    const selectedEps = useMemo(() => localEpsList.find(e => e.id === selectedEpsId) || null, [localEpsList, selectedEpsId]);
    const selectedContract = useMemo(() => selectedEps?.contracts.find(c => c.id === selectedContractId) || null, [selectedEps, selectedContractId]);
    const selectedPlan = useMemo(() => selectedContract?.plans.find(p => p.id === selectedPlanId) || null, [selectedContract, selectedPlanId]);

    const filteredProcedures = useMemo(() => {
        if (!selectedPlan) return [];
        const term = procedureSearchTerm.toLowerCase();
        if (!term) return selectedPlan.procedures;
        return selectedPlan.procedures.filter(p =>
            p.proprietaryCode.toLowerCase().includes(term) ||
            p.code.toLowerCase().includes(term) ||
            p.description.toLowerCase().includes(term)
        );
    }, [selectedPlan, procedureSearchTerm]);

    const updateEpsList = (updatedList: Eps[]) => {
        setLocalEpsList(updatedList);
        onSave(updatedList);
    };

    const openModal = (mode: ModalMode, data: any = {}) => {
        setModalState({ isOpen: true, mode, data });
        switch (mode) {
            case 'createEps': setFormData({ name: '', nit: '', contactPerson: '', contactPhone: '', address: '', city: '', email: '' }); break;
            case 'editEps': setFormData({ ...data }); break;
            case 'createContract': setFormData({ name: '', contractNumber: '', startDate: '', endDate: '' }); break;
            case 'editContract': setFormData({ 
                ...data,
                startDate: formatDateToYYYYMMDD(data.startDate),
                endDate: formatDateToYYYYMMDD(data.endDate),
            }); break;
            case 'createPlan': setFormData({ name: '' }); break;
            case 'editPlan': setFormData({ ...data }); break;
            case 'createProcedure': setFormData({ proprietaryCode: '', code: '', description: '', department: '', price: '' }); break;
            case 'editProcedure': setFormData({ ...data, price: data.price ?? '' }); break;
        }
    };
    const closeModal = () => setModalState({ isOpen: false, mode: null });

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        // Email should not be uppercased.
        const finalValue = (name === 'email' || e.target.type === 'email') 
            ? value 
            : value.toUpperCase();
        setFormData(prev => ({ ...prev, [name]: finalValue }));
    };

    const handleDateFormChange = (fieldName: string, date: Date | null) => {
        setFormData(prev => ({
            ...prev,
            [fieldName]: date ? date.toISOString().split('T')[0] : '' // Store as YYYY-MM-DD
        }));
    };

    const handleFormSubmit = () => {
        const { mode, data } = modalState;
        let updatedList = JSON.parse(JSON.stringify(localEpsList));
        
        switch (mode) {
            case 'createEps':
                updatedList.push({ id: `eps-${Date.now()}`, ...formData, contracts: [] });
                break;
            case 'editEps':
                updatedList = updatedList.map(e => e.id === data.id ? { ...e, ...formData } : e);
                break;
            case 'createContract':
                const newContract: MasterContract = { 
                    id: `contract-${Date.now()}`, 
                    name: formData.name,
                    contractNumber: formData.contractNumber,
                    startDate: formatDateToDDMMYYYY(formData.startDate),
                    endDate: formatDateToDDMMYYYY(formData.endDate),
                    plans: [], 
                    isActive: true 
                };
                updatedList = updatedList.map(e => e.id === selectedEpsId ? { ...e, contracts: [...e.contracts, newContract] } : e);
                break;
            case 'editContract':
                updatedList = updatedList.map(e => ({ 
                    ...e, 
                    contracts: e.contracts.map(c => 
                        c.id === data.id 
                        ? { 
                            ...c, 
                            name: formData.name,
                            contractNumber: formData.contractNumber, 
                            startDate: formatDateToDDMMYYYY(formData.startDate), 
                            endDate: formatDateToDDMMYYYY(formData.endDate) 
                          } 
                        : c
                    ) 
                }));
                break;
            case 'createPlan':
                const newPlan: Plan = { id: `plan-${Date.now()}`, name: formData.name, procedures: [] };
                updatedList = updatedList.map(e => ({...e, contracts: e.contracts.map(c => c.id === selectedContractId ? { ...c, plans: [...c.plans, newPlan] } : c)}));
                break;
             case 'editPlan':
                updatedList = updatedList.map(e => ({...e, contracts: e.contracts.map(c => ({...c, plans: c.plans.map(p => p.id === data.id ? { ...p, name: formData.name } : p)}))}));
                break;
            case 'createProcedure':
                const newProc: CupsCode = { id: `cups-${Date.now()}`, ...formData, price: parseFloat(formData.price) || 0 };
                updatedList = updatedList.map(e => ({...e, contracts: e.contracts.map(c => ({...c, plans: c.plans.map(p => p.id === selectedPlanId ? { ...p, procedures: [...p.procedures, newProc] } : p)}))}));
                break;
            case 'editProcedure':
                 const editedProc = { ...data, ...formData, price: parseFloat(formData.price) || 0 };
                 updatedList = updatedList.map(e => ({...e, contracts: e.contracts.map(c => ({...c, plans: c.plans.map(p => ({...p, procedures: p.procedures.map(proc => proc.id === data.id ? editedProc : proc)}))}))}));
                break;
        }
        updateEpsList(updatedList);
        closeModal();
    };
    
    const handleDelete = (type: 'contract' | 'plan' | 'procedure', id: string) => {
        if (!window.confirm("¿Está seguro de que desea eliminar este elemento?")) return;
        let updatedList = JSON.parse(JSON.stringify(localEpsList));
        
        if (type === 'contract') {
            updatedList = updatedList.map(e => e.id === selectedEpsId ? { ...e, contracts: e.contracts.filter(c => c.id !== id) } : e);
            if (selectedContractId === id) setSelectedContractId(null);
        } else if (type === 'plan') {
            updatedList = updatedList.map(e => ({...e, contracts: e.contracts.map(c => c.id === selectedContractId ? { ...c, plans: c.plans.filter(p => p.id !== id) } : c)}));
            if (selectedPlanId === id) setSelectedPlanId(null);
        } else if (type === 'procedure') {
            updatedList = updatedList.map(e => ({...e, contracts: e.contracts.map(c => ({...c, plans: c.plans.map(p => p.id === selectedPlanId ? { ...p, procedures: p.procedures.filter(proc => proc.id !== id) } : p)}))}));
        }
        updateEpsList(updatedList);
    };

    const isContractExpired = (contract: MasterContract) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const endDate = parseDDMMYYYY(contract.endDate);
        return endDate ? endDate < today : false;
    };
    const isContractDisabled = (contract: MasterContract) => !(contract.isActive ?? true) || isContractExpired(contract);

    const handleToggleContractActive = (contractId: string, isActive: boolean) => {
        if (!isActive && contractId === selectedContractId) {
            setSelectedPlanId(null);
        }
        const updatedList = localEpsList.map(eps => ({
            ...eps,
            contracts: eps.contracts.map(c => 
                c.id === contractId ? { ...c, isActive } : c
            )
        }));
        updateEpsList(updatedList);
    };

    const handleFileImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file || !selectedContract || !selectedPlanId) return;

        const currentPlan = selectedContract.plans.find(p => p.id === selectedPlanId);
        if (!currentPlan) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = e.target?.result;
                const workbook = (window as any).XLSX.read(data, { type: 'binary' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const json: any[] = (window as any).XLSX.utils.sheet_to_json(worksheet);

                let importedCount = 0;
                let skippedCount = 0;
                let newProcedures: CupsCode[] = [];
                
                const existingCodes = new Set(currentPlan.procedures.map(p => p.proprietaryCode));

                json.forEach((row, index) => {
                    const rowKeys = Object.keys(row).reduce((acc, key) => { acc[key.toLowerCase().trim()] = row[key]; return acc; }, {} as Record<string, any>);
                    
                    const proprietaryCode = rowKeys['cups propio'];
                    const code = rowKeys['cups norma'];
                    const description = rowKeys['nombredel procedimiento'] || rowKeys['nombre del procedimiento'];
                    const department = rowKeys['departamento'];
                    const price = rowKeys['precio'];
                    
                    if (proprietaryCode && code && description && department && !existingCodes.has(String(proprietaryCode))) {
                        newProcedures.push({
                            id: `cups-${Date.now()}-${index}`,
                            proprietaryCode: String(proprietaryCode).trim(),
                            code: String(code).replace(/\./g, '').trim(),
                            description: String(description).trim(),
                            department: String(department).trim(),
                            price: parseFloat(String(price)) || 0
                        });
                        existingCodes.add(String(proprietaryCode));
                        importedCount++;
                    } else {
                        skippedCount++;
                    }
                });

                if (importedCount > 0) {
                     const updatedList = localEpsList.map(eps => ({...eps, contracts: eps.contracts.map(c => ({...c, plans: c.plans.map(p => p.id === selectedPlanId ? { ...p, procedures: [...p.procedures, ...newProcedures] } : p)}))}));
                    updateEpsList(updatedList);
                }
                alert(`Importación completada.\n- ${importedCount} procedimientos añadidos.\n- ${skippedCount} procedimientos omitidos (duplicados o incompletos).`);

            } catch (error) {
                console.error("Error al importar el archivo:", error);
                alert("Ocurrió un error al procesar el archivo.");
            } finally {
                if(event.target) event.target.value = '';
            }
        };
        reader.readAsBinaryString(file);
    };
    
    const commonInputStyles = "block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-brand-blue-700 sm:text-sm bg-white text-gray-900";
    const uppercaseInputStyles = `${commonInputStyles} uppercase`;


    const renderModal = () => {
        if (!modalState.isOpen) return null;

        const getTitle = () => {
            switch (modalState.mode) {
                case 'createEps': return 'Crear Nueva EPS';
                case 'editEps': return 'Editar EPS';
                case 'createContract': return 'Crear Nuevo Contrato';
                case 'editContract': return 'Editar Contrato';
                case 'createPlan': return 'Crear Nuevo Plan';
                case 'editPlan': return 'Editar Plan';
                case 'createProcedure': return 'Añadir Procedimiento';
                case 'editProcedure': return 'Editar Procedimiento';
                default: return '';
            }
        };

        return (
            <div className="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center p-4" onClick={closeModal}>
                <div className="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col transform animate-fade-in-scale" onClick={e => e.stopPropagation()}>
                    <div className="flex justify-between items-center p-5 border-b">
                        <h3 className="text-xl font-semibold text-brand-blue-800">{getTitle()}</h3>
                        <button onClick={closeModal} className="p-1 text-gray-400 hover:text-gray-800 rounded-full hover:bg-gray-100">
                            <XIcon className="h-6 w-6" />
                        </button>
                    </div>
                    <div className="p-6 space-y-4 overflow-y-auto">
                        {(modalState.mode === 'createEps' || modalState.mode === 'editEps') && (<>
                            <input name="name" value={formData.name || ''} onChange={handleFormChange} placeholder="Nombre de la EPS" className={uppercaseInputStyles}/>
                            <input name="nit" value={formData.nit || ''} onChange={handleFormChange} placeholder="NIT" className={uppercaseInputStyles}/>
                            <input name="address" value={formData.address || ''} onChange={handleFormChange} placeholder="Dirección" className={uppercaseInputStyles}/>
                            <input name="city" value={formData.city || ''} onChange={handleFormChange} placeholder="Ciudad" className={uppercaseInputStyles}/>
                            <input name="contactPerson" value={formData.contactPerson || ''} onChange={handleFormChange} placeholder="Persona de Contacto" className={uppercaseInputStyles}/>
                            <input name="contactPhone" value={formData.contactPhone || ''} onChange={handleFormChange} placeholder="Teléfono de Contacto" className={uppercaseInputStyles}/>
                            <input name="email" type="email" value={formData.email || ''} onChange={handleFormChange} placeholder="Correo Electrónico" className={commonInputStyles}/>
                        </>)}
                        {(modalState.mode === 'createContract' || modalState.mode === 'editContract') && (<>
                            <input name="name" value={formData.name || ''} onChange={handleFormChange} placeholder="Nombre del Contrato" className={uppercaseInputStyles} />
                            <input name="contractNumber" value={formData.contractNumber || ''} onChange={handleFormChange} placeholder="Número del Contrato" className={uppercaseInputStyles} />
                            <label className="text-sm font-medium text-gray-700">Fecha de Inicio</label>
                            <DatePickerInput
                                selectedDate={formData.startDate ? new Date(formData.startDate.replace(/-/g, '/')) : null}
                                onDateChange={(date) => handleDateFormChange('startDate', date)}
                            />
                            <label className="text-sm font-medium text-gray-700">Fecha de Fin</label>
                             <DatePickerInput
                                selectedDate={formData.endDate ? new Date(formData.endDate.replace(/-/g, '/')) : null}
                                onDateChange={(date) => handleDateFormChange('endDate', date)}
                            />
                        </>)}
                        {(modalState.mode === 'createPlan' || modalState.mode === 'editPlan') && (<>
                             <input name="name" value={formData.name || ''} onChange={handleFormChange} placeholder="Nombre del Plan" className={uppercaseInputStyles} />
                        </>)}
                        {(modalState.mode === 'createProcedure' || modalState.mode === 'editProcedure') && (<>
                            <input name="proprietaryCode" value={formData.proprietaryCode || ''} onChange={handleFormChange} placeholder="Código Propio" className={uppercaseInputStyles} />
                            <input name="code" value={formData.code || ''} onChange={handleFormChange} placeholder="Código Norma (CUPS)" className={uppercaseInputStyles} />
                            <input name="description" value={formData.description || ''} onChange={handleFormChange} placeholder="Descripción" className={uppercaseInputStyles} />
                            <input name="department" value={formData.department || ''} onChange={handleFormChange} placeholder="Departamento" className={uppercaseInputStyles} />
                            <input name="price" type="number" value={formData.price ?? ''} onChange={handleFormChange} placeholder="Precio" className={commonInputStyles} />
                        </>)}
                    </div>
                    <div className="p-4 border-t bg-gray-50 flex justify-end gap-3">
                        <button onClick={closeModal} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 transition-colors font-semibold">Cancelar</button>
                        <button onClick={handleFormSubmit} className="px-4 py-2 bg-brand-blue-700 text-white rounded-md hover:bg-brand-blue-800 transition-colors font-semibold">Guardar Cambios</button>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-6 font-sans">
            <input type="file" ref={fileInputRef} onChange={handleFileImport} className="hidden" accept=".xlsx, .xls, .csv" />
            {renderModal()}

            {/* EPS Selector */}
            <div className="p-4 bg-white rounded-lg shadow-md border border-gray-200">
                <label htmlFor="eps-select" className="text-sm font-medium text-gray-700 mb-1 block">Entidad (EPS)</label>
                <div className="flex items-center space-x-2">
                    <select id="eps-select" value={selectedEpsId || ''} onChange={(e) => setSelectedEpsId(e.target.value || null)} className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-brand-blue-700 sm:text-sm bg-white text-gray-900">
                        <option value="">-- Elija una EPS para comenzar --</option>
                        {sortedEpsListForDropdown.map(eps => <option key={eps.id} value={eps.id}>{eps.name}</option>)}
                    </select>
                    {allowEpsCreation && <button onClick={() => openModal('createEps')} className="p-2 bg-brand-blue-50 text-brand-blue-600 rounded-full hover:bg-brand-blue-100 flex-shrink-0" title="Crear Nueva EPS"><PlusIcon className="h-5 w-5"/></button>}
                </div>
            </div>
            
            {/* EPS Info Card */}
            {selectedEps && (
                <div className="p-6 bg-white rounded-lg shadow-md border border-gray-200">
                    <div className="flex justify-between items-start mb-4">
                        <h3 className="text-xl font-semibold text-brand-blue-800">Información de la Entidad</h3>
                        <button onClick={() => openModal('editEps', selectedEps)} className="flex items-center space-x-1 text-sm text-brand-blue-600 font-semibold hover:underline">
                            <PencilIcon className="h-4 w-4" />
                            <span>Editar</span>
                        </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 text-sm">
                        <div>
                            <p className="font-semibold text-gray-500">NIT</p>
                            <p className="text-gray-800">{selectedEps.nit || 'N/A'}</p>
                        </div>
                        <div className="lg:col-span-2">
                            <p className="font-semibold text-gray-500">Dirección</p>
                            <p className="text-gray-800">{selectedEps.address || 'N/A'}{selectedEps.city ? `, ${selectedEps.city}` : ''}</p>
                        </div>
                        <div>
                            <p className="font-semibold text-gray-500">Persona de Contacto</p>
                            <p className="text-gray-800">{selectedEps.contactPerson || 'N/A'}</p>
                        </div>
                        <div>
                            <p className="font-semibold text-gray-500">Teléfono</p>
                            <p className="text-gray-800">{selectedEps.contactPhone || 'N/A'}</p>
                        </div>
                        <div className="md:col-span-2">
                            <p className="font-semibold text-gray-500">Correo Electrónico</p>
                            <p className="text-gray-800">{selectedEps.email || 'N/A'}</p>
                        </div>
                    </div>
                </div>
            )}


            {/* Contracts Section */}
            {selectedEps && (
                <Section title="Contratos" buttonLabel="Nuevo Contrato" onButtonClick={() => openModal('createContract')}>
                    <div className="space-y-3">
                        {selectedEps.contracts.map(contract => {
                            const isExpired = isContractExpired(contract);
                            const isDisabled = isContractDisabled(contract);
                            return (
                                <div
                                    key={contract.id}
                                    onClick={() => setSelectedContractId(contract.id)}
                                    className={`p-4 rounded-lg cursor-pointer transition-all group relative border-2 ${selectedContractId === contract.id ? 'bg-brand-blue-50 border-brand-blue-600 shadow-lg' : `bg-white hover:bg-gray-50 border-transparent ${isDisabled ? 'opacity-60 bg-gray-100' : ''}`}`}
                                >
                                    <div className="flex justify-between items-center">
                                        <div className="flex-grow">
                                            <p className="font-semibold text-brand-blue-800">{contract.name}</p>
                                            <p className="text-xs text-gray-500 mt-1">Contrato N°: <span className="font-medium text-gray-700">{contract.contractNumber}</span></p>
                                            <div className={`text-xs mt-1 flex items-center gap-2`}>
                                                {isExpired 
                                                    ? <span className="font-bold px-2 py-0.5 bg-red-100 text-red-700 rounded-full">Expirado</span> 
                                                    : <span className="font-bold px-2 py-0.5 bg-green-100 text-green-700 rounded-full">Vigente</span>
                                                }
                                                 <span className="text-gray-500">{contract.startDate} al {contract.endDate}</span>
                                            </div>
                                        </div>
                                        <div className="flex items-center space-x-4">
                                            <label className="relative inline-flex items-center cursor-pointer" title={contract.isActive ? 'Contrato Habilitado' : 'Contrato Inhabilitado'}>
                                                <input 
                                                    type="checkbox" 
                                                    checked={contract.isActive ?? true}
                                                    onChange={(e) => handleToggleContractActive(contract.id, e.target.checked)}
                                                    className="sr-only peer" 
                                                    disabled={isExpired}
                                                />
                                                <div className={`w-11 h-6 bg-gray-200 rounded-full peer peer-focus:ring-2 peer-focus:ring-brand-blue-100 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all ${isExpired ? 'cursor-not-allowed' : ''} peer-checked:bg-brand-blue-700`}></div>
                                            </label>
                                            <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button onClick={(e) => { e.stopPropagation(); openModal('editContract', contract); }} className="p-2 rounded-full hover:bg-gray-200 text-gray-600"><PencilIcon className="h-5 w-5"/></button>
                                                <button onClick={(e) => { e.stopPropagation(); handleDelete('contract', contract.id); }} className="p-2 rounded-full hover:bg-gray-200 text-gray-600"><TrashIcon className="h-5 w-5"/></button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </Section>
            )}

             {/* Plans Section */}
             {selectedContract && !isContractDisabled(selectedContract) && (
                <Section title="Planes del Contrato" buttonLabel="Nuevo Plan" onButtonClick={() => openModal('createPlan')} buttonDisabled={isContractDisabled(selectedContract)}>
                    <div className="space-y-3">
                        {selectedContract.plans.map(plan => (
                             <div
                                key={plan.id}
                                onClick={() => setSelectedPlanId(plan.id)}
                                className={`p-4 rounded-lg cursor-pointer transition-all group relative border-2 flex justify-between items-center ${selectedPlanId === plan.id ? 'bg-brand-blue-50 border-brand-blue-600 shadow-lg' : 'bg-white hover:bg-gray-50 border-transparent'}`}
                            >
                                <p className="font-semibold text-brand-blue-800">{plan.name}</p>
                                <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={(e) => { e.stopPropagation(); openModal('editPlan', plan); }} className="p-2 rounded-full hover:bg-gray-200 text-gray-600"><PencilIcon className="h-5 w-5"/></button>
                                    <button onClick={(e) => { e.stopPropagation(); handleDelete('plan', plan.id); }} className="p-2 rounded-full hover:bg-gray-200 text-gray-600"><TrashIcon className="h-5 w-5"/></button>
                                </div>
                            </div>
                        ))}
                         {selectedContract.plans.length === 0 && <p className="text-center text-gray-500 p-4">Este contrato no tiene planes. Puede añadir uno para empezar.</p>}
                    </div>
                </Section>
            )}

             {/* Procedures Section */}
             {selectedPlan && selectedContract && !isContractDisabled(selectedContract) && (
                <Section title={`Procedimientos del Plan: ${selectedPlan.name}`} buttonLabel="Añadir Procedimiento" onButtonClick={() => openModal('createProcedure')} buttonDisabled={isContractDisabled(selectedContract!)}>
                     <div className="flex items-center space-x-2 mb-4">
                        <div className="relative flex-grow">
                            <input type="text" placeholder="Buscar por código o descripción..." value={procedureSearchTerm} onChange={e => setProcedureSearchTerm(e.target.value)} className={`${commonInputStyles} pl-10`} />
                            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                        </div>
                        <button onClick={() => fileInputRef.current?.click()} disabled={isContractDisabled(selectedContract!)} className="p-2 text-gray-500 hover:bg-gray-200 rounded-full disabled:opacity-50" title="Importar CUPS desde Excel"><UploadIcon className="h-5 w-5"/></button>
                    </div>
                    <div className="space-y-2 max-h-[calc(100vh-450px)] overflow-y-auto pr-2">
                        {filteredProcedures.map(proc => (
                            <div key={proc.id} className="p-3 rounded-md group flex items-center justify-between hover:bg-gray-50 transition-colors">
                                {/* Left side: Description and hover actions */}
                                <div className="flex items-center flex-1 min-w-0">
                                    <div className="flex-1 min-w-0">
                                        <p className="font-semibold text-sm text-gray-800 truncate" title={proc.description}>
                                            <span className="font-bold text-brand-blue-700">[{proc.proprietaryCode}]</span> {proc.code} - {proc.description}
                                        </p>
                                        <p className="text-xs text-gray-500">{proc.department}</p>
                                    </div>
                                </div>
                                
                                {/* Right side: Price and actions */}
                                <div className="ml-4 flex-shrink-0 flex items-center space-x-4">
                                    <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => openModal('editProcedure', proc)} disabled={isContractDisabled(selectedContract!)} className="p-1 text-gray-600 hover:text-yellow-600 disabled:opacity-50"><PencilIcon className="h-4 w-4"/></button>
                                        <button onClick={() => handleDelete('procedure', proc.id)} disabled={isContractDisabled(selectedContract!)} className="p-1 text-gray-600 hover:text-red-600 disabled:opacity-50"><TrashIcon className="h-4 w-4"/></button>
                                    </div>
                                    <span className="font-bold text-sm bg-brand-blue-100 text-brand-blue-800 px-3 py-1 rounded-full w-32 text-center">
                                        {proc.price !== undefined ? `$${proc.price.toLocaleString('es-CO')}` : 'N/A'}
                                    </span>
                                </div>
                            </div>
                        ))}
                        {filteredProcedures.length === 0 && <p className="text-center text-gray-500 p-4">No se encontraron procedimientos para este plan.</p>}
                    </div>
                </Section>
            )}
        </div>
    );
};

export default ContractManager;