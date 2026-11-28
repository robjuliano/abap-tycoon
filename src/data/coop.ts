import type { L } from '../types';

/**
 * Projetos em equipe do escritório compartilhado (multiplayer B2). O servidor só conhece o id e o
 * tamanho; título, descrição e fases são montados aqui, nos dois idiomas.
 */
export type CoopSize = 'm' | 'l' | 'xl';
export interface CoopProjectDef { id: string; size: CoopSize; minLevel: number; title: L; description: L }

export const COOP_PHASES: L[] = [['Análise', 'Analysis'], ['Desenvolvimento', 'Development'], ['Testes', 'Testing'], ['Transporte e virada', 'Transport and cutover']];
export const COOP_SIZES: Record<CoopSize, L> = { m: ['Médio', 'Medium'], l: ['Grande', 'Large'], xl: ['Gigante', 'Huge'] };

export const COOP_PROJECTS: CoopProjectDef[] = [
  { id: 'branchrollout', size: 'm', minLevel: 1, title: ['Rollout para nova filial', 'New branch rollout'],
    description: ['Uma filial nova abre em duas semanas: relatórios, formulários e interfaces precisam funcionar no primeiro dia.', 'A new branch opens in two weeks: reports, forms and interfaces must work on day one.'] },
  { id: 'datamigration', size: 'm', minLevel: 2, title: ['Migração de dados legados', 'Legacy data migration'],
    description: ['Trazer clientes, materiais e saldos do sistema antigo, com conferência linha a linha.', 'Bring customers, materials and balances over from the old system, reconciled line by line.'] },
  { id: 'fioriportal', size: 'l', minLevel: 3, title: ['Portal Fiori de fornecedores', 'Supplier Fiori portal'],
    description: ['Fornecedores vão consultar pedidos e enviar notas por um portal próprio, com serviços OData novos.', 'Suppliers will check orders and send invoices through their own portal, with new OData services.'] },
  { id: 'taxreformprogram', size: 'l', minLevel: 4, title: ['Programa da reforma tributária', 'Tax reform program'],
    description: ['Adaptar vendas, compras e fiscal aos novos tributos, rodando em paralelo com o modelo atual.', 'Adapt sales, purchasing and tax to the new taxes, running alongside the current model.'] },
  { id: 'brownfield', size: 'xl', minLevel: 5, title: ['Conversão para S/4HANA', 'S/4HANA conversion'],
    description: ['Converter o ERP antigo: ajustar código Z incompatível, testar tudo e virar no fim de semana combinado.', 'Convert the old ERP: fix incompatible Z code, test everything and cut over on the agreed weekend.'] },
  { id: 'cleancoreprogram', size: 'xl', minLevel: 7, title: ['Programa clean core', 'Clean core program'],
    description: ['Levar as extensões mais críticas para APIs liberadas e deixar o núcleo pronto para as próximas atualizações.', 'Move the most critical extensions to released APIs and leave the core ready for future upgrades.'] },
];
export const COOP_PROJECT = Object.fromEntries(COOP_PROJECTS.map((p) => [p.id, p])) as Record<string, CoopProjectDef>;
