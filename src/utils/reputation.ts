/** Reputação não tem teto: só não fica negativa. Toda mudança de reputação passa por aqui. */
export const addReputation = (s: { reputation: number }, delta: number) => {
  s.reputation = Math.max(0, s.reputation + delta);
};
