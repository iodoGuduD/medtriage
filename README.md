# MedTriage AI — Sistema de Triagem Clínica com Banco de Dados Completo

Sistema avançado de acolhimento e classificação de risco clínico com **Protocolo de Manchester**, **Análise de Consistência Clínica** e **Banco de Dados Relacional e Persistente** pronto para deploy imediato no **Vercel** ou **Netlify**.

---

## 🗄️ Estrutura do Banco de Dados

O banco de dados foi projetado para operar de forma híbrida: **persistência nativa no navegador (LocalStorage / IndexedDB reativo com eventos)** e compatibilidade total com migração para **PostgreSQL, Supabase, Neon ou MySQL** através do gerador de scripts SQL embutido.

### 1. Unidades de Saúde (`HealthUnit`)
Armazena a rede assistencial de atendimento:
- `id`: Identificador único da unidade (`unit-1`, `unit-2`, etc.)
- `name`: Nome da unidade (Ex: *UBS Central Jardim das Flores*, *UPA 24h Zona Norte*)
- `cnes`: Cadastro Nacional de Estabelecimentos de Saúde (7 dígitos oficiais)
- `type`: Tipo de estabelecimento (`UBS`, `UPA`, `Centro de Saúde`, `Hospital`, `Farmácia`)
- `address`, `city`, `state`, `phone`: Localização geográfica e contato
- `operatingHours`: Horário de atendimento (`07:00 às 19:00`, `24 Horas`)
- `active`: Status da unidade (ativa/inativa)

### 2. Usuários Permitidos (`AllowedUser`)
Gerencia o controle de acesso, autenticação e operadores autorizados das estações e totens:
- `id`: Identificador do usuário
- `name` e `email`: Dados de identificação institucional
- `role`: Cargo (`Administrador`, `Médico`, `Enfermeiro Triador`, `Farmacêutico`, `Recepcionista`)
- `registry`: Registro profissional oficial (`CRM`, `COREN`, `CRF`, etc.)
- `unitId`: Vinculação direta com a Unidade de Saúde de lotação
- `accessLevel`: Nível de permissão (`admin`, `clinical`, `operator`, `readonly`)
- `status`: Status do usuário (`Ativo` ou `Inativo`)
- `pin`: PIN numérico de segurança para login rápido no terminal ou totem (Padrão: `1234`)

### 3. Trabalhadores Disponíveis (`HealthProfessional` / `HealthWorker`)
Controla o corpo clínico em plantão disponível para atender a fila de pacientes:
- `id`: Identificador do profissional
- `name`: Nome do médico ou enfermeiro
- `role`: Categoria (`Médico` ou `Enfermeiro`)
- `registry`: Registro no conselho (`CRM-SP 142.809`, `COREN-SP 210.981`)
- `specialty`: Especialidade (Ex: *Clínica Geral & Emergência*, *Medicina de Família*, *Classificação de Risco*)
- `room`: Consultório ou sala de atendimento (Ex: *Consultório 01*, *Sala de Acolhimento 01*)
- `status`: Disponibilidade em tempo real (`Disponível`, `Em Atendimento`, `Pausa`, `Offline`)
- `shift`: Turno de trabalho (`Manhã`, `Tarde`, `Noite`, `Plantão 24h`)
- `unitId`: Unidade de saúde onde o profissional está escalado
- `assignedPatientsCount`: Número de pacientes atualmente na fila do profissional

### 4. Pacientes na Fila & Associação (`CompleteTriageRecord`)
Fila viva de atendimento com associação direta ao médico ou enfermeiro responsável:
- `id`: Identificador da triagem
- `ticketNumber`: Senha de chamada (`URG-101`, `POU-102`, `MF-0402`, etc.)
- `timestamp`: Horário exato de entrada do paciente
- `unitId`: Unidade de saúde do atendimento
- `assignedDoctorId`: **ID do Médico ou Enfermeiro associado**
- `assignedDoctorName`: Nome e consultório do profissional associado
- `assignedWorkerRole`: Função do profissional (`Médico` ou `Enfermeiro`)
- `status`: Status do paciente (`Aguardando Atendimento`, `Chamado`, `Em Consulta`, `Concluído`, `Cancelado`)
- `patient`: Dados cadastrais (Nome, idade, sexo, CPF/Cartão SUS, telefone, histórico clínico)
- `vitals`: Sinais vitais (PA sistólica/diastólica, FC, Temperatura, SpO2, Escala de Dor)
- `manchester`: Classificação de Manchester (`Vermelho`, `Laranja`, `Amarelo`, `Verde`, `Azul`) com justificativa clínica gerada por IA
- `consistency`: Avaliação de consistência clínica e alerta inteligente de pedido de atestado

---

## 🚀 Como Fazer o Upload e Deploy (Vercel ou Netlify)

O projeto está 100% configurado com arquivos de roteamento e build prontos para upload direto.

### 🌐 Opção 1: Deploy no Vercel (Recomendado)
O arquivo [`vercel.json`](vercel.json) já está configurado no projeto:

1. Acesse **[vercel.com](https://vercel.com)** e faça login.
2. Clique em **"Add New..."** ➔ **"Project"**.
3. Importe seu repositório do GitHub (ou use a CLI do Vercel com `vercel`).
4. As configurações de build são detectadas automaticamente:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Em **Environment Variables**, adicione (opcional se quiser usar IA ao vivo):
   - `GEMINI_API_KEY`: Sua chave de API da Google Gemini
6. Clique em **Deploy**. Sua aplicação estará online em menos de 1 minuto!

---

### 🌐 Opção 2: Deploy no Netlify
Os arquivos [`netlify.toml`](netlify.toml) e [`public/_redirects`](public/_redirects) já estão configurados:

#### Via Arrastar e Soltar (Drag & Drop):
1. No seu terminal local, execute:
   ```bash
   npm run build
   ```
2. Acesse **[app.netlify.com/drop](https://app.netlify.com/drop)**.
3. Arraste a pasta **`dist`** gerada para a área de upload do Netlify.
4. Seu sistema estará publicado imediatamente!

#### Via Conexão Git:
1. Conecte seu repositório GitHub ao Netlify.
2. O Netlify lerá automaticamente o [`netlify.toml`](netlify.toml) com:
   - **Base directory**: `/`
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
3. Configure a variável `GEMINI_API_KEY` em *Site Configuration > Environment variables*.
4. Clique em **Deploy Site**.

---

## 💻 Executando Localmente

### Pré-requisitos:
- Node.js (versão 18 ou superior)
- NPM ou Bun

### Passos:
```bash
# 1. Instalar dependências
npm install

# 2. Configurar a chave de API no arquivo .env.local (opcional)
GEMINI_API_KEY=sua_chave_gemini_aqui

# 3. Iniciar o servidor de desenvolvimento
npm run dev

# 4. Compilar para produção (gera a pasta dist/)
npm run build
```

---

## 🛠️ Recursos da Aba "Banco de Dados & Gestão"

Ao abrir o sistema, clique na aba **"Banco de Dados"** no menu superior para ter acesso a:
1. **Fila de Pacientes & Associação**: Visualize a fila de todos os pacientes, altere o status para *Chamado*, *Em Consulta* ou *Concluído*, e **reatribua pacientes a qualquer doutor ou enfermeiro disponível instantaneamente via dropdown**.
2. **Trabalhadores Disponíveis**: Alterne o status dos médicos e enfermeiros entre *Disponível*, *Em Atendimento*, *Pausa* e *Offline*, e cadastre novos profissionais com seus respectivos consultórios e especialidades.
3. **Usuários Permitidos**: Cadastre e gerencie operadores de triagem, médicos e recepcionistas, definindo PINs de acesso e unidades vinculadas.
4. **Unidades de Saúde**: Cadastre novas UBSs, UPAs ou Hospitais com CNES oficial e endereço completo.
5. **Schema SQL & Backup**:
   - Botão **Backup JSON**: exporta um arquivo `.json` completo com todos os dados.
   - Botão **Importar JSON**: restaura backups com um clique.
   - Botão **Copiar Script SQL**: copia o DDL relacional pronto para PostgreSQL / Supabase / Neon.
   - Botão **Resetar Padrão**: restaura a base inicial com os dados clínicos demonstrativos do SUS.
