import type { Attributes, SkillDef } from '../../types';

type Row = [string, string, string, 1 | 2 | 3 | 4, string, Partial<Attributes>];
const rows = (branch: SkillDef['branch'], list: Row[]): SkillDef[] =>
  list.map(([id, pt, en, tier, req, bonus]) => ({
    id, branch, tier, bonus, name: [pt, en], requires: req ? req.split(',') : [],
  }));

export const SKILLS: SkillDef[] = [
  ...rows('classic', [
    ['syntax', 'Sintaxe básica', 'Basic syntax', 1, '', { abap: 3 }],
    ['structures', 'Estruturas', 'Structures', 1, 'syntax', { abap: 3, quality: 1 }],
    ['itabs', 'Tabelas internas', 'Internal tables', 1, 'structures', { abap: 4, quality: 2 }],
    ['opensql', 'Open SQL', 'Open SQL', 2, 'itabs', { abap: 4, productivity: 2 }],
    ['reports', 'Reports', 'Reports', 1, 'syntax', { abap: 3, productivity: 2 }],
    ['alv', 'ALV', 'ALV', 2, 'reports,itabs', { abap: 3, productivity: 2 }],
    ['modulepool', 'Module Pool', 'Module Pool', 2, 'reports', { abap: 3, functional: 1 }],
    ['functions', 'Function Modules', 'Function Modules', 2, 'itabs', { abap: 3, quality: 2 }],
  ]),
  ...rows('advanced', [
    ['oo', 'Orientação a objetos', 'Object orientation', 3, 'functions', { abap: 5, quality: 4 }],
    ['bapi', 'BAPIs', 'BAPIs', 2, 'functions', { abap: 2, functional: 3 }],
    ['badi', 'BAdIs', 'BAdIs', 3, 'oo', { abap: 3, functional: 2 }],
    ['enhancements', 'Enhancements', 'Enhancements', 2, 'functions', { abap: 3, functional: 2 }],
    ['debugging', 'Debugging', 'Debugging', 2, 'itabs', { quality: 5, productivity: 3 }],
    ['performance', 'Performance', 'Performance', 3, 'opensql,debugging', { abap: 4, quality: 3 }],
    ['workflow', 'Workflow', 'Workflow', 3, 'bapi', { abap: 2, functional: 4 }],
    ['webservices', 'Web Services', 'Web Services', 3, 'functions,english', { abap: 3, english: 2 }],
  ]),
  ...rows('modern', [
    ['cds', 'CDS Views', 'CDS Views', 3, 'opensql', { abap: 5, productivity: 2 }],
    ['amdp', 'AMDP', 'AMDP', 4, 'cds,performance', { abap: 4, productivity: 2 }],
    ['odata', 'OData', 'OData', 3, 'cds,webservices', { abap: 4 }],
    ['rap', 'RAP', 'RAP', 4, 'odata,oo', { abap: 6, productivity: 3 }],
    ['fiori', 'Fiori', 'Fiori', 3, 'odata', { functional: 3, productivity: 2 }],
    ['abapcloud', 'ABAP Cloud', 'ABAP Cloud', 4, 'rap', { abap: 5, quality: 3 }],
    ['btp', 'BTP', 'BTP', 4, 'webservices,english', { abap: 3, english: 3 }],
    ['cleancore', 'Clean Core', 'Clean Core', 4, 'abapcloud,enhancements', { quality: 6, abap: 3 }],
  ]),
  ...rows('functional', [
    ['fi', 'FI', 'FI', 1, '', { functional: 5 }],
    ['co', 'CO', 'CO', 2, 'fi', { functional: 5 }],
    ['mm', 'MM', 'MM', 1, '', { functional: 5 }],
    ['sd', 'SD', 'SD', 1, '', { functional: 5 }],
    ['pp', 'PP', 'PP', 2, 'mm', { functional: 5 }],
    ['pm', 'PM', 'PM', 2, 'mm', { functional: 5 }],
    ['ehs', 'EHS', 'EHS', 2, 'pm', { functional: 5 }],
  ]),
  ...rows('professional', [
    ['english', 'Inglês', 'English', 2, '', { english: 25 }],
    ['communication', 'Comunicação', 'Communication', 1, '', { communication: 20, functional: 2 }],
    ['negotiation', 'Negociação', 'Negotiation', 2, 'communication', { negotiation: 25 }],
    ['projects', 'Gestão de projetos', 'Project management', 3, 'communication', { productivity: 4, leadership: 10 }],
    ['leadership', 'Liderança', 'Leadership', 3, 'negotiation', { leadership: 25, communication: 5 }],
    ['ai', 'Inteligência artificial', 'Artificial intelligence', 3, 'english,debugging', { productivity: 10, quality: -1 }],
  ]),
];
export const SKILL = Object.fromEntries(SKILLS.map((s) => [s.id, s])) as Record<string, SkillDef>;

export const BRANCHES: Record<SkillDef['branch'], [string, string]> = {
  classic: ['ABAP clássico', 'Classic ABAP'],
  advanced: ['ABAP avançado', 'Advanced ABAP'],
  modern: ['ABAP moderno', 'Modern ABAP'],
  functional: ['Funcional', 'Functional'],
  professional: ['Profissional', 'Professional'],
};
