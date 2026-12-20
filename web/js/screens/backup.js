// Backup screen (spec 003: FR-30, FR-33): sign in to the shared logbook once
// per phone, see whether trips are saved online, sign out. Signing in is optional (Q6): every other
// screen works the same without it.

import { h } from "../dom.js";
import { navigate } from "../router.js";
import { signInProblem } from "../cloud/auth.js";
import { field, screenHeader, twoTapConfirm } from "../ui.js";
import { formatSavedAt } from "../trips.js";

const TITLE = "Back up trips";

/** A restore can take a while on weak signal: go Home after this, and let it finish there. */
const SIGN_IN_WAIT_MS = 15_000;

const SIGN_IN_MESSAGES = {
  wrongDetails: "That password didn't work. Please check it and try again.",
  noSignal: "There's no signal right now. Please try again when you have signal.",
  tooManyTries: "Too many tries. Please wait a few minutes, then try again.",
  accountOff: "Signing in to the logbook has been turned off.",
  other: "Couldn't sign in. Please try again later.",
};

/** For the owner while setting up: the account works but isn't in firebase/firestore.rules yet. */
const NOT_ALLOWED =
  "The logbook account isn't allowed to save trips yet. Add its User UID to the database rules (DEV_SETUP §5.1).";

export async function renderBackup(root, { backup }) {
  const status = await backup.status();
  if (!status.configured) {
    root.replaceChildren(
      h("main", { class: "screen backup" }, screenHeader(TITLE, { backTo: "/" }), h("p", {}, "Backup isn't set up yet.")),
    );
    return undefined;
  }
  if (!status.signedIn || status.problem === "signInAgain") return renderSignIn(root, backup, status);
  return renderSignedIn(root, backup, status);
}

function renderSignIn(root, backup, status) {
  // Hidden, so iCloud Keychain has a name to save the password under.
  const username = h("input", { type: "text", autocomplete: "username", value: "Whale Watch Log", hidden: true });
  const password = h("input", { id: "backup-password", type: "password", autocomplete: "current-password" });
  const error = h("p", { class: "error", role: "alert", hidden: true });
  const submit = h("button", { type: "submit", class: "btn btn--primary" }, "Sign in");

  async function onSubmit(e) {
    e.preventDefault();
    error.hidden = true;
    if (!password.value) {
      showError("Please type the password.");
      return;
    }
    submit.disabled = true;
    submit.textContent = "Signing in…";
    let result;
    try {
      result = await Promise.race([
        backup.signIn(password.value),
        new Promise((resolve) => setTimeout(() => resolve("stillSaving"), SIGN_IN_WAIT_MS)),
      ]);
    } catch (err) {
      submit.disabled = false;
      submit.textContent = "Sign in";
      showError(SIGN_IN_MESSAGES[signInProblem(err)]);
      return;
    }
    // Signed in. Home's line shows how saving goes; only a setup problem keeps us here.
    navigate(result === "notAllowed" ? "/backup" : "/", { replace: result === "notAllowed" });
  }

  function showError(message) {
    error.textContent = message;
    error.hidden = false;
  }

  root.replaceChildren(
    h(
      "main",
      { class: "screen backup" },
      screenHeader(TITLE, { backTo: "/" }),
      h(
        "p",
        {},
        "Save your trips online, so they're safe if this phone is lost or reset. " +
          "Everyone who signs in shares the same trips. Sighting locations are saved too.",
      ),
      status.problem === "signInAgain"
        ? h("p", { class: "backup__problem" }, "Please sign in again to keep saving trips online.")
        : null,
      h(
        "form",
        { class: "backup__form", novalidate: true, onsubmit: onSubmit },
        username,
        field("Password", password),
        error,
        submit,
      ),
    ),
  );
  return undefined;
}

function statusText(status) {
  if (status.problem === "notAllowed") return NOT_ALLOWED;
  if (status.pending > 0) return `${changes(status.pending)} waiting for signal`;
  if (status.problem) return "Waiting for signal";
  const last = status.lastSavedAt ? ` · last saved ${formatSavedAt(status.lastSavedAt)}` : "";
  return `✓ All trips saved online${last}`;
}

const changes = (n) => `${n} ${n === 1 ? "change" : "changes"}`;

function renderSignedIn(root, backup, status) {
  const line = h("p", { class: "backup__status", role: "status" }, statusText(status));
  const signOut = h("button", { type: "button", class: "btn btn--danger" }, "Sign out");
  const waiting = status.pending > 0 ? `${changes(status.pending)} ${status.pending === 1 ? "isn't" : "aren't"} online yet. ` : "";
  const disarm = twoTapConfirm(signOut, {
    armedLabel: `${waiting}Tap again to sign out`,
    ms: 5000,
    onConfirm: async () => {
      await backup.signOut();
      navigate("/");
    },
  });
  const unsubscribe = backup.subscribe((current) => {
    line.textContent = statusText(current);
  });

  root.replaceChildren(
    h(
      "main",
      { class: "screen backup" },
      screenHeader(TITLE, { backTo: "/" }),
      h("p", {}, "This phone is saving to the shared logbook."),
      line,
      h("div", { class: "backup__actions" }, signOut),
    ),
  );
  return () => {
    unsubscribe();
    disarm();
  };
}
