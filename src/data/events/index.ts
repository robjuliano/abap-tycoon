import type { Attr, Effects, EventChoice, GameEventDef, L } from '../../types';

/** Escolha com resultado garantido. */
const c = (label: L, ok: Effects, okText: L): EventChoice => ({ label, ok, okText });
/** Escolha com teste de atributo (opcionalmente favorecido por uma habilidade). */
const k = (label: L, attr: Attr, target: number, ok: Effects, okText: L, fail: Effects, failText: L, skill?: string): EventChoice =>
  ({ label, check: { attr, target, skill }, ok, okText, fail, failText });
const ev = (id: string, weight: number, title: L, text: L, choices: EventChoice[], extra: Partial<GameEventDef> = {}): GameEventDef =>
  ({ id, weight, title, text, choices, ...extra });

export const FRIDAY_EVENT = 'friday';

export const EVENT_LIST: GameEventDef[] = [
  // Consultor independente.
  ev('slowmarket', 5, ['Agenda vazia', 'Empty calendar'], ['Ninguém respondeu as suas mensagens esta semana. Os clientes estão segurando orçamento.', 'Nobody answered your messages this week. Clients are holding back their budgets.'], [
    k(['Ligar para clientes antigos', 'Call former clients'], 'negotiation', 60, { market: 1, rep: 2, hours: 3, freelance: true }, ['Dois clientes antigos tinham demanda guardada. A agenda voltou a encher.', 'Two former clients had work on hold. Your calendar is filling up again.'], { stress: 8, hours: 3 }, ['Muita conversa, nenhum contrato. Ainda.', 'Lots of talk, no contracts. Yet.'], 'consulting'),
    c(['Publicar um artigo técnico', 'Publish a technical article'], { xp: 90, rep: 3, hours: 4 }, ['O artigo rodou bastante. Leads chegam com o tempo.', 'The article got shared a lot. Leads will come in time.']),
    c(['Aproveitar para descansar', 'Take the chance to rest'], { energy: 25, stress: -12, market: -1 }, ['Descansou, mas o mês vai ser magro.', 'You rested, but it will be a lean month.']),
  ], { minLevel: 9 }),
  ev('latepayment', 5, ['Pagamento atrasado', 'Late payment'], ['Um cliente avisou que a fatura do mês passado vai atrasar “só uns dias”.', 'A client says last month’s invoice will be late, “just a few days”.'], [
    k(['Cobrar com firmeza e educação', 'Chase it, firm but polite'], 'negotiation', 55, { money: 600, stress: 3 }, ['Pagaram em dia e ainda mandaram os juros do contrato.', 'They paid on time, contract interest included.'], { money: -900, stress: 10 }, ['Atrasou mesmo. Você entrou no cheque especial.', 'It was late anyway. You went into overdraft.']),
    c(['Aceitar o atraso', 'Accept the delay'], { money: -700, stress: 6, rep: 1 }, ['O cliente ficou grato. Seu banco, nem tanto.', 'The client was grateful. Your bank, less so.']),
  ], { minLevel: 9 }),
  ev('taxletter', 4, ['Carta da Receita', 'Letter from the tax office'], ['Chegou uma notificação: uma divergência na declaração da sua empresa.', 'A notice arrived: a mismatch in your company’s tax return.'], [
    c(['Passar para o contador', 'Hand it to the accountant'], { money: -500, stress: -2, hours: 1 }, ['Resolvido em uma tarde, por uma taxa honesta.', 'Sorted in an afternoon, for a fair fee.']),
    k(['Resolver sozinho', 'Handle it yourself'], 'functional', 60, { stress: 4, hours: 4, xp: 40 }, ['Era um erro de digitação. Corrigido sem multa.', 'It was a typo. Fixed with no fine.'], { money: -1800, stress: 15, hours: 6 }, ['Multa e juros. Da próxima vez, o contador.', 'Fine and interest. Next time, the accountant.'], 'fi'),
  ], { minLevel: 9 }),
  // Especialista e Arquiteto.
  ev('designreview', 7, ['Revisão de design', 'Design review'], ['O time apresenta a solução de um projeto grande. Você vê um acoplamento perigoso no centro de tudo.', 'The team presents a big project’s solution. You spot a dangerous coupling at its core.'], [
    k(['Apontar e propor alternativa', 'Point it out and propose an alternative'], 'communication', 55, { rep: 4, xp: 120, hours: 2 }, ['A equipe adotou a alternativa. Meses de dor evitados.', 'The team adopted the alternative. Months of pain avoided.'], { rep: -2, stress: 10, hours: 2 }, ['A discussão esquentou e ninguém mudou de ideia.', 'The discussion got heated and nobody changed their mind.'], 'leadership'),
    c(['Aprovar com ressalvas por escrito', 'Approve with written caveats'], { rep: 1, xp: 40, hours: 1 }, ['Registrado. Se der errado, está documentado.', 'On record. If it goes wrong, it is documented.']),
    c(['Aprovar para não atrasar', 'Approve to avoid delays'], { rep: -3, stress: 6 }, ['O acoplamento vai cobrar a conta mais tarde.', 'The coupling will send its bill later.']),
  ], { minLevel: 7 }),
  ev('mentoring', 6, ['Mentoria', 'Mentoring'], ['Uma desenvolvedora júnior pede ajuda: está travada há dois dias em um dump.', 'A junior developer asks for help: she has been stuck on a dump for two days.'], [
    c(['Depurar junto, explicando o caminho', 'Debug together, explaining each step'], { hours: 2, xp: 60, rep: 3, stress: -4 }, ['Ela achou o erro sozinha no fim. Você lembrou por que gosta disso.', 'She found the bug herself in the end. You remembered why you enjoy this.']),
    c(['Resolver rápido e mandar o código', 'Fix it fast and send the code'], { hours: 0.5, rep: 1 }, ['Resolvido. Semana que vem ela volta com outro igual.', 'Fixed. Next week she will be back with the same problem.']),
    c(['Indicar a documentação', 'Point her to the docs'], { rep: -1 }, ['“Ok…” A mensagem ficou no ar.', '“Ok…” The message hung in the air.']),
  ], { minLevel: 7 }),
  ev('incident3am', 5, ['Incidente às 3h', '3 AM incident'], ['O celular toca às 3h: a integração com o banco parou e os pagamentos do dia não saíram.', 'Your phone rings at 3 AM: the bank integration stopped and today’s payments did not go out.'], [
    k(['Liderar a sala de crise', 'Lead the war room'], 'leadership', 50, { rep: 6, xp: 150, energy: -30, stress: 10 }, ['Pagamentos saíram às 6h. O diretor mandou um obrigado.', 'Payments went out at 6 AM. The director sent a thank-you.'], { rep: -3, energy: -40, stress: 22 }, ['Cada um puxou para um lado. Só voltou à tarde.', 'Everyone pulled in a different direction. It came back in the afternoon.'], 'leadership'),
    k(['Investigar sozinho os logs', 'Dig through the logs alone'], 'quality', 60, { rep: 3, xp: 80, energy: -35, stress: 12 }, ['Certificado vencido. Trocado, pagamentos liberados.', 'An expired certificate. Replaced, payments released.'], { energy: -40, stress: 20, rep: -2 }, ['Você ficou acordado à toa.', 'You stayed up for nothing.'], 'webservices'),
    c(['Acionar o plantão e voltar a dormir', 'Page the on-call team and go back to sleep'], { rep: -2, energy: 5 }, ['Resolveram às 9h. Perguntaram onde você estava.', 'They fixed it at 9 AM. They asked where you were.']),
  ], { minLevel: 7, tags: ['incident'] }),
  ev('tradeoff', 6, ['Decisão de arquitetura', 'Architecture decision'], ['Prazo curto: estender o standard por um caminho rápido não liberado, ou fazer o certo com APIs liberadas e atrasar duas semanas?', 'Tight deadline: extend standard through a quick unreleased path, or do it right with released APIs and slip two weeks?'], [
    k(['Defender o caminho limpo com números', 'Defend the clean path with numbers'], 'negotiation', 55, { rep: 5, xp: 120, deadline: 3 }, ['A diretoria aceitou o prazo. A próxima atualização vai passar liso.', 'The board accepted the date. The next upgrade will go smoothly.'], { rep: -2, stress: 12 }, ['Prazo mantido, e você ainda ficou com fama de lento.', 'Deadline kept, and you got a reputation for being slow.'], 'cleancore'),
    c(['Atalho documentado como dívida técnica', 'Shortcut, logged as technical debt'], { rep: 1, xp: 30, bugs: 1 }, ['Entregue no prazo. A dívida ficou registrada no backlog.', 'Delivered on time. The debt is logged in the backlog.']),
    c(['Atalho sem avisar ninguém', 'Shortcut without telling anyone'], { rep: -4, bugs: 2 }, ['Funcionou. Até a próxima atualização.', 'It worked. Until the next upgrade.']),
  ], { minLevel: 7, needsTicket: true }),
  ev('friday', 0, ['Incidente crítico em produção', 'Critical production incident'],
    ['Sexta-feira, 17h58. O faturamento do cliente parou após um transporte.', 'Friday, 5:58 PM. Billing stopped after a transport.'], [
      k(['Investigar o dump', 'Investigate the dump'], 'quality', 24, { rep: 6, xp: 90, energy: -18, stress: 8, hours: 2 }, ['Um campo vazio na ST22. Corrigido antes das 20h.', 'An empty field in ST22. Fixed before 8 PM.'], { rep: -3, energy: -30, stress: 20, hours: 5 }, ['Você se perdeu no dump até de madrugada.', 'You got lost in the dump until dawn.'], 'debugging'),
      k(['Acionar o consultor funcional', 'Call the functional consultant'], 'communication', 20, { rep: 4, xp: 40, stress: 5, hours: 2 }, ['Era configuração. Resolvido em equipe.', 'It was configuration. Solved together.'], { rep: -2, stress: 14, hours: 4 }, ['Ele já estava no happy hour.', 'They were already at happy hour.']),
      k(['Pedir autorização para reverter', 'Request approval to revert'], 'negotiation', 18, { rep: 2, stress: 4, hours: 1 }, ['Reversão aprovada. Faturamento voltou.', 'Revert approved. Billing is back.'], { rep: -3, stress: 15, hours: 4 }, ['O comitê de mudanças só se reúne segunda.', 'The change board only meets on Monday.']),
      c(['Escalar para o suporte', 'Escalate to support'], { rep: -2, stress: 2, money: -150 }, ['Resolveram, mas cobraram e anotaram seu nome.', 'They fixed it, charged for it and noted your name.']),
    ], { tags: ['incident'] }),
  ev('vpn', 10, ['VPN desconectou', 'VPN disconnected'], ['A VPN caiu pela quarta vez hoje.', 'The VPN dropped for the fourth time today.'], [
    c(['Reconectar com paciência', 'Reconnect patiently'], { hours: 1.5, stress: 6 }, ['Token, senha, token de novo.', 'Token, password, token again.']),
    c(['Usar o 5G do celular', 'Use your phone hotspot'], { money: -60, hours: 0.5 }, ['Funcionou. A fatura agradece.', 'It worked. Your bill says thanks.']),
    c(['Aproveitar a pausa', 'Enjoy the break'], { hours: 2, energy: 10, stress: -6, rep: -1 }, ['Descanso involuntário, mas notado.', 'An involuntary but noticed break.']),
  ]),
  ev('spec', 9, ['Especificação incompleta', 'Incomplete specification'], ['O consultor funcional enviou a spec: “fazer igual ao outro”.', 'The functional consultant sent the spec: “same as the other one”.'], [
    k(['Marcar um alinhamento', 'Schedule an alignment'], 'communication', 18, { hours: 1.5, bugs: -1, rep: 1 }, ['Requisitos esclarecidos.', 'Requirements clarified.'], { hours: 3, stress: 8 }, ['A reunião gerou mais dúvidas.', 'The meeting raised more questions.']),
    k(['Deduzir pelo processo', 'Infer it from the process'], 'functional', 22, { xp: 40, bugs: -1 }, ['Você conhece o processo. Acertou.', 'You know the process. Nailed it.'], { bugs: 2, stress: 5 }, ['Deduziu errado.', 'Wrong guess.']),
    c(['Programar assim mesmo', 'Code it anyway'], { bugs: 2 }, ['Rápido agora, caro depois.', 'Fast now, expensive later.']),
  ], { needsTicket: true }),
  ev('scope', 8, ['Cliente mudou o escopo', 'Scope change'], ['“É só uma coisinha a mais.” São doze.', '“Just one small thing.” It is twelve.'], [
    k(['Negociar prazo', 'Negotiate the deadline'], 'negotiation', 16, { deadline: 2, hours: 2, rep: 1 }, ['Ganhou dois dias.', 'You got two more days.'], { hours: 3, stress: 10 }, ['Escopo maior, prazo igual.', 'Bigger scope, same date.'], 'negotiation'),
    c(['Absorver sem reclamar', 'Absorb it quietly'], { hours: 4, stress: 12, rep: 3, xp: 30 }, ['O cliente amou. Suas costas não.', 'The client loved it. Your back did not.']),
    c(['Recusar a mudança', 'Refuse the change'], { rep: -4, stress: -3 }, ['Escopo protegido, relação nem tanto.', 'Scope protected, relationship less so.']),
  ], { needsTicket: true }),
  ev('meeting', 9, ['Reunião que podia ser e-mail', 'A meeting that could be an email'], ['Convite de 2h: “Alinhamento do alinhamento”.', '2h invite: “Alignment about the alignment”.'], [
    c(['Participar atento', 'Attend attentively'], { hours: 2, rep: 2, stress: 5 }, ['Você foi visto concordando.', 'You were seen nodding.']),
    k(['Propor resolver por e-mail', 'Suggest an email instead'], 'communication', 25, { rep: 2, stress: -5 }, ['Aplausos silenciosos.', 'Silent applause.'], { rep: -3, hours: 2 }, ['Agora há uma reunião sobre isso.', 'Now there is a meeting about that.']),
    c(['Entrar mudo e programar', 'Join muted and code'], { hours: 0.5, stress: 3, bugs: 1 }, ['“Pode repetir a pergunta?”', '“Can you repeat the question?”']),
  ]),
  ev('lock', 6, ['Request bloqueada', 'Locked request'], ['O objeto está preso na request de alguém em férias.', 'The object is locked in a vacationer’s request.'], [
    k(['Falar com o Basis', 'Talk to Basis'], 'communication', 15, { hours: 1, xp: 20 }, ['Desbloqueado com educação.', 'Politely unlocked.'], { hours: 3, stress: 6 }, ['Abra um chamado, disseram.', '“Open a ticket”, they said.']),
    c(['Esperar o dono voltar', 'Wait for the owner'], { hours: 4, stress: 3 }, ['Paciência é uma virtude.', 'Patience is a virtue.']),
    k(['Criar uma cópia paralela', 'Make a parallel copy'], 'abap', 30, { hours: 1, xp: 25 }, ['Cópia controlada e documentada.', 'A controlled, documented copy.'], { bugs: 2, rep: -2 }, ['Duas versões, uma confusão.', 'Two versions, one mess.']),
  ], { needsTicket: true }),
  ev('down', 6, ['Ambiente SAP indisponível', 'SAP system unavailable'], ['O ambiente DEV não responde. “Manutenção não programada”.', 'DEV is not responding. “Unplanned maintenance”.'], [
    c(['Ler documentação', 'Read documentation'], { hours: 2, xp: 50, energy: -5 }, ['Tempo bem usado.', 'Time well spent.']),
    c(['Tirar um cochilo', 'Take a nap'], { hours: 2, energy: 25, stress: -8 }, ['Acordou novo.', 'Woke up refreshed.']),
    k(['Ajudar o Basis', 'Help Basis'], 'abap', 35, { hours: 1, rep: 4, xp: 40 }, ['Você achou o job que travou tudo.', 'You found the job that froze everything.'], { hours: 3, stress: 8 }, ['Mais gente olhando, mesmo resultado.', 'More eyes, same result.']),
  ]),
  ev('surprise', 7, ['Short Dump inesperado', 'Unexpected Short Dump'], ['GETWA_NOT_ASSIGNED em um programa que “ninguém mexeu”.', 'GETWA_NOT_ASSIGNED in a program “nobody touched”.'], [
    k(['Depurar até a causa', 'Debug to the root cause'], 'quality', 22, { xp: 60, rep: 3, hours: 2, energy: -8 }, ['Field-symbol sem ASSIGN. Clássico.', 'Unassigned field symbol. Classic.'], { hours: 4, stress: 12 }, ['O breakpoint nunca parou.', 'The breakpoint never hit.'], 'debugging'),
    c(['Colocar um IF e seguir', 'Add an IF and move on'], { hours: 0.5, bugs: 1, rep: -1 }, ['O sintoma sumiu. A causa não.', 'The symptom is gone. The cause is not.']),
    c(['Encaminhar ao autor original', 'Forward to the original author'], { rep: -1, stress: -2 }, ['O autor saiu em 2011.', 'The author left in 2011.']),
  ], { tags: ['incident'] }),
  ev('snote', 5, ['Nota SAP não aplica', 'SAP Note cannot be applied'], ['A SNOTE diz “não pode ser implementada”. O texto está em inglês técnico.', 'SNOTE says “cannot be implemented”. Dense technical text.'], [
    k(['Ler os pré-requisitos', 'Read the prerequisites'], 'english', 22, { xp: 50, rep: 3, hours: 1.5 }, ['Faltava uma nota anterior.', 'A prerequisite note was missing.'], { hours: 4, stress: 9 }, ['“Obsolete” não era o que você pensava.', '“Obsolete” did not mean what you thought.'], 'english'),
    c(['Aplicar manualmente', 'Apply it by hand'], { hours: 3, bugs: 1, xp: 30 }, ['Copiar e colar com fé.', 'Copy, paste and pray.']),
    c(['Abrir incidente com o fabricante', 'Open a vendor incident'], { hours: 1, stress: 4 }, ['Resposta em três a cinco dias úteis.', 'Reply in three to five business days.']),
  ]),
  ev('access', 6, ['Acesso expirado', 'Access expired'], ['Sua senha de produção venceu justo agora.', 'Your password expired right now.'], [
    c(['Preencher o formulário', 'Fill in the form'], { hours: 2, stress: 5 }, ['Três aprovações depois, entrou.', 'Three approvals later, you are in.']),
    k(['Pedir um favor ao gestor', 'Ask your manager a favor'], 'negotiation', 15, { hours: 0.5 }, ['Liberado em minutos.', 'Unlocked in minutes.'], { hours: 3, rep: -1 }, ['“Siga o processo.”', '“Follow the process.”']),
    k(['Usar a senha de um colega', 'Use a coworker’s password'], 'communication', 60, { rep: -2 }, ['Passou, mas deu um frio na barriga.', 'It worked, with a knot in your stomach.'], { rep: -8, stress: 20, money: -200 }, ['A auditoria viu. Nunca mais.', 'Audit noticed. Never again.']),
  ]),
  ev('atc300', 5, ['ATC encontrou 300 problemas', 'ATC found 300 findings'], ['A variante nova de ATC não perdoou ninguém.', 'The new ATC variant spared no one.'], [
    k(['Corrigir os prioritários', 'Fix the priority ones'], 'quality', 28, { hours: 3, xp: 70, rep: 4, bugs: -2 }, ['Prioridade 1 zerada.', 'Priority 1 cleared.'], { hours: 5, stress: 12 }, ['Corrigiu 3, surgiram 7.', 'Fixed 3, got 7 more.'], 'cleancore'),
    c(['Pedir isenção', 'Request exemptions'], { rep: -2, hours: 0.5 }, ['Isenção temporária. Para sempre.', 'Temporary exemption. Forever.']),
    c(['Corrigir com pseudo-comentários', 'Silence with pseudo-comments'], { bugs: 2, stress: -2 }, ['O ATC ficou verde. Só ele.', 'ATC went green. Only ATC.']),
  ]),
  ev('wfagent', 4, ['Workflow sem agentes', 'Workflow found no agents'], ['200 aprovações paradas: nenhum aprovador determinado.', '200 stuck approvals: no agent determined.'], [
    k(['Analisar a regra', 'Analyze the rule'], 'functional', 28, { xp: 60, rep: 3, hours: 2 }, ['Posição vaga no organograma.', 'A vacant position in the org chart.'], { hours: 4, stress: 10 }, ['O log não ajudou.', 'The log was no help.'], 'workflow'),
    c(['Encaminhar manualmente', 'Forward manually'], { hours: 3, energy: -10, rep: 1 }, ['200 cliques depois…', '200 clicks later…']),
    c(['Devolver ao funcional', 'Send it back to functional'], { rep: -1, stress: -3 }, ['Pingue-pongue iniciado.', 'Ping-pong started.']),
  ]),
  ev('legacy', 7, ['Legado sem documentação', 'Undocumented legacy code'], ['FORM ZZ_TESTE2_NOVO_FINAL, 3.000 linhas, zero comentários.', 'FORM ZZ_TEST2_NEW_FINAL, 3,000 lines, no comments.'], [
    k(['Documentar enquanto entende', 'Document while learning it'], 'abap', 25, { hours: 2, xp: 70, rep: 2 }, ['O próximo dev vai agradecer.', 'The next dev will thank you.'], { hours: 4, stress: 10 }, ['Você abandonou na linha 900.', 'You gave up on line 900.']),
    c(['Mexer só no necessário', 'Touch only what is needed'], { hours: 0.5, bugs: 1 }, ['Cirurgia no escuro.', 'Surgery in the dark.']),
    k(['Refatorar tudo', 'Refactor everything'], 'quality', 40, { hours: 5, xp: 150, rep: 6 }, ['Obra de arte.', 'A work of art.'], { hours: 6, stress: 18, bugs: 3 }, ['Agora são dois legados.', 'Now there are two legacies.'], 'oo'),
  ]),
  ev('selectloop', 7, ['SELECT dentro de LOOP', 'SELECT inside a LOOP'], ['Um programa faz 40 mil acessos ao banco. O DBA está a caminho.', 'A program hits the database 40k times. The DBA is coming.'], [
    k(['Reescrever com JOIN', 'Rewrite with a JOIN'], 'abap', 28, { hours: 1.5, xp: 60, rep: 4 }, ['De 20 minutos para 4 segundos.', 'From 20 minutes to 4 seconds.'], { hours: 3, bugs: 1, stress: 8 }, ['Rápido, mas com resultado errado.', 'Fast, but wrong results.'], 'performance'),
    c(['Aumentar o tempo máximo', 'Raise the runtime limit'], { rep: -3, stress: -2 }, ['O DBA anotou.', 'The DBA took note.']),
    c(['Rodar à noite em job', 'Schedule it overnight'], { stress: 2, rep: -1 }, ['Problema adiado para as 3h.', 'Problem postponed to 3 AM.']),
  ]),
  ev('order', 5, ['Transporte na ordem errada', 'Transports out of order'], ['A request antiga sobrescreveu a nova em QAS.', 'An older request overwrote the newer one in QAS.'], [
    k(['Reimportar na sequência', 'Re-import in sequence'], 'quality', 18, { hours: 1, xp: 30, rep: 2 }, ['Fila organizada.', 'Queue sorted.'], { hours: 3, bugs: 1 }, ['Faltou uma request no meio.', 'One request was missing.']),
    c(['Gerar uma request consolidada', 'Build a consolidated request'], { hours: 2.5 }, ['Lento e seguro.', 'Slow and safe.']),
    c(['Culpar o processo', 'Blame the process'], { rep: -3, stress: -4 }, ['Ninguém riu.', 'Nobody laughed.']),
  ], { tags: ['incident'] }),
  ev('ecc', 5, ['“No ECC funcionava”', '“It worked in ECC”'], ['Após a conversão, o saldo sumiu. A tabela antiga virou view.', 'After conversion the balance vanished. The old table is now a view.'], [
    k(['Adaptar ao novo modelo', 'Adapt to the new model'], 'abap', 36, { xp: 100, rep: 5, hours: 2.5 }, ['Agora lê da estrutura simplificada.', 'It now reads the simplified model.'], { hours: 4, stress: 12 }, ['O novo modelo venceu você.', 'The new model beat you.'], 'cds'),
    k(['Explicar a simplificação', 'Explain the simplification'], 'communication', 22, { rep: 3, hours: 1 }, ['O cliente entendeu o processo novo.', 'The client understood the new process.'], { rep: -3, stress: 8 }, ['“Mas no ECC funcionava.”', '“But it worked in ECC.”']),
    c(['Pedir ajuda à comunidade', 'Ask the community'], { hours: 3, xp: 40 }, ['Um estranho salvou seu dia.', 'A stranger saved your day.']),
  ], { tags: ['ecc'], minLevel: 2 }),
  ev('overwrite', 5, ['Código sobrescrito', 'Your code was overwritten'], ['Outro consultor salvou por cima do seu desenvolvimento.', 'Another consultant saved over your work.'], [
    k(['Recuperar pelo versionamento', 'Recover via version history'], 'abap', 20, { hours: 1, xp: 25 }, ['Versão resgatada.', 'Version rescued.'], { hours: 4, stress: 12 }, ['Só havia a versão de março.', 'Only the March version existed.']),
    k(['Conversar com o colega', 'Talk to the coworker'], 'communication', 18, { hours: 1.5, rep: 2 }, ['Vocês fizeram o merge juntos.', 'You merged together.'], { hours: 3, stress: 14 }, ['Virou discussão no corredor.', 'It became a hallway argument.']),
    c(['Refazer do zero', 'Redo it from scratch'], { hours: 4, stress: 8, bugs: -1 }, ['Ficou até melhor.', 'It came out better.']),
  ], { needsTicket: true }),
  ev('promo', 4, ['Gestor com uma proposta', 'Your manager has an offer'], ['“Quer mais responsabilidade? Tem um aumento… pequeno.”', '“Want more responsibility? There is a… small raise.”'], [
    k(['Negociar o aumento', 'Negotiate the raise'], 'negotiation', 22, { raise: 400, rep: 2 }, ['Aumento melhor que o proposto.', 'A better raise than offered.'], { stress: 6 }, ['A proposta evaporou.', 'The offer evaporated.'], 'negotiation'),
    c(['Aceitar de imediato', 'Accept right away'], { raise: 180, stress: 10, rep: 3 }, ['Mais salário, mais chamados mentais.', 'More pay, more pressure.']),
    c(['Recusar e manter o foco', 'Decline and stay focused'], { stress: -10, rep: -1 }, ['Sua paz agradece.', 'Your peace of mind approves.']),
  ], { minLevel: 1 }),
  ev('freela', 7, ['Proposta de freelance', 'Freelance proposal'], ['Um contato quer um serviço por fora, pago direto a você.', 'A contact wants a side job, paid straight to you.'], [
    c(['Aceitar a proposta', 'Take the offer'], { freelance: true, stress: 4 }, ['Apareceu um freelance na lista de chamados.', 'A freelance job appeared on your ticket board.']),
    k(['Aceitar e pedir sinal', 'Accept with a deposit'], 'negotiation', 14, { freelance: true, money: 250 }, ['Sinal na conta.', 'Deposit received.'], { rep: -1 }, ['O contato sumiu.', 'The contact vanished.']),
    c(['Recusar', 'Decline'], { stress: -3 }, ['Fim de semana preservado.', 'Weekend preserved.']),
  ]),
  ev('helpbug', 8, ['Colega pede ajuda', 'A coworker needs help'], ['“Tem cinco minutinhos para olhar um bug?”', '“Got five minutes to look at a bug?”'], [
    k(['Ajudar', 'Help out'], 'abap', 18, { hours: 1, rep: 3, xp: 45 }, ['Resolvido. Você ganhou um aliado.', 'Fixed. You made an ally.'], { hours: 3, stress: 6 }, ['Cinco minutos viraram três horas.', 'Five minutes became three hours.']),
    c(['Indicar a documentação', 'Point to the docs'], { rep: -1 }, ['Justo, porém frio.', 'Fair, but cold.']),
    c(['Ajudar tomando um café', 'Help over coffee'], { hours: 1.5, stress: -8, money: -30, rep: 2 }, ['Boa conversa, bug resolvido.', 'Good chat, bug fixed.']),
  ]),
  ev('hardware', 4, ['O computador antigo travou', 'The old computer froze'], ['Tela azul no meio da ativação.', 'Blue screen mid-activation.'], [
    c(['Levar à assistência', 'Take it to a repair shop'], { money: -280, hours: 2 }, ['Limpo e funcionando.', 'Cleaned and working.']),
    k(['Consertar você mesmo', 'Fix it yourself'], 'english', 14, { hours: 1.5, xp: 20 }, ['Um fórum gringo tinha a resposta.', 'A forum had the answer.'], { hours: 4, stress: 10 }, ['Sobraram dois parafusos.', 'Two screws left over.']),
    c(['Reiniciar e rezar', 'Reboot and pray'], { hours: 1, stress: 6, bugs: 1 }, ['Voltou, mas perdeu alterações.', 'It is back, minus some changes.']),
  ]),
  ev('community', 4, ['Encontro da comunidade ABAP', 'ABAP community meetup'], ['Há um evento hoje à noite com palestras e pizza.', 'There is a meetup tonight with talks and pizza.'], [
    c(['Assistir', 'Attend'], { hours: 2, xp: 60, stress: -10, money: -50 }, ['Ideias novas e pizza.', 'Fresh ideas and pizza.']),
    k(['Palestrar', 'Give a talk'], 'communication', 25, { hours: 3, rep: 8, xp: 90, energy: -12 }, ['Plateia empolgada.', 'The crowd loved it.'], { hours: 3, rep: -1, stress: 15 }, ['A demo falhou ao vivo.', 'The live demo failed.']),
    c(['Ficar em casa', 'Stay home'], { energy: 8 }, ['Pantufas vencem.', 'Slippers win.']),
  ]),
  // O nobreak da loja evita este evento.
  ev('power', 5, ['Queda de energia', 'Power outage'], ['A luz piscou e o computador desligou. A última gravação foi há 40 minutos.', 'The lights flickered and the computer died. Your last save was 40 minutes ago.'], [
    c(['Esperar a energia voltar', 'Wait for the power to come back'], { hours: 2, stress: 8 }, ['Voltou. O trabalho não salvo, não.', 'It came back. The unsaved work did not.']),
    c(['Ir trabalhar na padaria com Wi-Fi', 'Work from the bakery with Wi-Fi'], { hours: 1, money: -45, energy: -5 }, ['Café, pão de queijo e VPN lenta.', 'Coffee, cheese bread and a slow VPN.']),
    k(['Refazer de memória', 'Redo it from memory'], 'quality', 22, { hours: 0.5, xp: 25 }, ['Saiu até melhor da segunda vez.', 'It came out even better the second time.'], { hours: 1.5, bugs: 1, stress: 6 }, ['Esqueceu um IF importante.', 'You forgot an important IF.']),
  ], { needsTicket: true }),
  // Só para quem adotou o gato.
  ev('catkeys', 6, ['O gato no teclado', 'The cat on the keyboard'], ['O gato atravessou o teclado e ativou alguma coisa. Na tela: “jjjjjjjjjjjjjjjj”.', 'The cat walked across the keyboard and activated something. On screen: “jjjjjjjjjjjjjjjj”.'], [
    c(['Desfazer tudo com calma', 'Calmly undo everything'], { hours: 0.5, stress: -4 }, ['Nada grave. Ele ronrona orgulhoso.', 'Nothing serious. It purrs proudly.']),
    c(['Fazer uma pausa para carinho', 'Take a petting break'], { hours: 1, stress: -12, energy: 6 }, ['Os dois ficaram mais calmos.', 'You both feel calmer.']),
    k(['Conferir o que foi ativado', 'Check what got activated'], 'quality', 18, { xp: 20 }, ['Só um comentário novo no código. Mantido.', 'Just a new code comment. Kept.'], { bugs: 1, hours: 1 }, ['Ele apagou um ponto final. Dump à vista.', 'It deleted a period. A dump is coming.']),
  ], { needsEquipment: 'cat' }),
];
export const EVENT = Object.fromEntries(EVENT_LIST.map((e) => [e.id, e])) as Record<string, GameEventDef>;
