import type { Challenge } from '../../types';
import { ask, BIZ, same, steps, TX, WORK } from './topics';

/** Processos de negócio (módulos) e a vida no projeto: o que o dev ABAP precisa saber além do código. */
export const FUNCTIONAL: Challenge[] = [
  steps('o2c', 1, 'sd', ['Ordene o ciclo de venda (order to cash).', 'Order the sales cycle (order to cash).'], [
    ['Ordem de venda', 'Sales order'], ['Remessa', 'Delivery'], ['Saída de mercadoria', 'Goods issue'], ['Faturamento', 'Billing'], ['Recebimento do cliente', 'Customer payment']],
    ['Cada etapa gera um documento que referencia o anterior: o fluxo de documentos mostra a cadeia toda.', 'Each step creates a document referencing the previous one: the document flow shows the whole chain.']),
  steps('p2p', 1, 'mm', ['Ordene o ciclo de compras (procure to pay).', 'Order the purchasing cycle (procure to pay).'], [
    ['Requisição de compra', 'Purchase requisition'], ['Pedido de compra', 'Purchase order'], ['Entrada de mercadoria', 'Goods receipt'], ['Revisão da fatura', 'Invoice verification'], ['Pagamento ao fornecedor', 'Vendor payment']],
    ['A fatura é conferida contra pedido e entrada de mercadoria antes de ser paga.', 'The invoice is matched against the PO and goods receipt before payment.']),
  ask('vbak', 1, 'sd', BIZ, ['Em ECC, onde ficam o cabeçalho e os itens da ordem de venda?', 'In ECC, where are sales order header and items stored?'],
    same('VBAK / VBAP', 'EKKO / EKPO', 'BKPF / BSEG', 'MARA / MARC'),
    ['VBAK/VBAP são vendas; EKKO/EKPO, compras; BKPF/BSEG, contabilidade; MARA/MARC, material.', 'VBAK/VBAP are sales; EKKO/EKPO, purchasing; BKPF/BSEG, accounting; MARA/MARC, material.']),
  ask('ekko', 1, 'mm', BIZ, ['Qual par de tabelas guarda o pedido de compra?', 'Which table pair holds the purchase order?'],
    same('EKKO / EKPO', 'VBRK / VBRP', 'LIKP / LIPS', 'KNA1 / KNVV'),
    ['EKKO é o cabeçalho e EKPO os itens. VBRK/VBRP são faturas de venda e LIKP/LIPS, remessas.', 'EKKO is the header and EKPO the items. VBRK/VBRP are billing documents and LIKP/LIPS, deliveries.']),
  ask('marc', 1, 'mm', BIZ, ['Dados do material que variam por centro (como planejamento) ficam em:', 'Material data that varies by plant (such as planning) lives in:'],
    same('MARC', 'MARA', 'MAKT', 'MARD'),
    ['MARA tem os dados gerais, MAKT as descrições, MARC o nível de centro e MARD o depósito.', 'MARA has general data, MAKT descriptions, MARC the plant level and MARD the storage location.']),
  ask('migo', 1, 'mm', TX, ['Em qual transação o almoxarifado registra a entrada de mercadoria do pedido?', 'Which transaction does the warehouse use to post a goods receipt for a PO?'],
    same('MIGO', 'MIRO', 'ME21N', 'VA01'),
    ['MIGO movimenta estoque, MIRO lança a fatura do fornecedor e ME21N cria o pedido.', 'MIGO moves stock, MIRO posts the vendor invoice and ME21N creates the PO.']),
  ask('va01', 1, 'sd', TX, ['Qual transação cria uma ordem de venda?', 'Which transaction creates a sales order?'],
    same('VA01', 'VL01N', 'VF01', 'FB50'),
    ['VA01 cria a ordem, VL01N a remessa e VF01 a fatura.', 'VA01 creates the order, VL01N the delivery and VF01 the billing document.']),
  ask('fibalance', 1, 'fi', BIZ, ['Por que um documento contábil é recusado ao lançar?', 'Why is an accounting document rejected on posting?'], [['Débitos e créditos não somam o mesmo valor', 'Debits and credits do not add up to the same amount'], ['O documento tem mais de dois itens', 'The document has more than two items'], ['A data de lançamento é a de hoje', 'The posting date is today'], ['O usuário que lançou é novo', 'The posting user is new']],
    ['Partidas dobradas: o saldo do documento precisa ser zero.', 'Double-entry: the document balance must be zero.']),
  ask('acdoca', 3, 'fi,co', BIZ, ['No S/4HANA, qual tabela concentra os lançamentos de contabilidade financeira e de custos?', 'In S/4HANA, which table holds financial and cost accounting postings together?'],
    same('ACDOCA', 'BSEG', 'COEP', 'GLT0'),
    ['O diário universal (ACDOCA) unifica o que antes ficava espalhado em várias tabelas. Totais são calculados na hora.', 'The universal journal (ACDOCA) unifies what used to be spread over many tables. Totals are computed on the fly.']),
  ask('bp', 2, 'sd,mm', BIZ, ['No S/4HANA, como se mantêm clientes e fornecedores?', 'In S/4HANA, how are customers and vendors maintained?'], [
    ['Como parceiros de negócio (transação BP)', 'As business partners (transaction BP)'],
    ['Só pelas transações antigas XD01/XK01', 'Only through the old XD01/XK01'], ['Em uma tabela Z', 'In a Z table'], ['Não existem mais', 'They no longer exist']],
    ['O parceiro de negócio é o ponto único; os papéis de cliente e fornecedor ficam ligados a ele.', 'The business partner is the single entry point; customer and vendor roles hang off it.']),
  ask('costcenter', 2, 'co', BIZ, ['Para que serve um centro de custo?', 'What is a cost center for?'], [['Agrupar custos de uma área', 'Group the costs of one area'], ['Guardar o estoque de um depósito', 'Hold the stock of a warehouse'], ['Emitir as notas fiscais de saída', 'Issue outgoing invoices'], ['Cadastrar clientes de uma região', 'Store customers of a region']],
    ['Centros de custo respondem "onde o custo nasceu"; centros de lucro olham o resultado de uma unidade.', 'Cost centers answer "where the cost arose"; profit centers look at a unit’s result.']),
  ask('md04', 2, 'pp', TX, ['Qual transação mostra a situação de necessidades e estoque de um material após o MRP?', 'Which transaction shows a material’s stock and requirements after MRP?'],
    same('MD04', 'MM03', 'CO03', 'VA03'),
    ['A lista de estoque/necessidades mostra entradas e saídas previstas em ordem de data.', 'The stock/requirements list shows planned receipts and issues in date order.']),
  ask('bom', 2, 'pp', BIZ, ['Na produção, o que é a lista técnica (BOM)?', 'In production, what is the bill of materials (BOM)?'], [['Os componentes de um produto', 'The components of a product'], ['A sequência de máquinas e tempos', 'The machine sequence and times'], ['A lista de clientes do produto', 'The product’s customer list'], ['O plano de contas da fábrica', 'The plant’s chart of accounts']],
    ['A lista técnica diz o que entra; o roteiro diz por onde passa e em quanto tempo.', 'The BOM says what goes in; the routing says where it goes and how long it takes.']),
  ask('pmorder', 2, 'pm', BIZ, ['Na manutenção, qual o caminho mais comum de um problema em um equipamento?', 'In maintenance, what is the usual path for an equipment problem?'], [
    ['Nota de manutenção, depois ordem de manutenção', 'Maintenance notification, then maintenance order'],
    ['Pedido de venda, depois fatura', 'Sales order, then invoice'], ['Requisição, depois pagamento', 'Requisition, then payment'], ['Ordem de produção, depois remessa', 'Production order, then delivery']],
    ['A nota registra o problema; a ordem planeja peças, mão de obra e custos do reparo.', 'The notification records the problem; the order plans parts, labour and repair costs.']),
  ask('qmlot', 2, 'qm', BIZ, ['Na qualidade, o que encerra um lote de inspeção?', 'In quality management, what closes an inspection lot?'], [['A decisão de utilização', 'The usage decision'], ['A fatura do fornecedor', 'The vendor invoice'], ['A liberação da request', 'The request release'], ['A ordem de venda do lote', 'The lot’s sales order']],
    ['A decisão de utilização libera ou bloqueia o estoque inspecionado.', 'The usage decision releases or blocks the inspected stock.']),
  ask('ewmtask', 2, 'ewm', BIZ, ['No gerenciamento de armazém, o que instrui um operador a mover produto de um local para outro?', 'In warehouse management, what tells an operator to move product between bins?'],
    [['Uma tarefa de depósito', 'A warehouse task'], ['Uma ordem de venda', 'A sales order'], ['Um lote de inspeção', 'An inspection lot'], ['Um centro de custo', 'A cost center']],
    ['Tarefas são agrupadas em ordens de depósito e confirmadas, muitas vezes por coletor (RF).', 'Tasks are grouped into warehouse orders and confirmed, often with an RF scanner.']),
  ask('infotype', 2, 'hcm', BIZ, ['Em recursos humanos, como são organizados os dados de um funcionário?', 'In HR, how is employee data organized?'], [['Em infotipos, cada um com um assunto e validade no tempo', 'In infotypes, each with a subject and validity over time'], ['Em uma única tabela de funcionários por empresa', 'In one employee table per company'], ['Em arquivos de texto por departamento', 'In text files per department'], ['Em ordens internas por centro de custo', 'In internal orders per cost center']],
    ['Endereço, salário e cargo têm históricos próprios. Leia sempre considerando a data de referência.', 'Address, pay and position each have their own history. Always read them for a reference date.']),
  ask('nfe', 2, 'brloc', BIZ, ['No Brasil, a nota fiscal eletrônica de uma venda foi rejeitada pelo órgão autorizador. O que acontece com a mercadoria?', 'In Brazil, the e-invoice for a sale was rejected by the tax authority. What happens to the goods?'], [
    ['Não pode circular até a NF-e ser corrigida e autorizada', 'They cannot travel until the NF-e is fixed and authorized'],
    ['Saem agora e a nota é emitida depois', 'They ship now and the invoice follows later'], ['Voltam para o estoque de outro centro', 'They go back to another plant’s stock'], ['A venda é apagada e refeita', 'The sale is deleted and recreated']],
    ['O monitor de NF-e mostra a rejeição e o motivo; a correção costuma ser cadastral ou fiscal.', 'The NF-e monitor shows the rejection and its reason; the fix is usually master data or tax setup.']),
  ask('treasury', 3, 'trm', BIZ, ['Por que um relatório de tesouraria precisa considerar a data valor e não só a data de lançamento?', 'Why must a treasury report use the value date and not only the posting date?'], [
    ['Porque o dinheiro só fica disponível na data valor', 'Because money is only available on the value date'],
    ['Porque a data de lançamento não existe', 'Because posting dates do not exist'], ['Para ficar mais rápido', 'To run faster'], ['Não precisa', 'It does not need to']],
    ['Fluxo de caixa olha quando o dinheiro entra e sai de fato.', 'Cash flow looks at when money actually comes in and goes out.']),

  // Vida no projeto
  ask('spec', 1, 'communication', WORK, ['O funcional mandou uma especificação com regras ambíguas. Melhor atitude?', 'The functional consultant sent a spec with ambiguous rules. Best move?'], [['Listar as dúvidas com exemplos e alinhar antes de codificar', 'List the questions with examples and align before coding'], ['Interpretar do seu jeito e entregar no prazo', 'Interpret it your way and deliver on time'], ['Codificar tudo e esperar o teste apontar', 'Code everything and wait for testing to flag it'], ['Recusar o chamado até virar outra versão', 'Refuse the ticket until a new version comes']],
    ['Uma pergunta hoje custa minutos; um retrabalho depois do teste custa dias.', 'A question today costs minutes; rework after testing costs days.']),
  ask('estimate', 2, 'projects', WORK, ['O gerente pede uma estimativa para algo que você nunca fez. O que entregar?', 'The manager asks for an estimate on something you have never done. What do you deliver?'], [['Uma faixa com premissas e riscos', 'A range with assumptions and risks'],
    ['O menor número possível para agradar', 'The smallest number possible to please'], ['"Não sei" e nada mais', '"I don’t know" and nothing else'], ['O dobro, sem explicar', 'Double it, no explanation']],
    ['Estimativa honesta mostra incerteza. Um protótipo curto costuma reduzir a faixa rápido.', 'An honest estimate shows uncertainty. A short spike usually narrows the range fast.']),
  ask('prodfix', 2, 'consulting', WORK, ['Incidente crítico em produção: o faturamento parou. Qual a primeira coisa a fazer?', 'Critical production incident: billing stopped. What comes first?'], [['Avaliar impacto, avisar e buscar contorno', 'Assess impact, inform, find a workaround'], ['Corrigir o código direto em produção', 'Fix the code directly in production'], ['Esperar o próximo transporte semanal', 'Wait for next week’s transport'], ['Pedir ao Basis para desligar o sistema', 'Ask Basis to shut the system down']],
    ['Comunicação e contorno primeiro; correção definitiva segue o caminho DEV → QAS → PRD, mesmo que urgente.', 'Communication and workaround first; the permanent fix still goes DEV → QAS → PRD, even when urgent.']),
  steps('incident', 2, 'debugging', ['Ordene o tratamento de um erro relatado pelo usuário.', 'Order how you handle a user-reported bug.'], [
    ['Reproduzir o erro', 'Reproduce the bug'], ['Analisar dump, log ou trace', 'Analyse the dump, log or trace'], ['Corrigir em DEV', 'Fix in DEV'], ['Testar com o usuário em QAS', 'Test with the user in QAS'], ['Transportar para PRD', 'Transport to PRD']],
    ['Sem reproduzir, você corrige um palpite. Com o teste do usuário, você fecha o chamado com segurança.', 'Without reproducing, you fix a guess. With user testing, you close the ticket safely.']),
  ask('daily', 1, 'agile', WORK, ['Na reunião diária do time ágil, o que você deve trazer?', 'In the agile team’s daily meeting, what should you bring?'], [
    ['O que avançou, o que vem a seguir e o que está te bloqueando', 'What moved, what is next and what is blocking you'],
    ['Um relatório detalhado de cada linha de código', 'A detailed report on every line of code'], ['Só reclamações', 'Only complaints'], ['Nada: é só para o gerente', 'Nothing: it is just for the manager']],
    ['É curta e serve para o time se ajudar. Detalhes técnicos ficam para depois, com quem precisa.', 'It is short and helps the team support each other. Technical detail comes after, with whoever needs it.']),
  ask('techdoc', 1, 'docs', WORK, ['O que é mais útil registrar na documentação técnica de uma entrega?', 'What is most useful to record in a delivery’s technical documentation?'], [['Decisões, objetos criados, regras e como testar', 'Decisions, objects created, rules and how to test'], ['Só o número da request de transporte', 'Just the transport request number'], ['O código-fonte inteiro copiado no documento', 'The whole source code pasted in'], ['Nada, porque o código se explica sozinho', 'Nothing, because code explains itself']],
    ['Quem pegar o chamado daqui a um ano precisa do porquê, não só do quê.', 'Whoever picks this up in a year needs the why, not just the what.']),
  ask('english', 2, 'english', WORK, ['Em um projeto global, a especificação chegou em inglês e você tem dúvidas. O que fazer?', 'On a global project, the spec arrived in English and you have questions. What do you do?'], [
    ['Perguntar em inglês simples, com exemplos de dados', 'Ask in plain English, with data examples'],
    ['Traduzir com pressa e torcer', 'Translate in a rush and hope'], ['Ignorar as partes difíceis', 'Skip the hard parts'], ['Pedir outra especificação em português', 'Ask for another spec in Portuguese']],
    ['Exemplos de entrada e saída evitam mal-entendidos em qualquer idioma.', 'Input and output examples avoid misunderstandings in any language.']),
  ask('transportdeps', 2, '', WORK, ['A request foi para QAS e deu erro de ativação: falta um elemento de dados. O que aconteceu?', 'The request reached QAS and failed activation: a data element is missing. What happened?'], [['Um objeto dependente ficou em outra request', 'A dependent object sat in another request'], ['O sistema de QAS está com defeito', 'The QAS system is broken'], ['O transporte apaga elementos de dados', 'Transports delete data elements'], ['Faltou COMMIT WORK no programa', 'The program was missing COMMIT WORK']],
    ['Confira dependências antes de liberar e combine a ordem de importação das requests.', 'Check dependencies before releasing and agree on the import order of requests.']),
];
