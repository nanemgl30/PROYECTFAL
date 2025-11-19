import React, { useState, useEffect, useMemo } from 'react';
import { AccountingAccount, CostCenter, TaxRule } from '../types';
import { PlusIcon } from './icons/PlusIcon';
import { TrashIcon } from './icons/TrashIcon';
import { PencilIcon } from './icons/PencilIcon';
import { SearchIcon } from './icons/SearchIcon';
import { XIcon } from './icons/XIcon';

type TableType = 'accounts' | 'costCenters' | 'taxes';
type ModalMode = 'create' | 'edit';

interface AccountingManagerProps {
    accountingAccounts: AccountingAccount[];
    costCenters: CostCenter[];
    taxRules: TaxRule[];
    onSaveAccountingAccounts: (updatedList: AccountingAccount[]) => void;
    onSaveCostCenters: (updatedList: CostCenter[]) => void;
    onSaveTaxRules: (updatedList: TaxRule[]) => void;
}

// Define a recursive type for cost centers with children. Using the T[] syntax
// for arrays is safer within .tsx files to avoid parsing issues.
type CostCenterWithChildren = CostCenter & { children: CostCenterWithChildren[] };

const AccountingManager: React.FC<AccountingManagerProps> = ({
    accountingAccounts,
    costCenters,
    taxRules,
    onSaveAccountingAccounts,
    onSaveCostCenters,
    onSaveTaxRules
}) => {
    const [activeTab, setActiveTab] = useState<TableType>('accounts');
    const [localAccounts, setLocalAccounts] = useState<AccountingAccount[]>([]);
    const [localCostCenters, setLocalCostCenters] = useState<CostCenter[]>([]);
    const [localTaxRules, setLocalTaxRules] = useState<TaxRule[]>([]);
    
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState<ModalMode>('create');
    const [formData, setFormData] = useState<any>({});

    useEffect(() => { setLocalAccounts(JSON.parse(JSON.stringify(accountingAccounts))); }, [accountingAccounts]);
    useEffect(() => { setLocalCostCenters(JSON.parse(JSON.stringify(costCenters))); }, [costCenters]);
    useEffect(() => { setLocalTaxRules(JSON.parse(JSON.stringify(taxRules))); }, [taxRules]);

    const tabs: { key: TableType; label: string }[] = [
        { key: 'accounts', label: 'Cuentas Contables' },
        { key: 'costCenters', label: 'Centros de Costo' },
        { key: 'taxes', label: 'Impuestos y Retenciones' },
    ];

    const { currentList, onSave } = useMemo(() => {
        switch (activeTab) {
            case 'accounts': return { currentList: localAccounts, onSave: onSaveAccountingAccounts };
            case 'costCenters': return { currentList: localCostCenters, onSave: onSaveCostCenters };
            case 'taxes': return { currentList: localTaxRules, onSave: onSaveTaxRules };
            default: return { currentList: [], onSave: () => {} }; // Should not be reached
        }
    }, [activeTab, localAccounts, localCostCenters, localTaxRules, onSaveAccountingAccounts, onSaveCostCenters, onSaveTaxRules]);

    const filteredList = useMemo(() => {
        const term = searchTerm.toLowerCase();
        if (!term) return currentList;
        return currentList.filter(item => 
            Object.values(item).some(val => String(val).toLowerCase().includes(term))
        );
    }, [currentList, searchTerm]);
    
    const costCentersHierarchy = useMemo(() => {
        const hierarchy: (CostCenter & { depth: number })[] = [];
        const map = new Map<string, CostCenterWithChildren>();
        const roots: CostCenterWithChildren[] = [];
    
        // Initialize map with children array
        localCostCenters.forEach(cc => {
            map.set(cc.id, { ...cc, children: [] });
        });
    
        // Populate children and find roots
        localCostCenters.forEach(cc => {
            if (cc.parentId && map.has(cc.parentId)) {
                const parent = map.get(cc.parentId);
                const currentNode = map.get(cc.id);
                if (parent && currentNode) {
                  parent.children.push(currentNode);
                }
            } else {
                const currentNode = map.get(cc.id);
                if(currentNode) {
                  roots.push(currentNode);
                }
            }
        });
    
        // Flatten the hierarchy for rendering
        const buildFlatHierarchy = (nodes: CostCenterWithChildren[], depth: number) => {
            nodes.forEach(node => {
                hierarchy.push({ ...node, depth });
                if (node.children.length > 0) {
                    buildFlatHierarchy(node.children, depth + 1);
                }
            });
        };
    
        buildFlatHierarchy(roots, 0);
        return hierarchy;
    }, [localCostCenters]);
    
    const filteredCostCentersHierarchy = useMemo(() => {
        const term = searchTerm.toLowerCase();
        if (!term) return costCentersHierarchy;
        return costCentersHierarchy.filter(item =>
            item.code.toLowerCase().includes(term) ||
            item.name.toLowerCase().includes(term)
        );
    }, [costCentersHierarchy, searchTerm]);

    const openModal = (mode: ModalMode, data: any = {}) => {
        setModalMode(mode);
        setFormData(mode === 'create' ? {} : { ...data });
        setIsModalOpen(true);
    };
    const closeModal = () => setIsModalOpen(false);

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const finalValue = type === 'select-one' ? value : value.toUpperCase();
        setFormData({ ...formData, [name]: finalValue });
    };

    const handleSave = () => {
        let updatedList;
        const processedData = { ...formData };
        
        if (activeTab === 'taxes' && typeof processedData.rate !== 'undefined') {
            processedData.rate = parseFloat(String(processedData.rate)) || 0;
        }

        if (modalMode === 'create') {
            const newItem = { ...processedData, id: `item-${Date.now()}` };
            updatedList = [...currentList, newItem];
        } else {
            updatedList = currentList.map(item => 
                item.id === processedData.id 
                ? { ...item, ...processedData } 
                : item
            );
        }
        onSave(updatedList as any);
        closeModal();
    };

    const handleDelete = (id: string) => {
        if (!window.confirm('¿Está seguro de que desea eliminar este elemento?')) return;
        const updatedList = currentList.filter(item => item.id !== id);
        onSave(updatedList as any);
    };
    
    const translateAccountType = (type: AccountingAccount['type']) => {
        const translations: Record<AccountingAccount['type'], string> = {
            'Asset': 'Activo',
            'Liability': 'Pasivo',
            'Equity': 'Patrimonio',
            'Revenue': 'Ingreso',
            'Expense': 'Gasto'
        };
        return translations[type] || type;
    };
    
    const commonInputStyles = "block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-brand-blue-700 sm:text-sm bg-white text-gray-900";
    const uppercaseInputStyles = `${commonInputStyles} uppercase`;

    
    const renderModal = () => (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center p-4" onClick={closeModal}>
            <div className="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col transform animate-fade-in-scale" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b">
                    <h3 className="text-xl font-semibold text-brand-blue-800">{modalMode === 'create' ? 'Añadir Nuevo Elemento' : 'Editar Elemento'}</h3>
                    <button onClick={closeModal} className="p-1 text-gray-400 hover:text-gray-800 rounded-full hover:bg-gray-100"><XIcon className="h-6 w-6" /></button>
                </div>
                <div className="p-6 space-y-4 overflow-y-auto">
                    {activeTab === 'accounts' && <>
                        <input name="accountNumber" value={formData.accountNumber || ''} onChange={handleFormChange} placeholder="Número de Cuenta" className={uppercaseInputStyles} />
                        <input name="name" value={formData.name || ''} onChange={handleFormChange} placeholder="Nombre de la Cuenta" className={uppercaseInputStyles} />
                        <select name="type" value={formData.type || ''} onChange={handleFormChange} className={commonInputStyles}>
                            <option value="">-- Seleccione un tipo --</option>
                            <option value="Asset">Activo</option>
                            <option value="Liability">Pasivo</option>
                            <option value="Equity">Patrimonio</option>
                            <option value="Revenue">Ingreso</option>
                            <option value="Expense">Gasto</option>
                        </select>
                    </>}
                    {activeTab === 'costCenters' && <>
                        <input name="code" value={formData.code || ''} onChange={handleFormChange} placeholder="Código" className={uppercaseInputStyles} />
                        <input name="name" value={formData.name || ''} onChange={handleFormChange} placeholder="Nombre del Centro de Costo" className={uppercaseInputStyles} />
                        <select name="parentId" value={formData.parentId || ''} onChange={handleFormChange} className={commonInputStyles}>
                            <option value="">-- Ninguno (Principal) --</option>
                            {localCostCenters.filter(c => c.id !== formData.id).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                    </>}
                     {activeTab === 'taxes' && <>
                        <input name="name" value={formData.name || ''} onChange={handleFormChange} placeholder="Nombre (ej. IVA 19%)" className={uppercaseInputStyles} />
                        <input name="rate" type="number" step="0.01" value={formData.rate || ''} onChange={handleFormChange} placeholder="Tasa (%)" className={commonInputStyles} />
                        <select name="type" value={formData.type || ''} onChange={handleFormChange} className={commonInputStyles}>
                            <option value="">-- Seleccione un tipo --</option>
                            <option value="VAT">IVA</option>
                            <option value="Withholding">Retención</option>
                            <option value="Other">Otro</option>
                        </select>
                    </>}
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
                        <input type="text" placeholder="Buscar..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className={`${commonInputStyles} pl-10`} />
                        <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                    </div>
                    <button onClick={() => openModal('create')} className="flex items-center space-x-2 px-4 py-2 bg-brand-blue-700 text-white rounded-md hover:bg-brand-blue-800 transition-colors font-semibold text-sm">
                        <PlusIcon className="h-5 w-5" />
                        <span>Añadir Nuevo</span>
                    </button>
                </div>
                
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                {activeTab === 'accounts' && <>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Número</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tipo</th>
                                </>}
                                 {activeTab === 'costCenters' && <>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Código</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre</th>
                                </>}
                                {activeTab === 'taxes' && <>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tasa (%)</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tipo</th>
                                </>}
                                <th scope="col" className="relative px-6 py-3"><span className="sr-only">Acciones</span></th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                             {activeTab === 'costCenters' ? 
                                filteredCostCentersHierarchy.map(item => (
                                <tr key={item.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.code}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500" style={{ paddingLeft: `${1.5 + item.depth * 1.5}rem` }}>{item.depth > 0 && '↳ '}{item.name}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                        <button onClick={() => openModal('edit', item)} className="p-1 text-gray-500 hover:text-brand-blue-700"><PencilIcon className="h-5 w-5"/></button>
                                        <button onClick={() => handleDelete(item.id)} className="p-1 text-gray-500 hover:text-brand-red-500"><TrashIcon className="h-5 w-5"/></button>
                                    </td>
                                </tr>
                                ))
                             : filteredList.map(item => (
                                <tr key={item.id}>
                                    {activeTab === 'accounts' && <>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{(item as AccountingAccount).accountNumber}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{(item as AccountingAccount).name}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{translateAccountType((item as AccountingAccount).type)}</td>
                                    </>}
                                    {activeTab === 'taxes' && <>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{(item as TaxRule).name}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{(item as TaxRule).rate}%</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{(item as TaxRule).type}</td>
                                    </>}
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                        <button onClick={() => openModal('edit', item)} className="p-1 text-gray-500 hover:text-brand-blue-700"><PencilIcon className="h-5 w-5"/></button>
                                        <button onClick={() => handleDelete(item.id)} className="p-1 text-gray-500 hover:text-brand-red-500"><TrashIcon className="h-5 w-5"/></button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                     {((activeTab === 'costCenters' && filteredCostCentersHierarchy.length === 0) || (activeTab !== 'costCenters' && filteredList.length === 0)) && 
                        <p className="text-center text-gray-500 p-8">No se encontraron resultados.</p>
                     }
                </div>
            </div>
        </div>
    );
};

export default AccountingManager;