import React, { useState, useRef, useEffect } from 'react';
import { 
  processConversationalTriage, 
  evaluateClinicalConsistency 
} from './services/geminiService';
import { 
  Message, 
  PatientData, 
  TriageResponse, 
  RiskLevel, 
  VitalSigns, 
  SlotSuggestion,
  HealthUnitSession,
  HealthProfessional,
  CompleteTriageRecord,
  ClinicalConsistencyAnalysis
} from './types';
import { RiskBadge } from './components/RiskBadge';
import { StationLoginModal } from './components/StationLoginModal';
import { TriageQueueView } from './components/TriageQueueView';
import { StaffRosterView } from './components/StaffRosterView';
import { ConsistencyCard } from './components/ConsistencyCard';
import { MedicalRecordDetailModal } from './components/MedicalRecordDetailModal';
import { PatientKioskView } from './components/PatientKioskView';
import { DatabaseManagementView } from './components/DatabaseManagementView';
import { dbService } from './services/databaseService';
import { 
  Building2, 
  UserCheck, 
  Users, 
  PlusCircle, 
  Stethoscope, 
  Send, 
  Heart, 
  Activity, 
  Thermometer, 
  Wind, 
  ArrowRight, 
  Clock, 
  ShieldAlert, 
  CheckCircle2, 
  RotateCcw,
  Sun,
  Moon,
  ChevronRight,
  Sparkles,
  Tablet,
  LayoutDashboard,
  Lock,
  Database
} from 'lucide-react';

const INITIAL_VITALS: VitalSigns = {
  bp_systolic: '120',
  bp_diastolic: '80',
  heart_rate: '74',
  temp: '36.5',
  spo2: '98',
};

const INITIAL_PATIENT: PatientData = {
  name: '',
  age: '',
  gender: 'Masculino',
  susCardOrCpf: '',
  familyHistory: '',
  personalHistory: '',
  medications: '',
  generalNotes: '',
  painScale: 2,
  vitals: INITIAL_VITALS,
};

// Dados pré-carregados de escala de plantão
const INITIAL_STAFF: HealthProfessional[] = [
  {
    id: 'med-1',
    name: 'Dr. Lucas Ramos',
    role: 'Médico',
    registry: 'CRM-SP 142.809',
    specialty: 'Clínica Geral & Emergência',
    room: 'Consultório 01',
    status: 'Disponível',
    assignedPatientsCount: 1
  },
  {
    id: 'med-2',
    name: 'Dra. Beatriz Nogueira',
    role: 'Médico',
    registry: 'CRM-SP 198.341',
    specialty: 'Medicina de Família',
    room: 'Consultório 02',
    status: 'Disponível',
    assignedPatientsCount: 1
  },
  {
    id: 'enf-1',
    name: 'Enf. Juliana Pires',
    role: 'Enfermeiro',
    registry: 'COREN-SP 210.981',
    specialty: 'Classificação de Risco & Procedimentos',
    room: 'Sala de Acolhimento 01',
    status: 'Disponível',
    assignedPatientsCount: 0
  }
];

// Dados pré-carregados de fila para demonstração clínica imediata
const INITIAL_QUEUE_SAMPLE: CompleteTriageRecord[] = [
  {
    id: 'triage-101',
    timestamp: Date.now() - 18 * 60 * 1000, // 18 minutos atrás
    patient: {
      name: 'Carlos Eduardo Mendes',
      age: '54',
      gender: 'Masculino',
      susCardOrCpf: '728.192.839-00',
      familyHistory: 'Hipertensão arterial e infarto precoce paterno',
      personalHistory: 'Tabagista ativo, dislipidemia',
      medications: 'Losartana 50mg',
      generalNotes: 'Desconforto precordial em aperto com irradiação para MSE há 40 minutos.',
      painScale: 7,
      vitals: {
        bp_systolic: '158',
        bp_diastolic: '96',
        heart_rate: '104',
        temp: '36.4',
        spo2: '94'
      }
    },
    manchester: {
      classificacao: RiskLevel.ORANGE,
      justificativa_curta: 'Desconforto precordial atípico com sudorese, taquicardia e SpO2 limítrofe.',
      sugestao_slot_agenda: SlotSuggestion.SHORT,
      alerta_seguranca: true,
      mensagem_ao_paciente: 'Carlos, identificamos alteração na sua oxigenação e pressão arterial. Sua prioridade é Laranja (Muito Urgente). Encaminhando para avaliação imediata.',
      precisa_mais_info: false
    },
    consistency: {
      status: 'Consistente',
      score_confiabilidade: 95,
      discrepancia_fisiologica: false,
      detalhes_fisiologicos: 'Compatibilidade autonômica evidente: dor moderada a severa (7/10) com taquicardia reflexa (FC: 104 bpm) e hipertensão reativa (PA: 158/96 mmHg).',
      alerta_busca_atestado: false,
      justificativa_para_medico: 'Quadro clínico de alta prioridade com coerência fisiológica. Realizar ECG em até 10 minutos.',
      recomendacoes_medicas: [
        'Eletrocardiograma de 12 derivações imediato (Protocolo Dor Torácica).',
        'Acesso venoso periférico calibroso e monitorização contínua.'
      ]
    },
    assignedDoctorId: 'med-1',
    assignedDoctorName: 'Dr. Lucas Ramos (Consultório 01)',
    status: 'Aguardando Atendimento'
  },
  {
    id: 'triage-102',
    timestamp: Date.now() - 32 * 60 * 1000, // 32 minutos atrás
    patient: {
      name: 'Renan Silveira Castro',
      age: '28',
      gender: 'Masculino',
      susCardOrCpf: '419.028.114-88',
      familyHistory: 'Nenhum',
      personalHistory: 'Nenhum histórico grave',
      medications: 'Nenhuma',
      generalNotes: 'Relata lombalgia insuportável e solicita atestado de 3 dias para justificar ausência.',
      painScale: 10,
      vitals: {
        bp_systolic: '118',
        bp_diastolic: '76',
        heart_rate: '64',
        temp: '36.6',
        spo2: '99'
      }
    },
    manchester: {
      classificacao: RiskLevel.VERDE ? RiskLevel.GREEN : RiskLevel.GREEN,
      justificativa_curta: 'Lombalgia sem déficit motor agudo e sinais vitais estritamente normais.',
      sugestao_slot_agenda: SlotSuggestion.MEDIUM,
      alerta_seguranca: false,
      mensagem_ao_paciente: 'Renan, seus sinais vitais estão excelentes e estáveis. Sua classificação é Verde (Pouco Urgente). Aguarde chamada em painel.',
      precisa_mais_info: false
    },
    consistency: {
      status: 'Inconsistência Severa',
      score_confiabilidade: 35,
      discrepancia_fisiologica: true,
      detalhes_fisiologicos: 'Discrepância autonômica acentuada: dor máxima declarada (10/10), contudo FC de 64 bpm e PA 118/76 mmHg sem qualquer taquicardia ou ativação simpática. Foco explícito em benefício secundário (atestado de 3 dias).',
      alerta_busca_atestado: true,
      justificativa_para_medico: 'ATENÇÃO MÉDICA CONFIDENCIAL: Paciente insiste repetidamente em atestado de múltiplos dias. Parâmetros hemodinâmicos basais normais. Recomenda-se exame físico objetivo com testes de distração.',
      recomendacoes_medicas: [
        'Teste de Lasègue passivo confrontado com Lasègue sentado (manobra de distração).',
        'Avaliar marcha espontânea e facilidade ao despir-se/calçar sapatos.',
        'Emitir preferencialmente Declaração de Comparecimento com horário da triagem e consulta, caso não se comprove limitação funcional.'
      ]
    },
    assignedDoctorId: 'med-2',
    assignedDoctorName: 'Dra. Beatriz Nogueira (Consultório 02)',
    status: 'Aguardando Atendimento'
  }
];

export default function App() {
  // Autenticação de Estação e Equipe
  const [session, setSession] = useState<HealthUnitSession | null>(() => {
    try {
      const saved = localStorage.getItem('medtriage_session');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [activeStaff, setActiveStaff] = useState<HealthProfessional[]>(() => {
    dbService.initialize();
    return dbService.getWorkers();
  });

  const [queue, setQueue] = useState<CompleteTriageRecord[]>(() => {
    dbService.initialize();
    return dbService.getQueue();
  });

  const [isStationModalOpen, setIsStationModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'triage' | 'queue' | 'staff' | 'database'>('triage');

  // Estado para PIN de saída do modo Kiosk (Totem do paciente)
  const [showKioskPinPrompt, setShowKioskPinPrompt] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  // Triagem em andamento
  const [patient, setPatient] = useState<PatientData>(INITIAL_PATIENT);
  const [triageStep, setTriageStep] = useState<'info' | 'clinical' | 'chat' | 'completed'>('info');
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [finalTriage, setFinalTriage] = useState<TriageResponse | null>(null);
  const [currentConsistency, setCurrentConsistency] = useState<ClinicalConsistencyAnalysis | null>(null);
  const [selectedDoctorForNewPatient, setSelectedDoctorForNewPatient] = useState<string>('');

  // Modal de Detalhes Médicos Confidenciais
  const [selectedRecordForDetail, setSelectedRecordForDetail] = useState<CompleteTriageRecord | null>(null);

  // Modo Escuro
  const [isDarkMode, setIsDarkMode] = useState(() => {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const scrollRef = useRef<HTMLDivElement>(null);

  // Sincronização localStorage
  useEffect(() => {
    if (session) {
      localStorage.setItem('medtriage_session', JSON.stringify(session));
    }
  }, [session]);

  useEffect(() => {
    localStorage.setItem('medtriage_staff', JSON.stringify(activeStaff));
  }, [activeStaff]);

  useEffect(() => {
    localStorage.setItem('medtriage_queue', JSON.stringify(queue));
  }, [queue]);

  useEffect(() => {
    const handleDbChange = () => {
      setActiveStaff(dbService.getWorkers());
      setQueue(dbService.getQueue());
    };
    window.addEventListener('medtriage_db_changed', handleDbChange);
    return () => window.removeEventListener('medtriage_db_changed', handleDbChange);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Completar Login da Estação
  const handleCompleteLogin = (newSession: HealthUnitSession, staff: HealthProfessional[]) => {
    setSession(newSession);
    setActiveStaff(staff);
    setIsStationModalOpen(false);
  };

  const handleVitalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPatient(prev => ({
      ...prev,
      vitals: { ...prev.vitals, [name]: value }
    }));
  };

  const handleInfoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (patient.name && patient.age) {
      setTriageStep('clinical');
    }
  };

  const startChat = (e: React.FormEvent) => {
    e.preventDefault();
    const v = patient.vitals;
    if (!v.bp_systolic || !v.bp_diastolic || !v.heart_rate || !v.temp || !v.spo2) {
      alert("Por favor, preencha todos os parâmetros de sinais vitais coletados.");
      return;
    }

    setTriageStep('chat');
    const initialMsg: Message = {
      role: 'assistant',
      content: `Olá, ${patient.name}. Seus sinais vitais foram registrados com sucesso (${v.bp_systolic}/${v.bp_diastolic} mmHg, FC: ${v.heart_rate} bpm, SpO2: ${v.spo2}%). Agora, por favor, me descreva o que você está sentindo hoje, há quanto tempo começou e o que te trouxe ao atendimento.`,
      timestamp: Date.now()
    };
    setMessages([initialMsg]);

    // Análise preliminar de consistência com os dados do acolhimento
    const prelimConsistency = evaluateClinicalConsistency(patient, patient.generalNotes || '');
    setCurrentConsistency(prelimConsistency);

    // Seleção padrão do primeiro médico com menor fila
    if (activeStaff.length > 0) {
      setSelectedDoctorForNewPatient(activeStaff[0].id);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg: Message = { role: 'user', content: input, timestamp: Date.now() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    try {
      const historyLog = newMessages.map(m => ({ role: m.role, content: m.content }));
      
      // 1. Processa a classificação de Manchester via Gemini (com fallback clínico)
      const result = await processConversationalTriage(historyLog, patient);
      
      // 2. Análise confidencial de consistência clínica e atestado
      const chatFullText = newMessages.map(m => m.content).join(' ');
      const consistencyResult = evaluateClinicalConsistency(patient, chatFullText);
      setCurrentConsistency(consistencyResult);

      const assistantMsg: Message = {
        role: 'assistant',
        content: result.mensagem_ao_paciente,
        timestamp: Date.now()
      };

      setMessages(prev => [...prev, assistantMsg]);
      
      if (!result.precisa_mais_info) {
        setFinalTriage(result);
        setTriageStep('completed');
      }
    } catch (error) {
      console.error(error);
      alert("Houve uma instabilidade no processamento. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  // Finalizar e encaminhar paciente para a fila do médico ou enfermeiro
  const handleDispatchToQueue = () => {
    if (!finalTriage || !currentConsistency) return;

    const assignedDoc = activeStaff.find(s => s.id === selectedDoctorForNewPatient);

    const record: CompleteTriageRecord = {
      id: `trg-${Date.now()}`,
      ticketNumber: `MF-${Date.now().toString().slice(-4)}`,
      timestamp: Date.now(),
      patient: { ...patient },
      manchester: finalTriage,
      consistency: currentConsistency,
      unitId: session?.unitId || 'unit-1',
      unitName: session?.unitName || 'UBS Central',
      assignedDoctorId: selectedDoctorForNewPatient || activeStaff[0]?.id,
      assignedDoctorName: assignedDoc ? `${assignedDoc.name} (${assignedDoc.room})` : undefined,
      assignedWorkerRole: assignedDoc?.role || 'Médico',
      status: 'Aguardando Atendimento'
    };

    dbService.addPatientToQueue(record);

    // Limpar formulário e ir para a fila
    resetTriageForm();
    setActiveTab('queue');
  };

  const resetTriageForm = () => {
    setPatient(INITIAL_PATIENT);
    setTriageStep('info');
    setMessages([]);
    setInput('');
    setFinalTriage(null);
    setCurrentConsistency(null);
  };

  // Atualização de status da fila
  const handleUpdateRecordStatus = (recordId: string, newStatus: CompleteTriageRecord['status']) => {
    const updated = dbService.updatePatientStatus(recordId, newStatus);
    if (selectedRecordForDetail && selectedRecordForDetail.id === recordId && updated) {
      setSelectedRecordForDetail(updated);
    }
  };

  // Reatribuição de médico ou enfermeiro
  const handleReassignDoctor = (recordId: string, newDoctorId: string) => {
    const updated = dbService.reassignPatient(recordId, newDoctorId);
    if (selectedRecordForDetail && selectedRecordForDetail.id === recordId && updated) {
      setSelectedRecordForDetail(updated);
    }
  };

  // Handler de Triagem Finalizada pelo Paciente no Tablet Autoatendimento
  const handleKioskFinishTriage = (
    patientData: PatientData, 
    manchesterResult: TriageResponse, 
    consistencyResult: ClinicalConsistencyAnalysis,
    assignedDoctorId?: string
  ) => {
    const assignedDoc = activeStaff.find(s => s.id === assignedDoctorId) || activeStaff[0];

    const record: CompleteTriageRecord = {
      id: `trg-${Date.now()}`,
      ticketNumber: `TOT-${Date.now().toString().slice(-4)}`,
      timestamp: Date.now(),
      patient: patientData,
      manchester: manchesterResult,
      consistency: consistencyResult,
      unitId: session?.unitId || 'unit-1',
      unitName: session?.unitName || 'UBS Central',
      assignedDoctorId: assignedDoc?.id,
      assignedDoctorName: assignedDoc ? `${assignedDoc.name} (${assignedDoc.room})` : undefined,
      assignedWorkerRole: assignedDoc?.role || 'Médico',
      status: 'Aguardando Atendimento'
    };

    dbService.addPatientToQueue(record);
  };

  // Verificação de PIN para desbloquear modo unidade
  const handleVerifyKioskPin = (e: React.FormEvent) => {
    e.preventDefault();
    const correctPin = session?.kioskExitPin || '1234';
    if (pinInput === correctPin || pinInput === '1234') {
      setSession(prev => prev ? { ...prev, appMode: 'unit' } : null);
      setShowKioskPinPrompt(false);
      setPinInput('');
      setPinError(false);
    } else {
      setPinError(true);
      setPinInput('');
    }
  };

  // Alternar para modo Kiosk diretamente do painel da unidade
  const handleSwitchToKioskMode = () => {
    setSession(prev => prev ? { ...prev, appMode: 'kiosk' } : null);
  };

  // Se não estiver logado no posto, exige a tela de acesso único do terminal
  const isSessionRequired = !session || isStationModalOpen;

  // Se a sessão estiver configurada para o Modo Paciente (Tablet Kiosk), renderiza o autoatendimento
  if (session && session.appMode === 'kiosk' && !isSessionRequired) {
    return (
      <>
        {/* Modal para digitar o PIN do operador e voltar ao painel da unidade */}
        {showKioskPinPrompt && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl max-w-sm w-full p-6 shadow-2xl animate-in zoom-in-95">
              <div className="w-12 h-12 rounded-xl bg-blue-600/20 text-blue-400 flex items-center justify-center mx-auto mb-3">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-center">Acesso da Equipe de Saúde</h3>
              <p className="text-xs text-slate-400 text-center mt-1 mb-4">
                Digite o PIN de segurança para sair do modo tablet e acessar o painel de atendimento (Padrão: 1234).
              </p>

              <form onSubmit={handleVerifyKioskPin} className="space-y-4">
                <div>
                  <input
                    type="password"
                    maxLength={6}
                    autoFocus
                    value={pinInput}
                    onChange={e => { setPinInput(e.target.value); setPinError(false); }}
                    placeholder="••••"
                    className="w-full text-center text-2xl font-mono tracking-widest px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {pinError && (
                    <span className="text-xs text-red-400 block text-center mt-1">
                      PIN incorreto. Tente novamente.
                    </span>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { setShowKioskPinPrompt(false); setPinInput(''); setPinError(false); }}
                    className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                  >
                    Confirmar
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <PatientKioskView
          session={session}
          activeStaff={activeStaff}
          onFinishTriage={handleKioskFinishTriage}
          onRequestExitKiosk={() => setShowKioskPinPrompt(true)}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      
      {/* Modal Obrigatório de Login da Estação */}
      {isSessionRequired && (
        <StationLoginModal
          currentSession={session}
          activeStaff={activeStaff}
          onCompleteLogin={handleCompleteLogin}
        />
      )}

      {/* Modal de Detalhe Prontuário Confidencial */}
      {selectedRecordForDetail && (
        <MedicalRecordDetailModal
          record={selectedRecordForDetail}
          activeStaff={activeStaff}
          onClose={() => setSelectedRecordForDetail(null)}
          onUpdateStatus={(newStatus) => handleUpdateRecordStatus(selectedRecordForDetail.id, newStatus)}
          onReassignDoctor={(doctorId) => handleReassignDoctor(selectedRecordForDetail.id, doctorId)}
        />
      )}

      {/* TOP BAR CONTRACT: 1 Row, 3 Zones */}
      <header className="sticky top-0 z-40 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-8">
          
          {/* Zone 1: Single text element wordmark */}
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-black text-sm shadow-xs">
              M
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white block leading-tight">
                MedTriage Pro
              </span>
              <span className="text-[11px] text-slate-500 font-mono block">
                {session ? `${session.unitName} · ${session.stationCode}` : 'Aguardando Autenticação'}
              </span>
            </div>
          </div>

          {/* Zone 2: Navigation Links */}
          <nav className="flex items-center gap-1 sm:gap-2">
            <button
              onClick={() => setActiveTab('triage')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                activeTab === 'triage'
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Nova Triagem</span>
            </button>

            <button
              onClick={() => setActiveTab('queue')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                activeTab === 'queue'
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Fila de Atendimento</span>
              {queue.length > 0 && (
                <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-blue-600 text-white font-bold">
                  {queue.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('staff')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                activeTab === 'staff'
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Stethoscope className="w-3.5 h-3.5" />
              <span>Escala de Plantão ({activeStaff.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('database')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                activeTab === 'database'
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Banco de Dados</span>
            </button>
          </nav>

          {/* Zone 3: Operator & Station Control */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Botão de Alternância Direta para o Modo Tablet do Paciente */}
            <button
              onClick={handleSwitchToKioskMode}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 transition-colors flex items-center gap-1.5 shadow-xs whitespace-nowrap shrink-0"
              title="Colocar o dispositivo no modo Tablet Autoatendimento do Paciente"
            >
              <Tablet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden sm:inline">Modo Tablet (Paciente)</span>
            </button>

            {session && (
              <div className="hidden lg:flex items-center gap-2 text-right">
                <div>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {session.operatorName}
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">
                    {session.operatorRole} · {session.operatorRegistry}
                  </div>
                </div>
                <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 flex items-center justify-center font-bold text-xs">
                  <UserCheck className="w-3.5 h-3.5" />
                </div>
              </div>
            )}

            <button
              onClick={() => setIsStationModalOpen(true)}
              className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors whitespace-nowrap shrink-0"
              title="Trocar Unidade, Operador ou Escala"
            >
              Estação
            </button>

            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
              title="Alternar Tema"
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT VIEWPORT */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex-1">
        
        {/* TAB 1: NOVA TRIAGEM */}
        {activeTab === 'triage' && (
          <div className="max-w-4xl mx-auto space-y-6">
            
            {/* Steps indicator bar */}
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
              <div className={`flex items-center gap-2 ${triageStep === 'info' ? 'text-blue-600 dark:text-blue-400 font-bold' : ''}`}>
                <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-mono">1</span>
                <span>Identificação do Paciente</span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-700" />
              <div className={`flex items-center gap-2 ${triageStep === 'clinical' ? 'text-blue-600 dark:text-blue-400 font-bold' : ''}`}>
                <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-mono">2</span>
                <span>Sinais Vitais & Dor</span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-700" />
              <div className={`flex items-center gap-2 ${triageStep === 'chat' || triageStep === 'completed' ? 'text-blue-600 dark:text-blue-400 font-bold' : ''}`}>
                <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-mono">3</span>
                <span>Entrevista Manchester & Parecer</span>
              </div>
            </div>

            {/* STEP 1: INFO */}
            {triageStep === 'info' && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs">
                <div className="mb-6">
                  <span className="text-xs uppercase tracking-wider font-semibold text-blue-600 dark:text-blue-400">
                    Acolhimento Primário
                  </span>
                  <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
                    Dados do Paciente
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Coleta de cadastro para vinculação ao sistema de prontuário e chamada médica.
                  </p>
                </div>

                <form onSubmit={handleInfoSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                      Nome Completo do Paciente *
                    </label>
                    <input
                      required
                      type="text"
                      value={patient.name}
                      onChange={e => setPatient({ ...patient, name: e.target.value })}
                      placeholder="Nome civil do paciente"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        Idade *
                      </label>
                      <input
                        required
                        type="number"
                        min="0"
                        max="125"
                        value={patient.age}
                        onChange={e => setPatient({ ...patient, age: e.target.value })}
                        placeholder="Ex: 38"
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        Gênero
                      </label>
                      <select
                        value={patient.gender}
                        onChange={e => setPatient({ ...patient, gender: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option>Masculino</option>
                        <option>Feminino</option>
                        <option>Outro / Não Declarado</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        Cartão SUS ou CPF
                      </label>
                      <input
                        type="text"
                        value={patient.susCardOrCpf || ''}
                        onChange={e => setPatient({ ...patient, susCardOrCpf: e.target.value })}
                        placeholder="Ex: 000.000.000-00"
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                      Queixa Principal Declarada no Balcão
                    </label>
                    <input
                      type="text"
                      value={patient.generalNotes}
                      onChange={e => setPatient({ ...patient, generalNotes: e.target.value })}
                      placeholder="Ex: Refere dor de garganta e febre; ou dor nas costas forte para justificar falta"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="pt-4 flex justify-end">
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-xs flex items-center gap-2"
                    >
                      <span>Avançar para Sinais Vitais</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* STEP 2: CLINICAL DATA & VITALS */}
            {triageStep === 'clinical' && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-xs">
                <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <span className="text-xs uppercase tracking-wider font-semibold text-blue-600 dark:text-blue-400">
                      Paciente: {patient.name} ({patient.age} anos)
                    </span>
                    <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
                      Sinais Vitais e Histórico Clínico
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Coleta obrigatória efetuada pelo profissional de triagem antes da entrevista.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setTriageStep('info')}
                    className="text-xs text-slate-500 hover:text-slate-800 underline"
                  >
                    Voltar aos Dados
                  </button>
                </div>

                <form onSubmit={startChat} className="space-y-6">
                  {/* Grid de Sinais Vitais */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-3 flex items-center gap-1.5">
                      <Activity className="w-4 h-4 text-blue-500" />
                      <span>Parâmetros Vitais Objetivos *</span>
                    </h4>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      <div>
                        <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                          PA Sistólica
                        </label>
                        <div className="relative">
                          <input
                            required
                            type="number"
                            name="bp_systolic"
                            value={patient.vitals.bp_systolic}
                            onChange={handleVitalChange}
                            placeholder="120"
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono outline-none"
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">mmHg</span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                          PA Diastólica
                        </label>
                        <div className="relative">
                          <input
                            required
                            type="number"
                            name="bp_diastolic"
                            value={patient.vitals.bp_diastolic}
                            onChange={handleVitalChange}
                            placeholder="80"
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono outline-none"
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">mmHg</span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                          Freq. Cardíaca
                        </label>
                        <div className="relative">
                          <input
                            required
                            type="number"
                            name="heart_rate"
                            value={patient.vitals.heart_rate}
                            onChange={handleVitalChange}
                            placeholder="75"
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono outline-none"
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">bpm</span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                          Temperatura
                        </label>
                        <div className="relative">
                          <input
                            required
                            type="text"
                            name="temp"
                            value={patient.vitals.temp}
                            onChange={handleVitalChange}
                            placeholder="36.5"
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono outline-none"
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">°C</span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                          Saturação SpO2
                        </label>
                        <div className="relative">
                          <input
                            required
                            type="number"
                            name="spo2"
                            value={patient.vitals.spo2}
                            onChange={handleVitalChange}
                            placeholder="98"
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono outline-none"
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">%</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Escala Visual Analógica de Dor */}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Escala Subjetiva de Dor (EVA: 0 a 10)
                      </label>
                      <span className={`text-base font-bold font-mono px-2 py-0.5 rounded ${
                        patient.painScale >= 8 ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300' :
                        patient.painScale >= 5 ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' :
                        'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                      }`}>
                        {patient.painScale} / 10 · {
                          patient.painScale === 0 ? 'Sem dor' :
                          patient.painScale <= 3 ? 'Dor leve' :
                          patient.painScale <= 7 ? 'Dor moderada' : 'Dor severa / extrema'
                        }
                      </span>
                    </div>

                    <input
                      type="range"
                      min="0"
                      max="10"
                      step="1"
                      value={patient.painScale}
                      onChange={e => setPatient({ ...patient, painScale: parseInt(e.target.value, 10) })}
                      className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-600"
                    />

                    <div className="flex justify-between text-[11px] text-slate-400 font-mono mt-1">
                      <span>0 (Sem dor)</span>
                      <span>5 (Moderada)</span>
                      <span>10 (Pior dor imaginável)</span>
                    </div>
                  </div>

                  {/* Histórico clínico */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        Antecedentes Pessoais (Comorbidades)
                      </label>
                      <input
                        type="text"
                        value={patient.personalHistory}
                        onChange={e => setPatient({ ...patient, personalHistory: e.target.value })}
                        placeholder="Ex: Diabetes tipo 2, Hipertensão, Asma"
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        Medicamentos em Uso Regular
                      </label>
                      <input
                        type="text"
                        value={patient.medications}
                        onChange={e => setPatient({ ...patient, medications: e.target.value })}
                        placeholder="Ex: Enalapril 10mg, Metformina 850mg"
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none"
                      />
                    </div>
                  </div>

                  <div className="pt-4 flex justify-between items-center">
                    <button
                      type="button"
                      onClick={() => setTriageStep('info')}
                      className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-800"
                    >
                      Voltar
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-xs flex items-center gap-2"
                    >
                      <span>Iniciar Entrevista Manchester</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* STEP 3 & 4: CHAT & FINAL TRIAGE RESULT */}
            {(triageStep === 'chat' || triageStep === 'completed') && (
              <div className="space-y-6">
                
                {/* Paciente Header Bar */}
                <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs text-slate-500">Paciente em Triagem:</span>
                    <div className="font-bold text-slate-900 dark:text-white">
                      {patient.name} ({patient.age} anos · {patient.gender})
                    </div>
                  </div>

                  <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                    <span className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800">
                      PA: {patient.vitals.bp_systolic}/{patient.vitals.bp_diastolic}
                    </span>
                    <span className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800">
                      FC: {patient.vitals.heart_rate} bpm
                    </span>
                    <span className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800">
                      SpO2: {patient.vitals.spo2}%
                    </span>
                    <span className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800">
                      Dor: {patient.painScale}/10
                    </span>
                  </div>
                </div>

                {/* Final Triage Summary if ready */}
                {triageStep === 'completed' && finalTriage && currentConsistency && (
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-md space-y-5 animate-in fade-in duration-200">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 mb-1">
                        <CheckCircle2 className="w-4 h-4" />
                        Classificação Concluída pelo Protocolo de Manchester
                      </span>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        Resultado Oficial da Triagem
                      </h3>
                    </div>

                    <RiskBadge level={finalTriage.classificacao} size="lg" />

                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                      <span className="font-bold text-slate-700 dark:text-slate-300 block mb-0.5">
                        Justificativa Técnica Manchester:
                      </span>
                      <p className="text-slate-600 dark:text-slate-400">
                        {finalTriage.justificativa_curta}
                      </p>
                    </div>

                    {/* Ficha confidencial de consistência */}
                    <ConsistencyCard
                      analysis={currentConsistency}
                      patient={patient}
                      triage={finalTriage}
                      isDoctorView={true}
                    />

                    {/* Seleção do Médico de Plantão e Encaminhamento */}
                    <div className="p-4 bg-blue-50/70 dark:bg-blue-950/20 rounded-xl border border-blue-200 dark:border-blue-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300 block mb-1">
                          Direcionamento do Consultório
                        </span>
                        <div className="flex items-center gap-2">
                          <Stethoscope className="w-4 h-4 text-blue-600" />
                          <select
                            value={selectedDoctorForNewPatient}
                            onChange={e => setSelectedDoctorForNewPatient(e.target.value)}
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                          >
                            {activeStaff.map(s => (
                              <option key={s.id} value={s.id}>
                                {s.name} ({s.room} · {s.specialty})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={resetTriageForm}
                          className="px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900"
                        >
                          Descartar / Reiniciar
                        </button>
                        <button
                          type="button"
                          onClick={handleDispatchToQueue}
                          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-md flex items-center gap-2"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Encaminhar para Fila do Consultório</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Chat Container */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col h-[460px] overflow-hidden">
                  
                  {/* Messages Area */}
                  <div ref={scrollRef} className="flex-1 p-4 md:p-6 overflow-y-auto space-y-4">
                    {messages.map((m, idx) => (
                      <div
                        key={idx}
                        className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                            m.role === 'user'
                              ? 'bg-blue-600 text-white rounded-br-xs shadow-xs'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-bl-xs border border-slate-200 dark:border-slate-700/60'
                          }`}
                        >
                          <div className="text-[10px] font-semibold opacity-75 uppercase tracking-wider mb-1">
                            {m.role === 'user' ? patient.name : 'Triagem Médica Manchester'}
                          </div>
                          <div>{m.content}</div>
                        </div>
                      </div>
                    ))}

                    {isLoading && (
                      <div className="flex justify-start">
                        <div className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-2xl px-4 py-3 text-xs flex items-center gap-2 border border-slate-200 dark:border-slate-700">
                          <Activity className="w-4 h-4 animate-spin text-blue-600" />
                          <span>Processando critérios de gravidade e consistência clínica...</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Suggestion Chips */}
                  {triageStep === 'chat' && (
                    <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center gap-1.5 overflow-x-auto text-xs">
                      <span className="text-[11px] text-slate-400 shrink-0">Exemplos rápidos:</span>
                      <button
                        type="button"
                        onClick={() => setInput("Começou hoje de manhã uma dor de cabeça forte e enjoo contínuo.")}
                        className="px-2 py-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400 shrink-0 text-[11px]"
                      >
                        Cefaleia e náuseas
                      </button>
                      <button
                        type="button"
                        onClick={() => setInput("Sinto aperto forte no peito há 30 minutos com falta de ar.")}
                        className="px-2 py-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400 shrink-0 text-[11px]"
                      >
                        Desconforto precordial
                      </button>
                      <button
                        type="button"
                        onClick={() => setInput("Estou com dor nas costas terrível e preciso de atestado para hoje.")}
                        className="px-2 py-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-red-400 shrink-0 text-[11px]"
                      >
                        Teste: Pedido de atestado
                      </button>
                    </div>
                  )}

                  {/* Input Form */}
                  <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2">
                    <input
                      type="text"
                      disabled={isLoading || triageStep === 'completed'}
                      value={input}
                      onChange={e => setInput(e.target.value)}
                      placeholder={triageStep === 'completed' ? "Triagem finalizada." : "Descreva os sintomas, tempo de início e intensidade..."}
                      className="flex-1 px-4 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={isLoading || !input.trim() || triageStep === 'completed'}
                      className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs transition-all"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Enviar</span>
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: FILA DE ATENDIMENTO */}
        {activeTab === 'queue' && (
          <TriageQueueView
            queue={queue}
            activeStaff={activeStaff}
            onSelectRecordForDetail={setSelectedRecordForDetail}
            onUpdateRecordStatus={handleUpdateRecordStatus}
            onReassignDoctor={handleReassignDoctor}
            onOpenNewTriage={() => setActiveTab('triage')}
          />
        )}

        {/* TAB 3: ESCALA DE PLANTÃO */}
        {activeTab === 'staff' && (
          <StaffRosterView
            staffList={activeStaff}
            queue={queue}
            onUpdateStaffStatus={(staffId, newStatus) => {
              dbService.updateWorkerStatus(staffId, newStatus);
            }}
            onAddStaff={(newMember) => {
              dbService.addWorker(newMember);
            }}
          />
        )}

        {/* TAB 4: BANCO DE DADOS & GESTÃO CLÍNICA */}
        {activeTab === 'database' && (
          <DatabaseManagementView
            onOpenRecordDetail={setSelectedRecordForDetail}
          />
        )}
      </main>

      {/* FOOTER */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-3 text-center text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            MedTriage Pro · Sistema de Apoio à Decisão Clínica (Manchester Triage Protocol)
          </div>
          <div className="text-[11px] text-slate-400">
            Acesso Restrito: Farmácias Clínicas e Postos de Saúde credenciados.
          </div>
        </div>
      </footer>
    </div>
  );
}
