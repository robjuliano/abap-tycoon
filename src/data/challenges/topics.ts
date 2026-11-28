import type { Challenge, L } from '../../types';

export const PERF: L = ['Performance', 'Performance'];
export const ERR: L = ['Encontre o erro', 'Find the bug'];
export const DUMP: L = ['Short Dump', 'Short Dump'];
export const ITAB: L = ['Tabelas internas', 'Internal tables'];
export const TX: L = ['Transações', 'Transactions'];
export const SEQ: L = ['Sequência', 'Sequence'];
export const SYNTAX: L = ['Sintaxe', 'Syntax'];
export const SQL: L = ['Open SQL', 'Open SQL'];
export const MODERN: L = ['ABAP moderno', 'Modern ABAP'];
export const OO: L = ['Orientação a objetos', 'Object orientation'];
export const EXT: L = ['Extensões', 'Extensions'];
export const INTEG: L = ['Integração', 'Integration'];
export const UI: L = ['Telas e relatórios', 'Screens and reports'];
export const QUALITY: L = ['Qualidade', 'Quality'];
export const CDS: L = ['CDS', 'CDS'];
export const RAP: L = ['RAP', 'RAP'];
export const CLOUD: L = ['ABAP Cloud', 'ABAP Cloud'];
export const BIZ: L = ['Processos de negócio', 'Business processes'];
export const WORK: L = ['Dia a dia do projeto', 'Project life'];

/** Mesmo texto nos dois idiomas (código, nomes de transação). */
export const same = (...s: string[]): L[] => s.map((x) => [x, x] as const);

/**
 * Pergunta de múltipla escolha. A primeira alternativa é a correta: a tela embaralha a ordem.
 * `tags` são ids de habilidades (src/data/skills), separados por vírgula.
 */
export const ask = (id: string, tier: Challenge['tier'], tags: string, topic: L, question: L, options: L[], explain: L, extra: Partial<Challenge> = {}): Challenge =>
  ({ id, kind: 'choice', tier, tags: tags ? tags.split(',') : [], topic, question, options, answer: 0, explain, ...extra });

/** Pergunta de sequência: os passos já vêm na ordem certa. */
export const steps = (id: string, tier: Challenge['tier'], tags: string, question: L, list: L[], explain: L): Challenge =>
  ({ id, kind: 'order', tier, tags: tags ? tags.split(',') : [], topic: SEQ, question, options: list, answer: 0, explain });
