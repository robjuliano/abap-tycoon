import type { Complexity, L, TicketTemplate } from '../../types';

type Tag = TicketTemplate['tags'][number];
const t = (
  id: string, complexity: Complexity, effort: number, module: string, skills: string,
  title: L, description: L, criteria: L[], tags: Tag[] = [],
): TicketTemplate => ({ id, complexity, effort, module, skills: skills ? skills.split(',') : [], title, description, criteria, tags });

const certified = (cert: string, tpl: TicketTemplate): TicketTemplate => ({ ...tpl, cert });
/** Chamados de arquitetura: só para Especialista em diante. */
const senior = (tpl: TicketTemplate): TicketTemplate => ({ ...tpl, minLevel: 7 });

/** Para criar um chamado novo basta acrescentar uma linha aqui. */
export const TUTORIAL_TICKET = t('hello', 'easy', 2.5, 'BC', '',
  ['Programa Hello World', 'Hello World program'],
  ['Seu primeiro objeto: um programa que cumprimenta o mundo.', 'Your first object: a program that greets the world.'],
  [['Programa ativado sem erros', 'Program activates cleanly'], ['Mensagem exibida na tela', 'Message shown on screen']],
  ['zobject']);

export const TICKET_TEMPLATES: TicketTemplate[] = [
  t('report', 'easy', 5, '*', 'syntax',
    ['Criar report simples', 'Build a simple report'], ['Listar {x} com filtros de seleção.', 'List {x} with selection filters.'],
    [['Tela de seleção', 'Selection screen'], ['Totais corretos', 'Correct totals']], ['zobject']),
  t('alv', 'easy', 6, '*', 'reports,itabs',
    ['Criar ALV', 'Build an ALV'], ['Grade interativa de {x} com ordenação.', 'Interactive grid of {x} with sorting.'],
    [['Layout salvável', 'Savable layout'], ['Duplo clique navega', 'Double click navigates']], ['zobject']),
  t('ztable', 'easy', 4, '*', 'structures',
    ['Criar tabela Z', 'Create a Z table'], ['Modelar o cadastro de {x}.', 'Model the master data for {x}.'],
    [['Chave bem definida', 'Proper key'], ['Domínios documentados', 'Documented domains']], ['zobject']),
  t('ztcode', 'easy', 3, 'BC', 'syntax',
    ['Criar transação Z', 'Create a Z transaction'], ['O time quer abrir a consulta de {x} sem usar SE38.', 'The team wants to open the {x} query without SE38.'],
    [['Transação registrada', 'Transaction registered'], ['Autorização verificada', 'Authorization checked']], ['zobject']),
  t('sm30', 'easy', 4, '*', 'structures',
    ['Criar manutenção SM30', 'Create SM30 maintenance'], ['Permitir que o usuário mantenha {x}.', 'Let users maintain {x}.'],
    [['Gerador de manutenção', 'Maintenance generator'], ['Validação de entrada', 'Input validation']], ['zobject']),
  t('field', 'easy', 4, '*', '',
    ['Adicionar campo em tela', 'Add a screen field'], ['Mais um campo para {x}. Só mais um, prometem.', 'One more field for {x}. Just one, they promise.'],
    [['Campo gravado', 'Field persisted'], ['Layout alinhado', 'Aligned layout']]),
  t('syntaxerr', 'easy', 2.5, 'BC', '',
    ['Corrigir erro de sintaxe', 'Fix a syntax error'], ['O programa de {x} não ativa desde ontem.', 'The {x} program has not activated since yesterday.'],
    [['Ativação sem erros', 'Clean activation']]),
  t('dump', 'medium', 7, '*', 'itabs',
    ['Corrigir Short Dump', 'Fix a Short Dump'], ['Dump ao processar {x}. A ST22 está cheia.', 'Dump while processing {x}. ST22 is full.'],
    [['Causa raiz tratada', 'Root cause fixed'], ['Sem novos dumps', 'No new dumps']], ['dump']),
  t('badi', 'medium', 8, 'MM,SD,FI', 'badi',
    ['Implementar BAdI', 'Implement a BAdI'], ['Validar {x} sem modificar o standard.', 'Validate {x} without modifying the standard.'],
    [['Implementação ativa', 'Active implementation'], ['Filtro correto', 'Correct filter']]),
  t('userexit', 'medium', 7, 'SD,MM', 'enhancements',
    ['Implementar User Exit', 'Implement a User Exit'], ['Regra extra ao salvar {x}.', 'Extra rule when saving {x}.'],
    [['Include documentado', 'Documented include'], ['Sem COMMIT na exit', 'No COMMIT in the exit']]),
  t('rfc', 'medium', 6, 'BC', 'functions',
    ['Criar função RFC', 'Create an RFC function'], ['Um legado precisa consultar {x}.', 'A legacy system needs to query {x}.'],
    [['Habilitada para RFC', 'RFC-enabled'], ['Exceções tratadas', 'Exceptions handled']], ['zobject']),
  t('usebapi', 'medium', 7, 'MM,SD,PP', 'bapi',
    ['Utilizar BAPI', 'Use a BAPI'], ['Carga automática de {x} via BAPI.', 'Automated load of {x} via BAPI.'],
    [['Retorno analisado', 'Return table checked'], ['COMMIT controlado', 'Controlled COMMIT']]),
  t('auth', 'medium', 5, 'BC', 'reports',
    ['Corrigir autorização', 'Fix an authorization'], ['Estagiário consegue ver {x}. Não deveria.', 'An intern can see {x}. They should not.'],
    [['AUTHORITY-CHECK correto', 'Correct AUTHORITY-CHECK'], ['SU53 limpa', 'Clean SU53']]),
  t('note', 'medium', 5, 'FI,SD,MM', 'debugging',
    ['Aplicar SAP Note', 'Apply a SAP Note'], ['Nota com correção para {x} e muitos passos manuais.', 'A note fixing {x}, with many manual steps.'],
    [['Passos manuais feitos', 'Manual steps done'], ['Regressão testada', 'Regression tested']]),
  t('slow', 'medium', 8, '*', 'opensql,debugging',
    ['Corrigir programa lento', 'Fix a slow program'], ['O relatório de {x} leva 47 minutos.', 'The {x} report takes 47 minutes.'],
    [['Tempo reduzido', 'Runtime reduced'], ['Sem SELECT em LOOP', 'No SELECT in LOOP']], ['performance']),
  t('class', 'medium', 8, '*', 'oo',
    ['Criar classe ABAP OO', 'Create an ABAP OO class'], ['Encapsular as regras de {x}.', 'Encapsulate the rules for {x}.'],
    [['Responsabilidade única', 'Single responsibility'], ['Testes ABAP Unit', 'ABAP Unit tests']], ['zobject']),
  t('smartform', 'medium', 7, 'SD,MM', 'functions',
    ['Criar Smart Form', 'Create a Smart Form'], ['Impressão de {x} com logo que “não pode cortar”.', 'Print {x} with a logo that “must not be cut”.'],
    [['Quebra de página', 'Page breaks'], ['Aprovado na impressora', 'Printer approved']], ['zobject']),
  t('interface', 'hard', 14, 'MM,SD,FI', 'webservices',
    ['Desenvolver interface', 'Build an interface'], ['Integrar {x} com um parceiro externo.', 'Integrate {x} with an external partner.'],
    [['Reprocessamento', 'Reprocessing'], ['Log de erros', 'Error log']]),
  t('cdsview', 'hard', 11, 'FI,CO,SD', 'cds',
    ['Criar CDS View', 'Create a CDS View'], ['Modelo analítico de {x}.', 'Analytical model for {x}.'],
    [['Associações corretas', 'Correct associations'], ['Controle de acesso', 'Access control']], ['zobject']),
  t('odatasvc', 'hard', 14, 'SD,MM,PM', 'odata',
    ['Desenvolver serviço OData', 'Build an OData service'], ['Expor {x} para um app móvel.', 'Expose {x} to a mobile app.'],
    [['CRUD completo', 'Full CRUD'], ['Paginação', 'Paging']], ['zobject']),
  t('wffix', 'hard', 12, 'MM,FI', 'workflow',
    ['Corrigir Workflow', 'Fix a Workflow'], ['Aprovações de {x} presas há semanas.', 'Approvals for {x} stuck for weeks.'],
    [['Agentes determinados', 'Agents resolved'], ['Itens reprocessados', 'Items reprocessed']]),
  t('atc', 'hard', 13, 'BC', 'performance',
    ['Corrigir problemas de ATC', 'Fix ATC findings'], ['O pacote de {x} reprovou no ATC.', 'The {x} package failed ATC.'],
    [['Prioridade 1 e 2 zeradas', 'No priority 1 or 2'], ['Isenções justificadas', 'Justified exemptions']], ['performance']),
  t('rapapp', 'advanced', 22, 'PM,MM,SD', 'rap',
    ['Desenvolver aplicação RAP', 'Build a RAP application'], ['App transacional para gerir {x}.', 'Transactional app to manage {x}.'],
    [['Draft habilitado', 'Draft enabled'], ['Validações e determinações', 'Validations and determinations']], ['zobject']),
  t('remediation', 'advanced', 20, 'BC', 'cleancore',
    ['Executar remediação Clean Core', 'Clean Core remediation'], ['Substituir modificações em {x} por APIs liberadas.', 'Replace modifications in {x} with released APIs.'],
    [['Somente APIs liberadas', 'Released APIs only'], ['Zero modificação', 'Zero modifications']], ['cleancore']),
  t('s4', 'epic', 36, 'FI,SD,MM', 'cds,performance,cleancore',
    ['Migração ECC para S/4HANA', 'ECC to S/4HANA migration'], ['Adaptar todo o processo de {x}. “No ECC funcionava.”', 'Adapt the whole {x} process. “It worked in ECC.”'],
    [['Simplificações tratadas', 'Simplifications handled'], ['Cutover ensaiado', 'Rehearsed cutover'], ['Usuários homologaram', 'Users signed off']], ['migration']),

  // Fáceis: o dia a dia de quem está começando.
  t('searchhelp', 'easy', 3, '*', 'structures',
    ['Criar ajuda de pesquisa', 'Create a search help'], ['O F4 de {x} mostra 40 colunas e nenhuma útil.', 'The F4 for {x} shows 40 columns, none of them useful.'],
    [['Campos certos no F4', 'Right fields in F4'], ['Busca por descrição', 'Search by description']], ['zobject']),
  t('msgclass', 'easy', 2.5, 'BC', 'syntax',
    ['Padronizar mensagens', 'Standardize messages'], ['O programa de {x} tem textos fixos no código. Hora da classe de mensagens.', 'The {x} program has hard-coded texts. Time for a message class.'],
    [['Mensagens traduzíveis', 'Translatable messages'], ['Nenhum texto fixo', 'No hard-coded text']]),
  t('download', 'easy', 4, '*', 'reports',
    ['Exportar para planilha', 'Export to spreadsheet'], ['O usuário quer baixar {x} e “só colar no Excel”.', 'The user wants to download {x} and “just paste it into Excel”.'],
    [['Cabeçalho nas colunas', 'Column headers'], ['Datas e valores no formato certo', 'Dates and amounts formatted right']]),
  t('upload', 'easy', 5, '*', 'itabs',
    ['Carga via arquivo', 'File upload'], ['Ler uma planilha de {x}, validar e gravar.', 'Read a {x} spreadsheet, validate and save it.'],
    [['Modo teste sem gravar', 'Test mode without saving'], ['Log das linhas com erro', 'Log of failed lines']]),
  t('textfix', 'easy', 2.5, '*', '',
    ['Corrigir traduções', 'Fix translations'], ['O usuário em inglês vê a tela de {x} metade em português.', 'English users see the {x} screen half in Portuguese.'],
    [['Textos traduzidos', 'Texts translated'], ['Nada fixo no código', 'Nothing hard-coded']]),
  t('bgjob', 'easy', 3.5, '*', 'reports',
    ['Agendar job em background', 'Schedule a background job'], ['O relatório de {x} precisa rodar de madrugada e chegar por e-mail.', 'The {x} report must run overnight and arrive by e-mail.'],
    [['Variante salva', 'Variant saved'], ['Resultado enviado', 'Result delivered']]),
  t('mailpdf', 'easy', 5, 'SD,MM,FI', 'functions',
    ['Enviar PDF por e-mail', 'E-mail a PDF'], ['Mandar {x} em PDF para o parceiro automaticamente.', 'Send {x} as a PDF to the partner automatically.'],
    [['Anexo legível', 'Readable attachment'], ['Destinatário configurável', 'Configurable recipient']]),

  // Médios: integração, legislação e sustentação.
  t('idoc', 'medium', 7, 'SD,MM', 'idoc',
    ['Reprocessar IDocs com erro', 'Reprocess failed IDocs'], ['Centenas de IDocs de {x} parados em status 51.', 'Hundreds of {x} IDocs stuck in status 51.'],
    [['Causa do erro corrigida', 'Error cause fixed'], ['IDocs reprocessados', 'IDocs reprocessed']]),
  t('applog', 'medium', 5, '*', 'oo',
    ['Gravar log de aplicação', 'Write an application log'], ['Ninguém sabe por que o processamento de {x} falha à noite.', 'Nobody knows why {x} processing fails at night.'],
    [['Log consultável na SLG1', 'Log visible in SLG1'], ['Mensagens com contexto', 'Messages with context']]),
  t('numrange', 'medium', 5, '*', 'structures',
    ['Criar intervalo de numeração', 'Create a number range'], ['O cadastro Z de {x} usa “último número + 1”. Deu duplicidade.', 'The Z table for {x} uses “last number + 1”. Duplicates happened.'],
    [['Numeração sem duplicidade', 'No duplicate numbers'], ['Intervalo transportado', 'Range transported']]),
  t('pdfform', 'medium', 7, 'SD,FI,QM', 'forms',
    ['Criar formulário PDF', 'Build a PDF form'], ['Novo layout de {x} com código de barras e a logo nova.', 'New {x} layout with a barcode and the new logo.'],
    [['Código de barras legível', 'Readable barcode'], ['Quebra de página correta', 'Correct page breaks']], ['zobject']),
  t('editalv', 'medium', 7, '*', 'alv,locks',
    ['ALV editável', 'Editable ALV'], ['Ajustar {x} em massa direto na grade, com validação.', 'Mass-edit {x} right in the grid, with validation.'],
    [['Validação antes de gravar', 'Validation before saving'], ['Bloqueio contra edição dupla', 'Lock against double edits']], ['zobject']),
  t('abapunit', 'medium', 6, '*', 'abapunit',
    ['Escrever testes unitários', 'Write unit tests'], ['A classe que calcula {x} nunca teve teste. Ninguém quer mexer nela.', 'The class that calculates {x} never had a test. Nobody wants to touch it.'],
    [['Casos de borda cobertos', 'Edge cases covered'], ['Testes rodam no ATC', 'Tests run in ATC']]),
  t('nfe', 'medium', 8, 'SD,MM', 'brloc',
    ['Ajuste na NF-e', 'Electronic invoice (NF-e) change'], ['A SEFAZ publicou campo novo obrigatório na nota de {x}.', 'The tax authority added a mandatory field to the {x} invoice.'],
    [['XML validado', 'XML validated'], ['Nota autorizada em homologação', 'Invoice authorized in test']]),
  t('pix', 'medium', 8, 'FI', 'functions',
    ['Conciliação de Pix', 'Pix reconciliation'], ['Ler o extrato de Pix do banco e baixar {x} automaticamente.', 'Read the bank’s Pix statement and clear {x} automatically.'],
    [['Baixa automática', 'Automatic clearing'], ['Pendências listadas', 'Open items listed']]),
  t('transport', 'medium', 4, 'BC', 'debugging',
    ['Corrigir transporte quebrado', 'Fix a broken transport'], ['A request de {x} foi para QAS sem um objeto. Agora nada ativa.', 'The {x} request reached QAS missing an object. Now nothing activates.'],
    [['Dependências na request', 'Dependencies in the request'], ['Importação sem erro', 'Clean import']]),
  t('changedoc', 'medium', 6, '*', 'functions',
    ['Rastrear alterações', 'Track changes'], ['A auditoria quer saber quem alterou {x}, quando e o que mudou.', 'Audit wants to know who changed {x}, when and what.'],
    [['Antes e depois gravados', 'Before and after recorded'], ['Relatório para a auditoria', 'Report for audit']]),

  // Difíceis: projetos que aparecem em currículo.
  t('restapi', 'hard', 12, '*', 'webservices',
    ['Integração REST', 'REST integration'], ['Consumir a API de um parceiro para sincronizar {x}.', 'Consume a partner API to sync {x}.'],
    [['Timeout e nova tentativa', 'Timeout and retry'], ['Credenciais fora do código', 'Credentials outside the code']]),
  t('taxreform', 'hard', 14, 'FI,SD,MM', 'brloc',
    ['Reforma tributária', 'Tax reform'], ['Calcular os novos tributos (IBS/CBS) de {x} em paralelo ao modelo atual.', 'Calculate the new taxes (IBS/CBS) for {x} alongside the current model.'],
    [['Cálculo em paralelo', 'Parallel calculation'], ['Relatório de conferência', 'Reconciliation report']]),
  t('cdsquery', 'hard', 12, 'CO,FI,SD', 'cds',
    ['Consulta analítica em CDS', 'CDS analytical query'], ['A diretoria quer um painel de {x} atualizado na hora.', 'The board wants a real-time {x} dashboard.'],
    [['Hierarquia e totais', 'Hierarchy and totals'], ['Controle de acesso', 'Access control']], ['zobject']),
  t('fioriext', 'hard', 11, 'SD,MM', 'fiori',
    ['Estender app Fiori', 'Extend a Fiori app'], ['Campo novo no app de {x} sem modificar o standard.', 'A new field in the {x} app without modifying the standard.'],
    [['Extensão sem modificação', 'Modification-free extension'], ['Funciona no celular', 'Works on mobile']], ['cleancore']),
  t('dataload', 'hard', 13, '*', 'bapi',
    ['Migração de dados', 'Data migration'], ['Trazer 200 mil registros de {x} do sistema antigo.', 'Bring 200 thousand {x} records over from the old system.'],
    [['Reconciliação de totais', 'Totals reconciled'], ['Ensaio de carga', 'Load rehearsal']], ['migration']),
  t('hypercare', 'hard', 10, '*', 'debugging',
    ['Hypercare pós go-live', 'Post go-live hypercare'], ['O novo processo de {x} entrou no ar ontem. A fila de incidentes não para.', 'The new {x} process went live yesterday. The incident queue keeps growing.'],
    [['Incidentes críticos zerados', 'No critical incidents'], ['Causas documentadas', 'Root causes documented']], ['dump']),

  // Módulos que pedem estudo funcional específico.
  t('qmcert', 'medium', 6, 'QM', 'qm',
    ['Certificado de qualidade', 'Quality certificate'], ['O cliente exige o certificado de {x} junto com cada remessa.', 'The customer requires the {x} certificate with every delivery.'],
    [['Resultados corretos no certificado', 'Correct results on the certificate'], ['Envio automático', 'Automatic sending']], ['zobject']),
  t('ewmrf', 'medium', 8, 'EWM', 'ewm',
    ['Tela para coletor', 'Handheld scanner screen'], ['Os operadores querem bipar {x} no coletor em vez de anotar no papel.', 'Operators want to scan {x} on a handheld instead of writing on paper.'],
    [['Funciona de luva', 'Works with gloves on'], ['Erro claro na tela pequena', 'Clear error on a small screen']], ['zobject']),
  t('esocial', 'hard', 13, 'HCM', 'hcm',
    ['Ajuste no eSocial', 'eSocial adjustment'], ['O governo mudou o leiaute. Os {x} precisam sair no formato novo.', 'The government changed the layout. The {x} must go out in the new format.'],
    [['Leiaute validado', 'Layout validated'], ['Retificações tratadas', 'Corrections handled']]),
  t('freight', 'hard', 12, 'TM', 'tm',
    ['Cálculo de frete', 'Freight calculation'], ['Cada transportadora cobra de um jeito. Calcular {x} sem planilha paralela.', 'Every carrier charges differently. Calculate {x} without a side spreadsheet.'],
    [['Tabelas por transportadora', 'Per-carrier rate tables'], ['Conferência com a fatura', 'Checked against the invoice']]),
  t('psreport', 'easy', 5, 'PS', 'ps',
    ['Relatório de projetos', 'Project report'], ['O PMO quer ver {x} de todas as obras numa tela só.', 'The PMO wants to see {x} for every site on one screen.'],
    [['Totais por projeto', 'Totals per project'], ['Filtro por responsável', 'Filter by owner']], ['zobject']),
  t('cashflow', 'hard', 11, 'TRM', 'trm',
    ['Previsão de caixa', 'Cash forecast'], ['A tesouraria quer projetar {x} para os próximos 90 dias.', 'Treasury wants to project {x} for the next 90 days.'],
    [['Fontes conciliadas', 'Sources reconciled'], ['Cenários comparáveis', 'Comparable scenarios']]),
  t('massjob', 'hard', 12, '*', 'parallel',
    ['Processamento em paralelo', 'Parallel processing'], ['A carga noturna de {x} não termina antes do expediente.', 'The overnight {x} load does not finish before business hours.'],
    [['Pacotes sem conflito de bloqueio', 'Packages without lock conflicts'], ['Reinício seguro', 'Safe restart']], ['performance']),
  t('gitflow', 'medium', 6, 'BC', 'abapgit',
    ['Versionar código com Git', 'Version code with Git'], ['O time quer revisar as mudanças de {x} antes de transportar.', 'The team wants to review {x} changes before transporting.'],
    [['Repositório organizado', 'Organized repository'], ['Revisão antes do transporte', 'Review before transport']]),
  // Avançados e épicos: arquitetura e transformação.
  t('amdpcalc', 'advanced', 20, 'CO,FI', 'amdp',
    ['Cálculo no banco com AMDP', 'In-database calculation with AMDP'], ['O fechamento de {x} roda 6 horas. Precisa caber em uma.', 'Closing for {x} runs 6 hours. It must fit in one.'],
    [['Mesmo resultado', 'Same result'], ['Tempo dentro da meta', 'Runtime within target']], ['performance']),
  t('events', 'advanced', 22, '*', 'btp',
    ['Integração por eventos', 'Event-driven integration'], ['Avisar outro sistema na nuvem sempre que {x} mudar.', 'Notify a cloud system whenever {x} changes.'],
    [['Eventos sem perda', 'No lost events'], ['Monitoramento ativo', 'Monitoring in place']]),
  t('aiassist', 'advanced', 20, '*', 'ai',
    ['Assistente com IA', 'AI assistant'], ['Usar IA para sugerir a classificação de {x}, com revisão humana.', 'Use AI to suggest how to classify {x}, with human review.'],
    [['Revisão humana obrigatória', 'Mandatory human review'], ['Dados sensíveis mascarados', 'Sensitive data masked']]),
  t('cloudmig', 'epic', 40, '*', 'abapcloud,cleancore',
    ['Levar código para ABAP Cloud', 'Move code to ABAP Cloud'], ['Reescrever as customizações de {x} só com APIs liberadas.', 'Rewrite the {x} customizations using only released APIs.'],
    [['Nível de linguagem ABAP Cloud', 'ABAP Cloud language level'], ['Zero acesso a objetos internos', 'No access to internal objects'], ['Usuários homologaram', 'Users signed off']], ['cleancore', 'migration']),
  t('carveout', 'epic', 38, 'FI,SD,MM', 'cds,performance,bapi',
    ['Separação de empresa', 'Company carve-out'], ['A empresa foi vendida em parte. Separar {x} da nova dona até o fim do trimestre.', 'Part of the company was sold. Split {x} for the new owner by quarter end.'],
    [['Dados separados', 'Data split'], ['Nenhum dado vazado', 'No data leaked'], ['Virada ensaiada', 'Rehearsed cutover']], ['migration']),

  // Exclusivos de quem tem certificação: o cliente pede um profissional certificado.
  certified('dev2', t('codeaudit', 'hard', 14, '*', 'debugging',
    ['Auditoria de código Z', 'Z code audit'], ['O cliente quer o parecer de um especialista certificado sobre o código Z de {x} antes de renovar o contrato.', 'The client wants a certified specialist’s opinion on the {x} Z code before renewing the contract.'],
    [['Riscos classificados por gravidade', 'Risks ranked by severity'], ['Plano de correção estimado', 'Estimated remediation plan']])),
  certified('dev3', t('perfsquad', 'epic', 30, '*', 'performance,parallel',
    ['Força-tarefa de performance', 'Performance task force'], ['O fechamento de {x} estourou a janela da noite. Só entra no projeto quem é certificado.', 'The {x} closing run overflowed the nightly window. Only certified developers join the project.'],
    [['Janela noturna respeitada', 'Nightly window met'], ['Medição antes e depois', 'Before and after measurements'], ['Sem perda de dados', 'No data loss']], ['performance'])),
  certified('cloud1', t('rapshowcase', 'advanced', 24, '*', 'rap,fiori',
    ['App RAP de referência', 'Reference RAP app'], ['O cliente quer um app de {x}, feito por um certificado, que sirva de modelo para os próximos projetos.', 'The client wants a {x} app, built by a certified developer, to serve as the template for future projects.'],
    [['Validações no comportamento', 'Validations in the behavior'], ['Testes unitários do objeto', 'Unit tests for the object'], ['Usuários aprovaram o app', 'Users approved the app']], ['cleancore'])),
  certified('cloud2', t('cleancoreplan', 'epic', 36, '*', 'abapcloud,cleancore',
    ['Plano de clean core', 'Clean core roadmap'], ['Classificar as extensões de {x} e planejar a ida para o modelo de nuvem.', 'Classify the {x} extensions and plan the move to the cloud model.'],
    [['Inventário classificado', 'Classified inventory'], ['Sucessores liberados mapeados', 'Released successors mapped'], ['Plano aprovado pela diretoria', 'Plan approved by the board']], ['cleancore', 'migration'])),
  certified('integ1', t('apigateway', 'advanced', 22, '*', 'odata,webservices',
    ['APIs para parceiros', 'Partner APIs'], ['Expor {x} como API segura para os parceiros do cliente, com monitoramento.', 'Expose {x} as a secure API for the client’s partners, with monitoring.'],
    [['Autenticação configurada', 'Authentication configured'], ['Limites de uso definidos', 'Usage limits defined'], ['Erros monitorados', 'Errors monitored']])),

  // Arquitetura: Especialista e Arquiteto.
  senior(t('legacyredesign', 'epic', 34, '*', 'oo,cleanabap',
    ['Redesenho de legado', 'Legacy redesign'], ['O programa de {x} tem 15 mil linhas e ninguém quer mexer. Desenhar e executar a nova estrutura sem parar a operação.', 'The {x} program has 15,000 lines and nobody wants to touch it. Design and roll out the new structure without stopping operations.'],
    [['Módulos com responsabilidade única', 'Single-responsibility modules'], ['Testes cobrindo o fluxo principal', 'Tests covering the main flow'], ['Migração em etapas', 'Staged migration']], ['migration'])),
  senior(t('scaleperf', 'epic', 32, '*', 'performance,cds',
    ['Performance em escala', 'Performance at scale'], ['O volume de {x} vai triplicar com a nova filial. Garantir que tudo aguente antes da virada.', 'The {x} volume will triple with the new branch. Make sure everything holds before go-live.'],
    [['Teste de carga com volume real', 'Load test with real volume'], ['Gargalos medidos e resolvidos', 'Bottlenecks measured and fixed'], ['Plano de contingência', 'Contingency plan']], ['performance'])),
  senior(t('designauthority', 'advanced', 18, '*', 'projects,cleancore',
    ['Comitê de arquitetura', 'Design authority'], ['Avaliar as propostas de extensão de {x} de três fornecedores e definir o padrão da empresa.', 'Review three vendors’ extension proposals for {x} and set the company standard.'],
    [['Critérios publicados', 'Published criteria'], ['Decisões registradas com motivo', 'Decisions recorded with rationale']], ['cleancore'])),
  senior(t('integrationmap', 'epic', 30, '*', 'odata,events',
    ['Mapa de integrações', 'Integration map'], ['{x} conversa com onze sistemas por arquivos, RFC e e-mail. Desenhar a arquitetura-alvo orientada a eventos e APIs.', '{x} talks to eleven systems through files, RFC and e-mail. Design the target architecture around events and APIs.'],
    [['Inventário de interfaces', 'Interface inventory'], ['Arquitetura-alvo aprovada', 'Target architecture approved'], ['Piloto em produção', 'Pilot in production']])),
];

export const TEMPLATE: Record<string, TicketTemplate> = Object.fromEntries(
  [TUTORIAL_TICKET, ...TICKET_TEMPLATES].map((x) => [x.id, x]),
);

export interface Client { name: string; international: boolean; sector: L }
const AGRO: L = ['Agro', 'Agribusiness'], RETAIL: L = ['Varejo', 'Retail'], INDUSTRY: L = ['Indústria', 'Manufacturing'];
const LOGISTICS: L = ['Logística', 'Logistics'], HEALTH: L = ['Saúde', 'Healthcare'], ENERGY: L = ['Energia', 'Energy'];
const FOOD: L = ['Alimentos', 'Food'], BUILD: L = ['Construção', 'Construction'], MINING: L = ['Mineração', 'Mining'];
const SERVICES: L = ['Serviços', 'Services'], TECH: L = ['Tecnologia', 'Technology'], FASHION: L = ['Moda', 'Fashion'];
const local = (sector: L, ...names: string[]): Client[] => names.map((name) => ({ name, international: false, sector }));
const abroad = (sector: L, ...names: string[]): Client[] => names.map((name) => ({ name, international: true, sector }));

/** Clientes fictícios. Qualquer semelhança com empresas reais é coincidência. */
export const CLIENTS: Client[] = [
  ...local(FOOD, 'Pão de Queijo Global', 'Café do Plantão', 'Laticínios Vaca Brava', 'Doces Brigadeiro & Cia'),
  ...local(INDUSTRY, 'Metalúrgica Parafuso Solto', 'Plásticos Tampa Certa', 'Autopeças Freio de Mão'),
  ...local(AGRO, 'Cooperativa Bom Grão', 'Fazendas Soja Alta', 'Usina Cana Doce'),
  ...local(LOGISTICS, 'Transportes Quase Lá', 'Armazéns Cabe Tudo'),
  ...local(HEALTH, 'Farmácias Dipirona', 'Hospital Bem-Estar', 'Laboratório Gota Certa'),
  ...local(BUILD, 'Cimentos Pedra Firme', 'Construtora Tijolo a Tijolo'),
  ...local(RETAIL, 'Móveis Gaveta Torta', 'Supermercados Carrinho Cheio', 'Magazine Tudo em 10x'),
  ...local(ENERGY, 'Energia Raio de Sol', 'Distribuidora Luz Acesa'),
  ...local(MINING, 'Mineração Pedra Bruta'),
  ...local(FASHION, 'Confecções Linha Torta'),
  ...local(SERVICES, 'Seguradora Tá Coberto', 'Telecom Sinal Cheio'),
  ...abroad(FOOD, 'Maple Syrup Partners', 'Kiwi Dairy Group'),
  ...abroad(INDUSTRY, 'Rhine Bolt Works', 'Nordic Gear Systems'),
  ...abroad(ENERGY, 'Sunbelt Solar'),
  ...abroad(MINING, 'Andes Copper Holdings'),
  ...abroad(TECH, 'Tiny Robots Ltd.'),
  ...abroad(LOGISTICS, 'Harbor Freight Lines'),
  ...abroad(RETAIL, 'Corner Market Chain'),
];
export const CLIENT: Record<string, Client> = Object.fromEntries(CLIENTS.map((c) => [c.name, c]));

/** Módulos de negócio: '*' num chamado significa “qualquer um destes”. */
export const BUSINESS_MODULES = ['SD', 'MM', 'FI', 'CO', 'PP', 'PM', 'QM', 'EWM', 'TM', 'PS', 'HCM', 'TRM'];

/** Objetos de negócio por módulo, usados nas variações dos chamados. */
export const SUBJECTS_BY_MODULE: Record<string, L[]> = {
  SD: [['pedidos de venda', 'sales orders'], ['remessas', 'deliveries'], ['faturas de venda', 'billing documents'], ['clientes', 'customers'],
    ['tabelas de preço', 'price lists'], ['devoluções', 'returns'], ['cotações', 'quotations'], ['comissões de vendedores', 'sales commissions']],
  MM: [['pedidos de compra', 'purchase orders'], ['fornecedores', 'vendors'], ['materiais', 'materials'], ['estoque', 'stock'],
    ['requisições de compra', 'purchase requisitions'], ['entradas de mercadoria', 'goods receipts'], ['inventário', 'physical inventory'], ['contratos de compra', 'purchase contracts']],
  FI: [['notas fiscais', 'tax invoices'], ['contas a pagar', 'accounts payable'], ['contas a receber', 'accounts receivable'], ['pagamentos', 'payments'],
    ['lançamentos contábeis', 'journal entries'], ['impostos', 'taxes'], ['conciliação bancária', 'bank reconciliation'], ['ativos imobilizados', 'fixed assets']],
  CO: [['centros de custo', 'cost centers'], ['ordens internas', 'internal orders'], ['centros de lucro', 'profit centers'], ['rateios', 'allocations'],
    ['orçamentos', 'budgets'], ['custo de produto', 'product costing']],
  PP: [['ordens de produção', 'production orders'], ['listas técnicas', 'bills of materials'], ['roteiros', 'routings'], ['apontamentos de produção', 'production confirmations'],
    ['planejamento MRP', 'MRP planning'], ['lotes', 'batches']],
  PM: [['ordens de manutenção', 'maintenance orders'], ['equipamentos', 'equipment'], ['planos de manutenção', 'maintenance plans'], ['notas de manutenção', 'maintenance notifications'],
    ['locais de instalação', 'functional locations'], ['peças de reposição', 'spare parts']],
  QM: [['lotes de inspeção', 'inspection lots'], ['notas de qualidade', 'quality notifications'], ['certificados de qualidade', 'quality certificates'],
    ['planos de inspeção', 'inspection plans'], ['resultados de inspeção', 'inspection results'], ['não conformidades', 'nonconformities']],
  EWM: [['tarefas de armazém', 'warehouse tasks'], ['posições de depósito', 'storage bins'], ['ondas de separação', 'picking waves'],
    ['recebimentos no armazém', 'warehouse receipts'], ['inventário do depósito', 'warehouse inventory'], ['unidades de manuseio', 'handling units']],
  TM: [['ordens de frete', 'freight orders'], ['transportadoras', 'carriers'], ['rotas', 'routes'], ['custos de frete', 'freight costs'],
    ['agendamento de docas', 'dock appointments'], ['romaneios', 'shipping manifests']],
  PS: [['projetos', 'projects'], ['elementos PEP', 'WBS elements'], ['marcos do projeto', 'project milestones'], ['orçamento de projetos', 'project budgets'],
    ['custos de projeto', 'project costs'], ['diagramas de rede', 'network diagrams']],
  HCM: [['folha de pagamento', 'payroll'], ['férias', 'vacations'], ['ponto eletrônico', 'time recording'], ['admissões', 'new hires'],
    ['benefícios', 'benefits'], ['eventos do eSocial', 'eSocial events']],
  TRM: [['fluxo de caixa', 'cash flow'], ['aplicações financeiras', 'investments'], ['empréstimos', 'loans'], ['operações de câmbio', 'FX deals'],
    ['extratos bancários', 'bank statements'], ['previsão de liquidez', 'liquidity forecast']],
};

/** Quem pede o chamado. `{m}` vira o módulo. */
export const ROLES: L[] = [
  ['key user de {m}', '{m} key user'], ['consultor(a) funcional de {m}', '{m} functional consultant'], ['gerente de TI', 'IT manager'],
  ['coordenador(a) de {m}', '{m} coordinator'], ['analista de negócios', 'business analyst'], ['diretor(a) financeiro(a)', 'CFO'],
  ['líder do projeto', 'project lead'], ['suporte de TI', 'IT support'],
];
export const NAMES_BR = ['Ana', 'Bruno', 'Carla', 'Diego', 'Fernanda', 'Gustavo', 'Helena', 'Igor', 'Juliana', 'Kleber', 'Larissa', 'Marcos',
  'Natália', 'Otávio', 'Patrícia', 'Rafael', 'Sabrina', 'Thiago', 'Vanessa', 'Wagner', 'Yara', 'Zeca'];
export const NAMES_INTL = ['Alex', 'Emma', 'Hiroshi', 'Ingrid', 'Liam', 'Maya', 'Noah', 'Olivia', 'Priya', 'Sven', 'Lucía', 'Kwame'];

/** Falas genéricas de quem pede (cada variação também tem as suas). */
export const QUOTES: L[] = [
  ['Deve ser rapidinho, né?', 'Should be quick, right?'], ['Já está especificado. Mais ou menos.', 'It is already specified. Sort of.'],
  ['No sistema antigo tinha um botão pra isso.', 'The old system had a button for this.'], ['É só copiar do outro programa.', 'Just copy it from the other program.'],
  ['O usuário final vai amar.', 'The end user will love it.'], ['Pode fazer do jeito que achar melhor.', 'Do it however you think is best.'],
  ['Tem reunião de alinhamento amanhã às 8h.', 'There is an alignment meeting tomorrow at 8.'], ['A especificação está no anexo 3 do e-mail 47.', 'The spec is in attachment 3 of e-mail 47.'],
];

export interface Twist { name: L; effort: number; reward: number; days: number; bugs: number; quotes?: L[]; /** Só aparece com este equipamento. */ needs?: string }
export const TWISTS: Twist[] = [
  { name: ['Padrão', 'Standard'], effort: 1, reward: 1, days: 1, bugs: 1 },
  { name: ['Urgente', 'Urgent'], effort: 1, reward: 1.35, days: 0.65, bugs: 1.1, quotes: [['É pra ontem.', 'I needed it yesterday.'], ['O diretor está cobrando.', 'The director keeps asking.']] },
  { name: ['Código legado', 'Legacy code'], effort: 1.25, reward: 1.2, days: 1.15, bugs: 1.3, quotes: [['Quem escreveu isso saiu em 2009.', 'Whoever wrote this left in 2009.'], ['Não mexe no que funciona. Mas precisa mexer.', 'Do not touch what works. But you have to.']] },
  { name: ['Bem especificado', 'Well specified'], effort: 0.85, reward: 0.9, days: 1, bugs: 0.7, quotes: [['Fiz a especificação com casos de teste.', 'I wrote the spec with test cases.']] },
  { name: ['Volume alto', 'High volume'], effort: 1.2, reward: 1.25, days: 1, bugs: 1.15, quotes: [['São só uns 3 milhões de registros.', 'It is only about 3 million records.']] },
  { name: ['Fechamento do mês', 'Month-end close'], effort: 1, reward: 1.25, days: 0.75, bugs: 1.05, quotes: [['A contabilidade fecha na sexta.', 'Accounting closes on Friday.']] },
  { name: ['Auditoria', 'Audit'], effort: 1.1, reward: 1.15, days: 1, bugs: 0.85, quotes: [['O auditor vai olhar linha por linha.', 'The auditor will check every line.']] },
  { name: ['Escopo mudou', 'Scope changed'], effort: 1.3, reward: 1.15, days: 1.1, bugs: 1.2, quotes: [['Lembra o que eu pedi? Esquece.', 'Remember what I asked for? Forget it.'], ['Só uma mudancinha no requisito.', 'Just a tiny change to the requirement.']] },
  { name: ['Key user parceiro', 'Helpful key user'], effort: 0.9, reward: 1, days: 1, bugs: 0.8, quotes: [['Separei os dados de teste pra você.', 'I prepared the test data for you.']] },
  { name: ['Dados de teste ruins', 'Bad test data'], effort: 1.05, reward: 1.05, days: 1, bugs: 1.3, quotes: [['Em QAS não tem nenhum caso real.', 'QAS has no real cases at all.']] },
  { name: ['Diretoria de olho', 'Board is watching'], effort: 1, reward: 1.2, days: 0.9, bugs: 1, quotes: [['Isso vai para a apresentação do conselho.', 'This goes into the board presentation.']] },
  { name: ['Go-live na sexta', 'Friday go-live'], effort: 1, reward: 1.35, days: 0.65, bugs: 1.2, quotes: [['Go-live sexta às 18h. O que pode dar errado?', 'Go-live Friday at 6 pm. What could go wrong?']] },
  // Sempre no fim da lista: os índices das variações antigas não mudam.
  { name: ['Presencial no cliente', 'On-site at the client'], effort: 1.05, reward: 1.35, days: 0.9, bugs: 0.9, needs: 'car', quotes: [['Preciso de você aqui na fábrica na segunda.', 'I need you here at the plant on Monday.'], ['Tem estacionamento para visitante.', 'There is visitor parking.']] },
];

/** Partes da variação gravadas no chamado: tipo|assunto|módulo|quem pediu|fala. Saves antigos têm só as duas primeiras. */
export interface TicketVariant { twist: string; subject: string; module: string; requester: string; quote: string }
export function parseVariant(text: string, templateModule: string): TicketVariant {
  const [twist = '', subject = '', module = '', requester = '', quote = ''] = text.split('|');
  const fallback = templateModule.includes(',') || templateModule === '*' ? '' : templateModule;
  return { twist, subject, module: module || fallback, requester, quote };
}

// Chamados em que só alguns assuntos fazem sentido.
const only = (id: string, subjects: L[]) => { TEMPLATE[id]!.subjects = subjects; };
only('pix', [['contas a receber', 'accounts receivable'], ['boletos em aberto', 'open bank slips'], ['recebimentos de clientes', 'customer receipts']]);
only('nfe', [['vendas interestaduais', 'interstate sales'], ['devoluções de clientes', 'customer returns'], ['remessas para conserto', 'shipments for repair'], ['transferências entre filiais', 'transfers between branches']]);
only('carveout', [['clientes e contratos', 'customers and contracts'], ['estoque e fornecedores', 'stock and vendors'], ['contabilidade e ativos', 'accounting and assets']]);
