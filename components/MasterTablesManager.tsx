
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { CupsCode, GenericCode } from '../types';
import { PlusIcon } from './icons/PlusIcon';
import { TrashIcon } from './icons/TrashIcon';
import { PencilIcon } from './icons/PencilIcon';
import { SearchIcon } from './icons/SearchIcon';
import { XIcon } from './icons/XIcon';
import { UploadIcon } from './icons/UploadIcon';


type TableType = 'institutional' | 'ordering' | 'cie10';
type ModalMode = 'create' | 'edit';

interface MasterTablesManagerProps {
    institutionalCupsList: CupsCode[];
    orderingCupsList: GenericCode[];
    cie10Codes: GenericCode[];
    onSaveInstitutionalCups: (updatedList: CupsCode[]) => void;
    onSaveOrderingCups: (updatedList: GenericCode[]) => void;
    onSaveCie10Codes: (updatedList: GenericCode[]) => void;
}

const ITEMS_PER_PAGE = 50;

const MasterTablesManager: React.FC<MasterTablesManagerProps> = ({
    institutionalCupsList,
    orderingCupsList,
    cie10Codes,
    onSaveInstitutionalCups,
    onSaveOrderingCups,
    onSaveCie10Codes
}) => {
    const [activeTab, setActiveTab] = useState<TableType>('institutional');
    const [localInstitutionalCups, setLocalInstitutionalCups] = useState<CupsCode[]>([]);
    const [localOrderingCups, setLocalOrderingCups] = useState<GenericCode[]>([]);
    const [localCie10Codes, setLocalCie10Codes] = useState<GenericCode[]>([]);
    
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState<ModalMode>('create');
    const [formData, setFormData] = useState<any>({});
    const fileInputRef = useRef<HTMLInputElement>(null);


    useEffect(() => {
        setLocalInstitutionalCups(JSON.parse(JSON.stringify(institutionalCupsList)));
    }, [institutionalCupsList]);
    useEffect(() => {
        setLocalOrderingCups(JSON.parse(JSON.stringify(orderingCupsList)));
    }, [orderingCupsList]);
    useEffect(() => {
        setLocalCie10Codes(JSON.parse(JSON.stringify(cie10Codes)));
    }, [cie10Codes]);
    
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, activeTab]);

    const tabs: { key: TableType; label: string }[] = [
        { key: 'institutional', label: 'CUPS Institucionales' },
        { key: 'ordering', label: 'CUPS de Ordenamiento' },
        { key: 'cie10', label: 'Códigos CIE-10' },
    ];

    const currentList = useMemo(() => {
        switch (activeTab) {
            case 'institutional': return localInstitutionalCups;
            case 'ordering': return localOrderingCups;
            case 'cie10': return localCie10Codes;
        }
    }, [activeTab, localInstitutionalCups, localOrderingCups, localCie10Codes]);

    const filteredList = useMemo(() => {
        const term = searchTerm.toLowerCase();
        if (!term) {
            return currentList;
        }

        switch (activeTab) {
            case 'institutional':
                return (currentList as CupsCode[]).filter(item =>
                    item.proprietaryCode.toLowerCase().includes(term) ||
                    item.code.toLowerCase().includes(term) ||
                    item.description.toLowerCase().includes(term) ||
                    item.department.toLowerCase().includes(term)
                );
            case 'ordering':
            case 'cie10':
                return (currentList as GenericCode[]).filter(item =>
                    item.code.toLowerCase().includes(term) ||
                    item.description.toLowerCase().includes(term)
                );
            default:
                return [];
        }
    }, [currentList, searchTerm, activeTab]);
    
    const paginatedList = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredList.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredList, currentPage]);

    const totalPages = Math.ceil(filteredList.length / ITEMS_PER_PAGE);

    const openModal = (mode: ModalMode, data: any = {}) => {
        setModalMode(mode);
        setFormData(mode === 'create' ? {} : { ...data });
        setIsModalOpen(true);
    };
    const closeModal = () => setIsModalOpen(false);

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        const finalValue = value.toUpperCase();
        setFormData({ ...formData, [name]: finalValue });
    };

    const handleSave = () => {
        let updatedList;
        if (modalMode === 'create') {
            const newItem = { ...formData, id: `code-${Date.now()}` };
            updatedList = [...currentList, newItem];
        } else {
            updatedList = currentList.map(item => item.id === formData.id ? { ...item, ...formData } : item);
        }

        switch (activeTab) {
            case 'institutional': 
                onSaveInstitutionalCups(updatedList as CupsCode[]);
                break;
            case 'ordering':
                onSaveOrderingCups(updatedList as GenericCode[]);
                break;
            case 'cie10':
                onSaveCie10Codes(updatedList as GenericCode[]);
                break;
        }
        closeModal();
    };

    const handleDelete = (id: string) => {
        if (!window.confirm('¿Está seguro de que desea eliminar este código?')) return;
        const updatedList = currentList.filter(item => item.id !== id);
        switch (activeTab) {
            case 'institutional': onSaveInstitutionalCups(updatedList as CupsCode[]); break;
            case 'ordering': onSaveOrderingCups(updatedList as GenericCode[]); break;
            case 'cie10': onSaveCie10Codes(updatedList as GenericCode[]); break;
        }
    };
    
    const handleFileImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file || activeTab !== 'institutional') return;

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
                const newProcedures: CupsCode[] = [];
                
                const existingCodes = new Set(localInstitutionalCups.map(p => p.proprietaryCode));

                json.forEach((row, index) => {
                    const rowKeys = Object.keys(row).reduce((acc, key) => { acc[key.toLowerCase().trim()] = row[key]; return acc; }, {} as Record<string, any>);
                    
                    const proprietaryCode = rowKeys['cups propio'];
                    const code = rowKeys['cups norma'];
                    const description = rowKeys['nombredel procedimiento'] || rowKeys['nombre del procedimiento'];
                    const department = rowKeys['departamento'];
                    
                    if (proprietaryCode && code && description && department && !existingCodes.has(String(proprietaryCode))) {
                        newProcedures.push({
                            id: `cups-master-${Date.now()}-${index}`,
                            proprietaryCode: String(proprietaryCode).trim(),
                            code: String(code).replace(/\./g, '').trim(),
                            description: String(description).trim(),
                            department: String(department).trim(),
                        });
                        existingCodes.add(String(proprietaryCode));
                        importedCount++;
                    } else {
                        skippedCount++;
                    }
                });

                if (importedCount > 0) {
                    onSaveInstitutionalCups([...localInstitutionalCups, ...newProcedures]);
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

    
    const renderModal = () => (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center p-4" onClick={closeModal}>
            <div className="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col transform animate-fade-in-scale" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b">
                    <h3 className="text-xl font-semibold text-brand-blue-800">{modalMode === 'create' ? 'Añadir Código' : 'Editar Código'}</h3>
                    <button onClick={closeModal} className="p-1 text-gray-400 hover:text-gray-800 rounded-full hover:bg-gray-100"><XIcon className="h-6 w-6" /></button>
                </div>
                <div className="p-6 space-y-4 overflow-y-auto">
                    {activeTab === 'institutional' && (
                        <>
                            <input name="proprietaryCode" value={formData.proprietaryCode || ''} onChange={handleFormChange} placeholder="Código Propio" className={uppercaseInputStyles} />
                             <input name="code" value={formData.code || ''} onChange={handleFormChange} placeholder="Código Norma" className={uppercaseInputStyles} />
                            <input name="description" value={formData.description || ''} onChange={handleFormChange} placeholder="Descripción" className={uppercaseInputStyles} />
                            <input name="department" value={formData.department || ''} onChange={handleFormChange} placeholder="Departamento" className={uppercaseInputStyles} />
                        </>
                    )}
                    {activeTab !== 'institutional' && (
                         <>
                            <input name="code" value={formData.code || ''} onChange={handleFormChange} placeholder="Código" className={uppercaseInputStyles} />
                            <input name="description" value={formData.description || ''} onChange={handleFormChange} placeholder="Descripción" className={uppercaseInputStyles} />
                        </>
                    )}
                </div>
                <div className="p-4 border-t bg-gray-50 flex justify-end gap-3">
                    <button onClick={closeModal} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 transition-colors font-semibold">Cancelar</button>
                    <button onClick={handleSave} className="px-4 py-2 bg-brand-blue-700 text-white rounded-md hover:bg-brand-blue-800 transition-colors font-semibold">Guardar Cambios</button>
                </div>
            </div>
        </div>
    );
    
    return (
        <div className="bg-white rounded-lg shadow-md border border-gray-200">
            <input type="file" ref={fileInputRef} onChange={handleFileImport} className="hidden" accept=".xlsx, .xls, .csv" />
            {isModalOpen && renderModal()}
            <div className="border-b border-gray-200">
                <nav className="-mb-px flex space-x-6 px-6" aria-label="Tabs">
                    {tabs.map(tab => (
                        <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                            className={`${activeTab === tab.key ? 'border-brand-blue-700 text-brand-blue-700' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}
                             whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}>
                            {tab.label}
                        </button>
                    ))}
                </nav>
            </div>

            <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                    <div className="relative flex-grow max-w-lg">
                        <input type="text" placeholder="Buscar por código o descripción..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className={`${commonInputStyles} pl-10`} />
                        <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                    </div>
                    <div className="flex items-center space-x-2">
                         {activeTab === 'institutional' && (
                            <button onClick={() => fileInputRef.current?.click()} className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors font-semibold text-sm">
                                <UploadIcon className="h-5 w-5"/>
                                <span>Importar</span>
                            </button>
                        )}
                        <button onClick={() => openModal('create')} className="flex items-center space-x-2 px-4 py-2 bg-brand-blue-700 text-white rounded-md hover:bg-brand-blue-800 transition-colors font-semibold text-sm">
                            <PlusIcon className="h-5 w-5" />
                            <span>Añadir Nuevo</span>
                        </button>
                    </div>
                </div>
                
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                {activeTab === 'institutional' ? (
                                    <>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cód. Propio</th>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Código Norma</th>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Descripción</th>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Departamento</th>
                                    </>
                                ) : (
                                    <>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Código</th>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Descripción</th>
                                    </>
                                )}
                                <th scope="col" className="relative px-6 py-3"><span className="sr-only">Acciones</span></th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {paginatedList.map(item => (
                                <tr key={item.id}>
                                    {activeTab === 'institutional' ? (
                                        <>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{(item as CupsCode).proprietaryCode}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{(item as CupsCode).code}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{(item as CupsCode).description}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{(item as CupsCode).department}</td>
                                        </>
                                    ) : (
                                        <>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{(item as GenericCode).code}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{(item as GenericCode).description}</td>
                                        </>
                                    )}
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                        <button onClick={() => openModal('edit', item)} className="p-1 text-gray-500 hover:text-brand-blue-700"><PencilIcon className="h-5 w-5"/></button>
                                        <button onClick={() => handleDelete(item.id)} className="p-1 text-gray-500 hover:text-brand-red-500"><TrashIcon className="h-5 w-5"/></button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                     {filteredList.length === 0 && (
                        <p className="text-center text-gray-500 p-8">No se encontraron resultados.</p>
                    )}
                </div>
                {totalPages > 1 && (
                    <div className="flex items-center justify-between mt-4">
                        <button 
                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))} 
                            disabled={currentPage === 1}
                            className="px-4 py-2 bg-white border border-gray-300 text-sm font-medium rounded-md text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >
                            Anterior
                        </button>
                        <span className="text-sm text-gray-700">
                            Página {currentPage} de {totalPages}
                        </span>
                        <button 
                            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} 
                            disabled={currentPage === totalPages}
                            className="px-4 py-2 bg-white border border-gray-300 text-sm font-medium rounded-md text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >
                            Siguiente
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default MasterTablesManager;