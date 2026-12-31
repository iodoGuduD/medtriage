export enum RiskLevel {
  RED = 'Vermelho',
  ORANGE = 'Laranja',
  YELLOW = 'Amarelo',
  GREEN = 'Verde',
  BLUE = 'Azul',
  PENDING = 'Pendente'
}

export enum SlotSuggestion {
  SHORT = 'curto_prazo',
  MEDIUM = 'medio_prazo',
  LONG = 'longo_prazo',
  NONE = 'indeterminado'
}

export interface VitalSigns {
  bp_systolic: string;
  bp_diastolic: string;
  heart_rate: string;
  temp: string;
  spo2: string;
}

export interface TriageResponse {
  classificacao: RiskLevel;
  justificativa_curta: string;
  sugestao_slot_agenda: SlotSuggestion;
  alerta_seguranca: boolean;
  mensagem_ao_paciente: string;
  precisa_mais_info: boolean;
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface PatientData {
  name: string;
  age: string;
  gender: string;
  susCardOrCpf?: string;
  phone?: string;
  familyHistory: string;
  personalHistory: string;
  medications: string;
  generalNotes: string;
  painScale: number;
  vitals: VitalSigns;
}

// ==========================================
// 1. UNIDADES DE SAÚDE (HEALTH UNITS)
// ==========================================
export type HealthUnitType = 'UBS' | 'UPA' | 'Farmácia' | 'Centro de Saúde' | 'Hospital';

export interface HealthUnit {
  id: string;
  name: string;
  cnes: string; // Cadastro Nacional de Estabelecimentos de Saúde (7 dígitos)
  type: HealthUnitType;
  address: string;
  city: string;
  state: string;
  phone: string;
  operatingHours: string;
  active: boolean;
  createdAt: number;
}

// ==========================================
// 2. USUÁRIOS PERMITIDOS (ALLOWED USERS / AUTH)
// ==========================================
export type UserRole = 
  | 'Administrador' 
  | 'Médico' 
  | 'Enfermeiro Triador' 
  | 'Farmacêutico' 
  | 'Recepcionista';

export type AccessLevel = 'admin' | 'clinical' | 'operator' | 'readonly';

export interface AllowedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  registry: string; // CRM, COREN, CRF, etc.
  unitId: string; // Vinculação com a Unidade de Saúde
  unitName?: string;
  accessLevel: AccessLevel;
  status: 'Ativo' | 'Inativo';
  pin: string; // PIN numérico para login rápido em estação/totem
  lastLogin?: number | null;
  createdAt: number;
}

// ==========================================
// 3. TRABALHADORES DISPONÍVEIS (HEALTH WORKERS)
// ==========================================
export interface HealthProfessional {
  id: string;
  name: string;
  role: 'Médico' | 'Enfermeiro';
  registry: string; // Ex: CRM-SP 189204 ou COREN-SP 430129
  specialty: string;
  room: string;
  status: 'Disponível' | 'Em Atendimento' | 'Pausa' | 'Offline';
  assignedPatientsCount: number;
  unitId?: string; // Vinculação com a Unidade de Saúde
  unitName?: string;
  shift?: 'Manhã' | 'Tarde' | 'Noite' | 'Plantão 24h';
  phone?: string;
  createdAt?: number;
}

export type AppMode = 'unit' | 'kiosk';

export interface HealthUnitSession {
  unitId?: string;
  unitName: string;
  unitType: HealthUnitType;
  stationCode: string;
  operatorName: string;
  operatorRole: 'Farmacêutico' | 'Enfermeiro Triador' | 'Médico' | 'Administrador' | 'Recepcionista';
  operatorRegistry: string;
  loginTimestamp: number;
  appMode: AppMode; // 'unit' = Painel da Unidade / Profissional; 'kiosk' = Tablet Autoatendimento do Paciente
  kioskExitPin?: string; // PIN para retornar ao painel da unidade (padrão: 1234)
}

export interface ClinicalConsistencyAnalysis {
  status: 'Consistente' | 'Atenção' | 'Inconsistência Severa';
  score_confiabilidade: number; // 0 a 100
  discrepancia_fisiologica: boolean;
  detalhes_fisiologicos: string;
  alerta_busca_atestado: boolean;
  justificativa_para_medico: string;
  recomendacoes_medicas: string[];
}

// ==========================================
// 4. PACIENTES NA FILA (QUEUED PATIENTS)
// ==========================================
export type PatientQueueStatus = 
  | 'Aguardando Atendimento' 
  | 'Chamado' 
  | 'Em Consulta' 
  | 'Concluído' 
  | 'Cancelado';

export interface CompleteTriageRecord {
  id: string;
  ticketNumber?: string; // Ex: MF-01, URG-04
  timestamp: number;
  patient: PatientData;
  manchester: TriageResponse;
  consistency: ClinicalConsistencyAnalysis;
  unitId?: string;
  unitName?: string;
  assignedDoctorId?: string; // ID do profissional (Doutor ou Enfermeiro)
  assignedDoctorName?: string;
  assignedWorkerRole?: 'Médico' | 'Enfermeiro';
  status: PatientQueueStatus;
  calledAt?: number;
  consultationStartedAt?: number;
  consultationEndedAt?: number;
}

// ==========================================
// 5. BANCO DE DADOS COMPLETO & SNAPSHOT
// ==========================================
export interface DatabaseSnapshot {
  version: string;
  exportedAt: number;
  units: HealthUnit[];
  users: AllowedUser[];
  workers: HealthProfessional[];
  queue: CompleteTriageRecord[];
}
