"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { AgentTile } from "./ConsoleFrame.js";
import { agentColour } from "./agentColours.js";
import { SIGN_UP_WORDS } from "./consoleWords.js";
import { LOOK, token } from "./look.js";
import { TAP_MIN } from "./tap.js";

/**
 * SAVE AND SIGN UP (the console target of 12 Dec, change 6; picture 7): one centered card on the faded blue page. It says the project is
 * saved and asks for a name and an email, with one button, "Create my account". The site's own sign-in method goes under it (`below`), and
 * the site does the sign-up itself (`onCreate`); core draws the card and keeps no address.
 *
 * A person who already has an account, or who was invited to an organization by email and gets a membership at sign-up (A's risk 8), sees the
 * same card with its own words and one button (`account`, `onCarry`): no name or email boxes. The line under the button is the site's own.
 */
export interface SignUpCardProps {
  /** The project's name, as the person gave it. None: "your project". */
  projectName?: string;
  /** The site creates the account. */
  onCreate: (person: { name: string; email: string }) => void;
  /** The site's own sign-in method, under the button: its line about the emailed link, its other ways in. */
  below?: ReactNode;
  /** The team lead's face, from the site's pictures. */
  picture?: ReactNode;
  /** True while the site is creating the account: the button waits. */
  busy?: boolean;
  /** The person already has an account, or an organization: the card asks them to carry the project in, with no boxes (A 7.15). */
  account?: { kind: "has account" } | { kind: "in organization"; organization: string };
  /** The site carries the project in. Needed with `account`. */
  onCarry?: () => void;
}

const ink = token("ink", LOOK.colours.ink);
const quiet = token("quiet", LOOK.colours.quiet);
const line = token("line", LOOK.colours.line);
const blue = token("blue", LOOK.colours.blue);

export function SignUpCard({ projectName, onCreate, below, picture, busy = false, account, onCarry }: SignUpCardProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (busy) return;
    if (account !== undefined) onCarry?.();
    else if (name.trim() !== "" && email.trim() !== "") onCreate({ name: name.trim(), email: email.trim() });
  };
  const words =
    account === undefined
      ? { open: SIGN_UP_WORDS.open(projectName), button: SIGN_UP_WORDS.create }
      : account.kind === "has account"
        ? { open: SIGN_UP_WORDS.haveAccount.open(projectName), button: SIGN_UP_WORDS.haveAccount.button }
        : { open: SIGN_UP_WORDS.inOrganization.open(projectName, account.organization), button: SIGN_UP_WORDS.inOrganization.button };
  const field = { boxSizing: "border-box" as const, width: "100%", minHeight: TAP_MIN, padding: "8px 12px", font: "inherit", fontSize: 15, color: ink, border: `1px solid ${line}`, borderRadius: 8 };
  const label = { display: "block", margin: "16px 0 6px", fontSize: 14, color: ink };
  return (
    <div data-sign-up-page="" style={{ display: "flex", justifyContent: "center", padding: "110px 16px 48px", fontFamily: LOOK.fonts.sans }}>
      <form data-sign-up-card={account?.kind ?? "new"} onSubmit={submit} style={{ boxSizing: "border-box", width: 440, maxWidth: "100%", padding: "36px 36px 28px", background: LOOK.colours.white, border: `1px solid ${line}`, borderRadius: LOOK.cardRadius, boxShadow: LOOK.shadow, textAlign: "center" }}>
        <div style={{ display: "flex", justifyContent: "center" }}>
          <AgentTile colour={agentColour("wellington")?.hex ?? LOOK.colours.blue} picture={picture} size={44} />
        </div>
        <h1 style={{ margin: "16px 0 6px", fontSize: 22, fontWeight: 600, color: ink }}>{SIGN_UP_WORDS.saved}</h1>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.45, color: quiet }}>{words.open}</p>
        {account !== undefined ? null : <div style={{ textAlign: "left" }}>
          <label htmlFor="wb-sign-up-name" style={label}>{SIGN_UP_WORDS.name}</label>
          <input id="wb-sign-up-name" autoComplete="name" placeholder={SIGN_UP_WORDS.namePlaceholder} value={name} onChange={(e) => setName(e.currentTarget.value)} style={field} />
          <label htmlFor="wb-sign-up-email" style={label}>{SIGN_UP_WORDS.email}</label>
          <input id="wb-sign-up-email" type="email" autoComplete="email" placeholder={SIGN_UP_WORDS.emailPlaceholder} value={email} onChange={(e) => setEmail(e.currentTarget.value)} style={field} />
        </div>}
        <button type="submit" data-create-account="" disabled={busy} style={{ width: "100%", minHeight: TAP_MIN, marginTop: 22, font: "inherit", fontSize: 15, fontWeight: 500, color: LOOK.colours.white, background: blue, border: 0, borderRadius: 8, cursor: busy ? "default" : "pointer", opacity: busy ? 0.6 : 1 }}>
          {words.button}
        </button>
        {below === undefined ? null : <div data-sign-in-method="" style={{ marginTop: 14, fontSize: 14, color: quiet }}>{below}</div>}
      </form>
    </div>
  );
}
