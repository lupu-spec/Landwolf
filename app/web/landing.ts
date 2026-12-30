import { byId } from "./dom";
import { terrain } from "./studio-terrain";

/** This choice only selects a destination. The server authorizes /studio. */
export function setupLanding(facebookTrial: boolean) {
  const choices = byId<HTMLFieldSetElement>("workspace-options");
  const property = byId<HTMLInputElement>("property-option");
  const studio = byId<HTMLInputElement>("studio-option");
  const login = byId<HTMLButtonElement>("login-tab");
  const signup = byId<HTMLButtonElement>("register-tab");
  const profile = byId<HTMLFieldSetElement>("registration-profile");
  const password = byId<HTMLInputElement>("password");
  const submit = byId<HTMLButtonElement>("auth-submit");
  const denied = byId("studio-denied");
  terrain(byId<HTMLCanvasElement>("studio-landscape"));

  function render(register = false) {
    const isStudio = studio.checked;
    const destination = isStudio ? "AI Studio" : "Property Search";
    byId("auth-action").textContent = register
      ? "CREATE AN ACCOUNT FOR"
      : "SIGN IN TO";
    byId("auth-destination").textContent = destination;
    byId("auth-tabs").hidden = isStudio;
    const terms = byId("property-terms");
    terms.hidden = isStudio;
    if (register) byId("auth-form").before(terms);
    else byId("auth-controls").append(terms);
    byId("studio-access").hidden = !isStudio;
    byId("facebook-trial-offer").hidden = !facebookTrial;
    profile.hidden = !register;
    profile.disabled = !register;
    login.setAttribute("aria-pressed", String(!register));
    signup.setAttribute("aria-pressed", String(register));
    byId("auth-submit-label").textContent = register
      ? "Create your account"
      : "Sign in to " + destination;
    password.autocomplete = register ? "new-password" : "current-password";
    byId("auth-message").textContent = "";
  }

  function updateUrl() {
    const url = new URL(window.location.href);
    if (studio.checked) url.searchParams.set("open", "studio");
    else url.searchParams.delete("open");
    window.history.replaceState(null, "", url);
  }

  choices.addEventListener("change", () => {
    if (!profile.disabled) password.value = "";
    updateUrl();
    render();
  });
  login.addEventListener("click", () => render());
  signup.addEventListener("click", () => render(true));
  const params = new URLSearchParams(window.location.search);
  if (params.get("open") === "studio") studio.checked = true;
  else property.checked = true;
  render(facebookTrial && !studio.checked);

  return {
    get registering() {
      return !profile.disabled;
    },
    get studioSelected() {
      return studio.checked;
    },
    setBusy(busy: boolean) {
      choices.disabled = busy || !denied.hidden;
      submit.disabled = login.disabled = signup.disabled = busy;
    },
    denyStudio() {
      choices.disabled = true;
      byId("auth-controls").hidden = true;
      denied.hidden = false;
      byId("auth-action").textContent = "ACCESS RESTRICTED";
      byId("signout").hidden = false;
      denied.querySelector("a")?.focus();
    },
    reset() {
      denied.hidden = true;
      byId("auth-controls").hidden = false;
      choices.disabled = false;
      if (studio.checked) {
        property.checked = true;
        updateUrl();
      }
      render();
    },
  };
}
