

export enum UserRole {
    Agent = 'Agent',
    Scheduler = 'Scheduler',
    Biller = 'Biller',
    Specialist = 'Specialist',
    Contratacion = 'Contratacion',
    Financial = 'Financial',
}

export interface CupsCode {
    id: string;
    proprietaryCode: string; // The clinic's internal code
    code: string; // The standard code for billing/docs
    description: string;
    department: string;
    price?: number; 
}

export interface Plan {
    id: string;
    name: string;
    procedures: CupsCode[];
}

export interface MasterContract {
    id: string;
    name: string;
    contractNumber: string;
    startDate: string;
    endDate: string;
    plans: Plan[];
    isActive?: boolean;
}

export interface Eps {
    id: string;
    name: string;
    nit: string;
    contactPerson: string;
    contactPhone: string;
    address: string;
    city: string;
    email: string;
    contracts: MasterContract[];
}

export interface GenericCode {
    id: string;
    code: string;
    description: string;
}

export interface ProcedurePreparation {
  id: string;
  code: string;
  instructions: string;
}

export interface InstitutionalSettings {
    name: string;
    nit: string;
    address: string;
    contactPhone: string;
    email: string;
    headerLogoBase64: string;
    loginLogoBase64: string;
    dianResolution: string;
    dianResolutionStartDate: string;
    dianResolutionEndDate: string;
    invoicePrefix: string;
    invoiceRangeStart: number;
    invoiceRangeEnd: number;
    nextInvoiceNumber: number;
    currency: string;
    procedurePreparations: ProcedurePreparation[];
}

// --- New Interfaces for Accounting Module ---

export interface AccountingAccount {
    id: string;
    accountNumber: string;
    name: string;
    type: 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense';
}

export interface CostCenter {
    id: string;
    name: string;
    code: string;
    parentId?: string | null; // For sub-centers
}

export interface TaxRule {
    id: string;
    name: string; // e.g., IVA, Retefuente, ReteICA
    rate: number; // Percentage, e.g., 19 for 19%
    type: 'VAT' | 'Withholding' | 'Other';
}

// --- New Interfaces for Agenda Module ---

export enum Specialty {
    Radiology = 'Radiología',
    Cardiology = 'Cardiología',
    Gynecology = 'Ginecología',
    Vascular = 'Vascular',
    NuclearMedicine = 'Medicina Nuclear',
}

export interface Specialist {
    id: string;
    name: string;
    specialty: Specialty;
    authorizedCupsIds?: string[];
}

export enum ResourceType {
    XRay = 'Sala de Rayos X',
    CT = 'Sala de Tomografía',
    Mammography = 'Sala de Mamografía',
    HolterMAPA = 'Sala de Cardiología (Holter/MAPA)',
    StressTest = 'Sala de Pruebas de Esfuerzo y Cardiología No Invasiva',
    NuclearMedicine = 'Sala de Medicina Nuclear',
    Physiotherapy = 'Sala de Fisioterapia',
}

export interface Resource {
    id: string;
    name: string;
    type: ResourceType;
}

export enum AppointmentStatus {
    Available = 'Disponible',
    Booked = 'Reservado', // Corresponds to 'Pendiente'
    Confirmed = 'Confirmado',
    Blocked = 'Bloqueado',
    Completed = 'Completado', // Corresponds to 'Atendida'
}

export enum PaymentMethod {
    Cash = 'EFECTIVO',
    Debit = 'TARJETA DEBITO',
    Credit = 'TARJETA CREDITO',
}

export interface CopayDetails {
    hasCopay: boolean;
    amount?: number;
    paymentMethod?: PaymentMethod;
    amountReceived?: number;
    change?: number;
}

export interface AppointmentDetails {
    patientId: string;
    cupsId: string;
    epsId: string;
    planId: string;
    cie10Id: string;
    authorizationNumber?: string;
    observation?: string;
    copay: CopayDetails;
}

export interface AppointmentSlot {
    id: string;
    startTime: string; // "HH:mm" format
    endTime: string; // "HH:mm" format
    status: AppointmentStatus;
    appointments: AppointmentDetails[];
    blockReason?: string;
}

export interface Agenda {
    id: string; // e.g., "2024-07-31"
    date: string; // YYYY-MM-DD format
    ownerType: 'specialist' | 'resource';
    ownerId: string; // Specialist ID or Resource ID
    slots: AppointmentSlot[];
    isGroup?: boolean;
    capacity?: number;
}

export enum Sex {
    Male = 'MASCULINO',
    Female = 'FEMENINO',
}

export interface Patient {
    id: string; // Document Number
    firstName: string;
    secondName?: string;
    firstLastName: string;
    secondLastName?: string;
    dateOfBirth: string; // YYYY-MM-DD
    birthDepartment: string;
    birthCity: string;
    residenceDepartment: string;
    residenceCity: string;
    address: string;
    phone1: string;
    phone2?: string;
    email: string;
    sex: Sex;
}