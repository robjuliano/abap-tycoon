import type { Challenge, L } from '../../types';
import { PERF, ERR, DUMP, ITAB, TX, SEQ } from './topics';

const same = (...s: string[]): L[] => s.map((x) => [x, x] as const);
const q = (id: string, topic: L, question: L, options: L[], answer: number, explain: L, extra: Partial<Challenge> = {}): Challenge =>
  ({ id, kind: 'choice', tier: 1, tags: [], topic, question, options, answer, explain, ...extra });
const o = (id: string, topic: L, question: L, options: L[], explain: L): Challenge =>
  ({ id, kind: 'order', tier: 1, tags: [], topic, question, options, answer: 0, explain });


/** Primeiras perguntas do jogo; nível e habilidades ficam em META, abaixo. */
const LIST: Challenge[] = [
  q('selloop', PERF, ['Qual abordagem é geralmente mais adequada para evitar acessos repetitivos ao banco?', 'Which approach usually avoids repeated database access?'], [['Carregar os dados antes e usar uma tabela interna apropriada', 'Load the data upfront into a suitable internal table'], ['SELECT SINGLE dentro do LOOP, com WHERE pela chave', 'SELECT SINGLE inside the LOOP, with WHERE on the key'], ['COMMIT WORK a cada volta para liberar o banco', 'COMMIT WORK on each pass to free the database'], ['Aumentar o tempo máximo de execução do diálogo', 'Raise the maximum dialog runtime']], 0,
    ['Uma leitura em massa (ou um JOIN) reduz idas ao banco; uma tabela SORTED ou HASHED torna a busca em memória rápida.', 'One bulk read (or a JOIN) cuts round trips; a SORTED or HASHED table makes in-memory lookups fast.'], { performance: true }),
  q('fae', PERF, ['Antes de usar FOR ALL ENTRIES IN lt_keys, o que é essencial?', 'What is essential before FOR ALL ENTRIES IN lt_keys?'], [
    ['Verificar se lt_keys não está vazia', 'Check that lt_keys is not empty'], ['Executar um COMMIT', 'Run a COMMIT'], ['Usar SELECT *', 'Use SELECT *'], ['Declarar lt_keys como global', 'Declare lt_keys as global']], 0,
    ['Com a tabela vazia, a condição é ignorada e todos os registros que passam pelo restante são lidos.', 'With an empty table the condition is dropped and every row matching the rest is read.'], { performance: true }),
  q('efficient', PERF, ['Qual SELECT é mais eficiente para exibir número e data de pedidos de um cliente?', 'Which SELECT is most efficient to show order number and date for one customer?'], same(
    'SELECT * FROM vbak INTO TABLE @DATA(a).', 'SELECT vbeln, erdat FROM vbak WHERE kunnr = @p_kunnr INTO TABLE @DATA(b).', 'SELECT * FROM vbak INTO TABLE @DATA(c). DELETE c WHERE kunnr <> p_kunnr.', 'SELECT * FROM vbak WHERE kunnr = @p_kunnr INTO TABLE @DATA(d).'), 1,
    ['Filtre no banco e traga somente as colunas necessárias.', 'Filter in the database and fetch only the columns you need.'], { performance: true }),
  q('nested', PERF, ['Um LOOP aninhado lê itens de cada cabeçalho em uma STANDARD TABLE grande. O que ajuda mais?', 'A nested LOOP reads items per header from a large STANDARD TABLE. What helps most?'], [['Usar uma tabela SORTED ou chave secundária nos itens', 'Use a SORTED table or secondary key for items'], ['Trocar o LOOP interno por um DO com contador', 'Replace the inner LOOP with a counted DO'], ['Ler os itens do banco a cada cabeçalho', 'Re-read items from the database per header'], ['Usar CLEAR na área de trabalho a cada volta', 'CLEAR the work area on every pass']], 0,
    ['O acesso por chave ordenada evita varrer a tabela inteira a cada volta.', 'Sorted-key access avoids scanning the whole table on every iteration.'], { performance: true }),
  q('period', ERR, ['O que está errado?', 'What is wrong?'], [['Falta o ponto final na primeira linha', 'Missing period on the first line'], ['WRITE não aceita variáveis', 'WRITE cannot take variables'], ['TYPE i não existe', 'TYPE i does not exist']], 0,
    ['Toda instrução ABAP termina com ponto.', 'Every ABAP statement ends with a period.'], { code: "DATA lv_total TYPE i\nlv_total = 10.\nWRITE lv_total." }),
  q('subrc', ERR, ['Qual é o risco deste trecho?', 'What is the risk here?'], [['Usar o resultado sem checar sy-subrc', 'Using the result without checking sy-subrc'], ['SELECT SINGLE não aceita WHERE', 'SELECT SINGLE cannot use WHERE'], ['WRITE antes de COMMIT', 'WRITE before COMMIT']], 0,
    ['Sem checar sy-subrc você pode processar um registro que não foi encontrado.', 'Without checking sy-subrc you may process a row that was never found.'], { code: "SELECT SINGLE * FROM mara\n  WHERE matnr = @lv_matnr\n  INTO @DATA(ls_mara).\nWRITE ls_mara-mtart." }),
  q('modify', ITAB, ['Por que a tabela não muda?', 'Why does the table not change?'], [['wa é uma cópia; falta MODIFY ou usar ASSIGNING', 'wa is a copy; use MODIFY or ASSIGNING'], ['LOOP não permite alterar campos numéricos', 'LOOP does not allow changing numeric fields'], ['Falta ordenar a tabela antes do LOOP', 'The table must be sorted before the LOOP'], ['Falta COMMIT WORK depois do ENDLOOP', 'COMMIT WORK is missing after ENDLOOP']], 0,
    ['LOOP AT ... INTO copia a linha. ASSIGNING FIELD-SYMBOL altera a própria linha.', 'LOOP AT ... INTO copies the row. ASSIGNING FIELD-SYMBOL changes it in place.'], { code: "LOOP AT lt_items INTO DATA(wa).\n  wa-price = wa-price * 2.\nENDLOOP." }),
  q('binary', ITAB, ['Antes de READ TABLE ... BINARY SEARCH em uma tabela padrão, é preciso:', 'Before READ TABLE ... BINARY SEARCH on a standard table you must:'], [['Ordenar pela mesma chave da busca', 'Sort by the same search key'], ['Limpar a área de trabalho com CLEAR', 'Clear the work area with CLEAR'], ['Declarar a tabela com chave única', 'Declare the table with a unique key'], ['Usar COLLECT em vez de APPEND', 'Use COLLECT instead of APPEND']], 0,
    ['A busca binária pressupõe ordenação; sem isso o resultado é imprevisível.', 'Binary search assumes ordering; otherwise results are unreliable.']),
  q('hashed', ITAB, ['Qual tipo de tabela é indicado para muitas leituras por chave única completa?', 'Which table type suits many reads by a full unique key?'], same('STANDARD', 'HASHED', 'RANGE'), 1,
    ['A tabela HASHED tem tempo de acesso praticamente constante pela chave completa.', 'A HASHED table has near-constant access time by its full key.']),
  q('zerodiv', DUMP, ['Dump COMPUTE_INT_ZERODIVIDE. Qual a correção adequada?', 'Dump COMPUTE_INT_ZERODIVIDE. What is the right fix?'], [['Validar o divisor ou tratar cx_sy_zerodivide', 'Validate the divisor or handle cx_sy_zerodivide'], ['Aumentar a memória do processo de trabalho', 'Increase the work process memory'], ['Trocar o tipo i por tipo p com decimais', 'Change type i to type p with decimals'], ['Pedir ao Basis para reiniciar o servidor', 'Ask Basis to restart the server']], 0,
    ['Trate o caso de divisor zero explicitamente.', 'Handle the zero divisor explicitly.']),
  q('getwa', DUMP, ['GETWA_NOT_ASSIGNED indica:', 'GETWA_NOT_ASSIGNED means:'], [['Uso de field-symbol não atribuído', 'Use of an unassigned field symbol'], ['Tabela interna sem chave definida', 'Internal table without a defined key'], ['Falta de autorização para a tabela', 'Missing authorization for the table'], ['Estrutura com campos fora de ordem', 'Structure with fields out of order']], 0,
    ['Verifique IS ASSIGNED ou sy-subrc após o ASSIGN.', 'Check IS ASSIGNED or sy-subrc after ASSIGN.']),
  q('timeout', DUMP, ['TIME_OUT em diálogo: qual a melhor primeira ação?', 'TIME_OUT in dialog: best first action?'], [['Analisar o gargalo (SQL trace / runtime)', 'Analyze the bottleneck (SQL trace / runtime)'], ['Aumentar o limite global de tempo', 'Raise the global dialog time limit'], ['Pedir ao usuário para rodar de novo', 'Ask the user to run it again later']], 0,
    ['Primeiro meça: ST05 e SAT mostram onde o tempo é gasto.', 'Measure first: ST05 and SAT show where time goes.'], { performance: true }),
  q('st22', TX, ['Qual transação lista os Short Dumps?', 'Which transaction lists Short Dumps?'], same('SE11', 'ST22', 'SM30', 'SU01'), 1, ['ST22 é a análise de dumps ABAP.', 'ST22 is ABAP dump analysis.']),
  q('se11', TX, ['Onde se cria uma tabela transparente?', 'Where do you create a transparent table?'], same('SE11', 'SE80 apenas / only', 'ST05', 'SM37'), 0, ['SE11 é o ABAP Dictionary (em ADT, objetos de dicionário também podem ser criados).', 'SE11 is the ABAP Dictionary (ADT can create dictionary objects too).']),
  q('st05', TX, ['Qual ferramenta rastreia os comandos SQL executados?', 'Which tool traces executed SQL statements?'], same('ST05', 'SE93', 'SCC4', 'PFCG'), 0, ['ST05 é o trace de performance, incluindo SQL.', 'ST05 is the performance trace, including SQL.'], { performance: true }),
  o('flow', SEQ, ['Ordene o caminho seguro de uma alteração.', 'Order the safe path of a change.'], [['Desenvolver em DEV', 'Develop in DEV'], ['Teste unitário', 'Unit test'], ['Liberar a request', 'Release the request'], ['Validar em QAS', 'Validate in QAS'], ['Importar em PRD', 'Import into PRD']],
    ['Cada ambiente reduz o risco antes do próximo.', 'Each system reduces risk before the next one.']),
  o('report', SEQ, ['Ordene os eventos de um report clássico.', 'Order the events of a classic report.'], same('INITIALIZATION', 'AT SELECTION-SCREEN', 'START-OF-SELECTION', 'END-OF-SELECTION'),
    ['INITIALIZATION prepara valores; a tela é validada; depois vêm a seleção e o encerramento.', 'INITIALIZATION sets defaults, the screen is validated, then selection and wrap-up.']),
  o('bapiflow', SEQ, ['Ordene o uso correto de uma BAPI de gravação.', 'Order the correct use of a posting BAPI.'], [['Preencher parâmetros', 'Fill parameters'], ['Chamar a BAPI', 'Call the BAPI'], ['Analisar a tabela RETURN', 'Check the RETURN table'], ['BAPI_TRANSACTION_COMMIT (se não houve erro)', 'BAPI_TRANSACTION_COMMIT (if no errors)']],
    ['Só confirme depois de verificar as mensagens de retorno.', 'Only commit after checking the return messages.']),
];
const META: Record<string, [Challenge['tier'], string]> = {
  selloop: [2, 'opensql,performance'], fae: [2, 'opensql'], efficient: [1, 'opensql'], nested: [2, 'itabs,performance'],
  period: [1, 'syntax'], subrc: [1, 'opensql'], modify: [1, 'itabs'], binary: [2, 'itabs'], hashed: [2, 'itabs'],
  zerodiv: [1, 'exceptions'], getwa: [2, 'debugging'], timeout: [2, 'performance'], st22: [1, 'debugging'],
  se11: [1, 'structures'], st05: [2, 'performance'], flow: [1, ''], report: [1, 'reports'], bapiflow: [2, 'bapi'],
};
export const BASE: Challenge[] = LIST.map((c) => {
  const [tier, tags] = META[c.id]!;
  return { ...c, tier, tags: tags ? tags.split(',') : [] };
});
