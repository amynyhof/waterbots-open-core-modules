/**
 * NO SELF-INTRODUCTION AND NO "WELCOME" UNDER A HEADER THAT NAMES THE AGENT (the walk of 6 Dec, item 5, and of 7 Dec, item 3). The page's header
 * already says who is speaking, so an agent never says its own name or role, and never greets with "welcome". Phoebe's first line read "Hello,
 * and welcome. I'm Phoebe, and my job is to...": it becomes "I will...".
 *
 * Only the start of a reply is changed, and only when words are left after it. A reply with no introduction comes back as it was.
 * With `keepHello`, a "hi" or "hello" that came before the introduction stays: taking the name out must not take the greeting (the walk of 8 Dec).
 */

const GREETING = String.raw`(?:(?:hi|hello|hey|good (?:morning|afternoon|evening))(?:\s+there)?\b[\s,!.]*)?(?:(?:and\s+)?welcome\b[^.!?]*[.!?]\s*)?`;

/** "I'm Phoebe, the eligibility agent" and the same with "I am", "this is" or "my name is". */
function introFor(name: string): RegExp {
  return new RegExp(
    String.raw`^\s*${GREETING}(?:i['’]m|i am|this is|my name is)\s+${name}\b[^,.!?]*(?:,\s*(?!and\b)(?:the\s+)?(?:[\w-]+\s+){0,3}?(?:agent|lead|guide|mentor)\b)?[,;]?\s*(?:and\s+|[.!]\s*)?`,
    "i",
  );
}

/** A greeting that only welcomes, with no name after it: "Hello, and welcome." */
const WELCOME_ONLY = new RegExp(String.raw`^\s*(?:(?:hi|hello|hey)(?:\s+there)?\b[\s,!.]*)?(?:and\s+)?welcome\b[^.!?]*[.!?]\s*`, "i");

/** "my job is to find..." and "my role is to find..." after the name is gone: said in the first person. */
const MY_JOB = /^(?:my (?:job|role|work|task) is to|i['’]m here to|i am here to)\s+/i;

const HELLO = /^(hi|hello|hey)\b/i;

const up = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** The reply without the agent's introduction of itself and without a "welcome". */
export function withoutSelfIntro(reply: string, name: string, options: { keepHello?: boolean } = {}): string {
  const trimmed = reply.trimStart();
  let rest = trimmed.replace(introFor(name), "").trimStart();
  if (rest === trimmed) rest = trimmed.replace(WELCOME_ONLY, "").trimStart();
  if (rest === "" || rest === trimmed) return reply;
  rest = rest.replace(MY_JOB, "I will ");
  const hello = options.keepHello === true ? HELLO.exec(trimmed)?.[1] : undefined;
  return hello === undefined || HELLO.test(rest) ? up(rest) : `${up(hello.toLowerCase())}. ${up(rest)}`;
}
