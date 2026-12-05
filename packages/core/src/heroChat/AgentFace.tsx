/**
 * An agent's face, wherever one is drawn: its portrait, from brand/assets/bots, named in crew.ts.
 *
 * NO PLACEHOLDER LETTER PORTRAITS (the shared console page, rule 31, 28 Nov 2026). From 23 Nov 2026 Violet's initial
 * stood in for the portrait she did not have yet. From 29 Nov 2026 she has hers, drawn from the crew sheet, so every
 * agent has its real face and the letter is gone. The name is still passed, so a face with no words beside it can say
 * whose it is (`alt`).
 */

export default function AgentFace({ portrait, size, alt = '' }: { portrait: string; name: string; size: number; alt?: string }) {
  return <img src={portrait} alt={alt} width={size} height={size} style={{ display: 'block' }} />;
}
