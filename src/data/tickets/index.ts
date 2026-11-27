import type { Complexity, L, TicketTemplate } from '../../types';

type Tag = TicketTemplate['tags'][number];
const t = (
  id: string, complexity: Complexity, effort: number, module: string, skills: string,
  title: L, description: L, criteria: L[], tags: Tag[] = [],
): TicketTemplate => ({ id, complexity, effort, module, skills: skills ? skills.split(',') : [], title, description, criteria, tags });

/** Para criar um chamado novo basta acrescentar uma linha aqui. */
export const TUTORIAL_TICKET = t('hello', 'easy', 2.5, 'BC', '',
  ['Programa Hello World', 'Hello World program'],
  ['Seu primeiro objeto: um programa que cumprimenta o mundo.', 'Your first object: a program that greets the world.'],
  [['Programa ativado sem erros', 'Program activates cleanly'], ['Mensagem exibida na tela', 'Message shown on screen']],
  ['zobject']);

export const TICKET_TEMPLATES: TicketTemplate[] = [
  t('report', 'easy', 5, 'SD', 'syntax',
    ['Criar report simples', 'Build a simple report'], ['Listar {x} com filtros de seleção.', 'List {x} with selection filters.'],
    [['Tela de seleção', 'Selection screen'], ['Totais corretos', 'Correct totals']], ['zobject']),
  t('alv', 'easy', 6, 'MM', 'reports,itabs',
    ['Criar ALV', 'Build an ALV'], ['Grade interativa de {x} com ordenação.', 'Interactive grid of {x} with sorting.'],
    [['Layout salvável', 'Savable layout'], ['Duplo clique navega', 'Double click navigates']], ['zobject']),
  t('ztable', 'easy', 4, 'BC', 'structures',
    ['Criar tabela Z', 'Create a Z table'], ['Modelar o cadastro de {x}.', 'Model the master data for {x}.'],
    [['Chave bem definida', 'Proper key'], ['Domínios documentados', 'Documented domains']], ['zobject']),
  t('ztcode', 'easy', 3, 'BC', 'syntax',
    ['Criar transação Z', 'Create a Z transaction'], ['O time quer abrir a consulta de {x} sem usar SE38.', 'The team wants to open the {x} query without SE38.'],
    [['Transação registrada', 'Transaction registered'], ['Autorização verificada', 'Authorization checked']], ['zobject']),
  t('sm30', 'easy', 4, 'FI', 'structures',
    ['Criar manutenção SM30', 'Create SM30 maintenance'], ['Permitir que o usuário mantenha {x}.', 'Let users maintain {x}.'],
    [['Gerador de manutenção', 'Maintenance generator'], ['Validação de entrada', 'Input validation']], ['zobject']),
  t('field', 'easy', 4, 'SD', '',
    ['Adicionar campo em tela', 'Add a screen field'], ['Mais um campo para {x}. Só mais um, prometem.', 'One more field for {x}. Just one, they promise.'],
    [['Campo gravado', 'Field persisted'], ['Layout alinhado', 'Aligned layout']]),
  t('syntaxerr', 'easy', 2.5, 'BC', '',
    ['Corrigir erro de sintaxe', 'Fix a syntax error'], ['O programa de {x} não ativa desde ontem.', 'The {x} program has not activated since yesterday.'],
    [['Ativação sem erros', 'Clean activation']]),
  t('dump', 'medium', 7, 'FI', 'itabs',
    ['Corrigir Short Dump', 'Fix a Short Dump'], ['Dump ao processar {x}. A ST22 está cheia.', 'Dump while processing {x}. ST22 is full.'],
    [['Causa raiz tratada', 'Root cause fixed'], ['Sem novos dumps', 'No new dumps']], ['dump']),
  t('badi', 'medium', 8, 'MM', 'badi',
    ['Implementar BAdI', 'Implement a BAdI'], ['Validar {x} sem modificar o standard.', 'Validate {x} without modifying the standard.'],
    [['Implementação ativa', 'Active implementation'], ['Filtro correto', 'Correct filter']]),
  t('userexit', 'medium', 7, 'SD', 'enhancements',
    ['Implementar User Exit', 'Implement a User Exit'], ['Regra extra ao salvar {x}.', 'Extra rule when saving {x}.'],
    [['Include documentado', 'Documented include'], ['Sem COMMIT na exit', 'No COMMIT in the exit']]),
  t('rfc', 'medium', 6, 'BC', 'functions',
    ['Criar função RFC', 'Create an RFC function'], ['Um legado precisa consultar {x}.', 'A legacy system needs to query {x}.'],
    [['Habilitada para RFC', 'RFC-enabled'], ['Exceções tratadas', 'Exceptions handled']], ['zobject']),
  t('usebapi', 'medium', 7, 'MM', 'bapi',
    ['Utilizar BAPI', 'Use a BAPI'], ['Carga automática de {x} via BAPI.', 'Automated load of {x} via BAPI.'],
    [['Retorno analisado', 'Return table checked'], ['COMMIT controlado', 'Controlled COMMIT']]),
  t('auth', 'medium', 5, 'BC', 'reports',
    ['Corrigir autorização', 'Fix an authorization'], ['Estagiário consegue ver {x}. Não deveria.', 'An intern can see {x}. They should not.'],
    [['AUTHORITY-CHECK correto', 'Correct AUTHORITY-CHECK'], ['SU53 limpa', 'Clean SU53']]),
  t('note', 'medium', 5, 'FI', 'debugging',
    ['Aplicar SAP Note', 'Apply a SAP Note'], ['Nota com correção para {x} e muitos passos manuais.', 'A note fixing {x}, with many manual steps.'],
    [['Passos manuais feitos', 'Manual steps done'], ['Regressão testada', 'Regression tested']]),
  t('slow', 'medium', 8, 'CO', 'opensql,debugging',
    ['Corrigir programa lento', 'Fix a slow program'], ['O relatório de {x} leva 47 minutos.', 'The {x} report takes 47 minutes.'],
    [['Tempo reduzido', 'Runtime reduced'], ['Sem SELECT em LOOP', 'No SELECT in LOOP']], ['performance']),
  t('class', 'medium', 8, 'PP', 'oo',
    ['Criar classe ABAP OO', 'Create an ABAP OO class'], ['Encapsular as regras de {x}.', 'Encapsulate the rules for {x}.'],
    [['Responsabilidade única', 'Single responsibility'], ['Testes ABAP Unit', 'ABAP Unit tests']], ['zobject']),
  t('smartform', 'medium', 7, 'SD', 'functions',
    ['Criar Smart Form', 'Create a Smart Form'], ['Impressão de {x} com logo que “não pode cortar”.', 'Print {x} with a logo that “must not be cut”.'],
    [['Quebra de página', 'Page breaks'], ['Aprovado na impressora', 'Printer approved']], ['zobject']),
  t('interface', 'hard', 14, 'MM', 'webservices',
    ['Desenvolver interface', 'Build an interface'], ['Integrar {x} com um parceiro externo.', 'Integrate {x} with an external partner.'],
    [['Reprocessamento', 'Reprocessing'], ['Log de erros', 'Error log']]),
  t('cdsview', 'hard', 11, 'FI', 'cds',
    ['Criar CDS View', 'Create a CDS View'], ['Modelo analítico de {x}.', 'Analytical model for {x}.'],
    [['Associações corretas', 'Correct associations'], ['Controle de acesso', 'Access control']], ['zobject']),
  t('odatasvc', 'hard', 14, 'SD', 'odata',
    ['Desenvolver serviço OData', 'Build an OData service'], ['Expor {x} para um app móvel.', 'Expose {x} to a mobile app.'],
    [['CRUD completo', 'Full CRUD'], ['Paginação', 'Paging']], ['zobject']),
  t('wffix', 'hard', 12, 'MM', 'workflow',
    ['Corrigir Workflow', 'Fix a Workflow'], ['Aprovações de {x} presas há semanas.', 'Approvals for {x} stuck for weeks.'],
    [['Agentes determinados', 'Agents resolved'], ['Itens reprocessados', 'Items reprocessed']]),
  t('atc', 'hard', 13, 'BC', 'performance',
    ['Corrigir problemas de ATC', 'Fix ATC findings'], ['O pacote de {x} reprovou no ATC.', 'The {x} package failed ATC.'],
    [['Prioridade 1 e 2 zeradas', 'No priority 1 or 2'], ['Isenções justificadas', 'Justified exemptions']], ['performance']),
  t('rapapp', 'advanced', 22, 'PM', 'rap',
    ['Desenvolver aplicação RAP', 'Build a RAP application'], ['App transacional para gerir {x}.', 'Transactional app to manage {x}.'],
    [['Draft habilitado', 'Draft enabled'], ['Validações e determinações', 'Validations and determinations']], ['zobject']),
  t('remediation', 'advanced', 20, 'BC', 'cleancore',
    ['Executar remediação Clean Core', 'Clean Core remediation'], ['Substituir modificações em {x} por APIs liberadas.', 'Replace modifications in {x} with released APIs.'],
    [['Somente APIs liberadas', 'Released APIs only'], ['Zero modificação', 'Zero modifications']], ['cleancore']),
  t('s4', 'epic', 36, 'FI', 'cds,performance,cleancore',
    ['Migração ECC para S/4HANA', 'ECC to S/4HANA migration'], ['Adaptar todo o processo de {x}. “No ECC funcionava.”', 'Adapt the whole {x} process. “It worked in ECC.”'],
    [['Simplificações tratadas', 'Simplifications handled'], ['Cutover ensaiado', 'Rehearsed cutover'], ['Usuários homologaram', 'Users signed off']], ['migration']),
];

export const TEMPLATE: Record<string, TicketTemplate> = Object.fromEntries(
  [TUTORIAL_TICKET, ...TICKET_TEMPLATES].map((x) => [x.id, x]),
);

export const CLIENTS: { name: string; international: boolean }[] = [
  ...['Pão de Queijo Global', 'Metalúrgica Parafuso Solto', 'Cooperativa Bom Grão', 'Transportes Quase Lá', 'Farmácias Dipirona',
    'Cimentos Pedra Firme', 'Café do Plantão', 'Móveis Gaveta Torta'].map((name) => ({ name, international: false })),
  ...['Northwind Widgets', 'Acme Rockets', 'Globex Foods', 'Initech Systems'].map((name) => ({ name, international: true })),
];

/** Objetos de negócio usados para gerar variações dos chamados. */
export const SUBJECTS: L[] = [
  ['pedidos de venda', 'sales orders'], ['notas fiscais', 'invoices'], ['fornecedores', 'vendors'], ['materiais', 'materials'],
  ['ordens de produção', 'production orders'], ['centros de custo', 'cost centers'], ['ordens de manutenção', 'maintenance orders'],
  ['estoque', 'stock'], ['contratos', 'contracts'], ['pagamentos', 'payments'], ['entregas', 'deliveries'], ['clientes', 'customers'],
];
export const TWISTS: { name: L; effort: number; reward: number; days: number; bugs: number }[] = [
  { name: ['Padrão', 'Standard'], effort: 1, reward: 1, days: 1, bugs: 1 },
  { name: ['Urgente', 'Urgent'], effort: 1, reward: 1.35, days: 0.65, bugs: 1.1 },
  { name: ['Código legado', 'Legacy code'], effort: 1.25, reward: 1.2, days: 1.15, bugs: 1.3 },
  { name: ['Bem especificado', 'Well specified'], effort: 0.85, reward: 0.9, days: 1, bugs: 0.7 },
  { name: ['Volume alto', 'High volume'], effort: 1.2, reward: 1.25, days: 1, bugs: 1.15 },
];
