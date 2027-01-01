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
  const picker = byId("workspace-picker");
  const signout = byId("signout");
  const accountTools = signout.parentElement!;
  terrain(byId<HTMLCanvasElement>("studio-landscape"));

  function render(register = false) {
    const isStudio = studio.checked;
    const destination = isStudio ? "AI Studio" : "Property Search";
    byId("password-help").hidden = !register;
    password.placeholder = register
      ? "At least 12 characters"
      : "Enter your password";
    byId("auth-destination").textContent = destination;
    byId("auth-tabs").hidden = isStudio;
    const terms = byId("property-terms");
    terms.hidden = isStudio;
    if (register) byId("auth-form").before(terms);
    else byId("auth-view").append(terms);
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
    get choosing() {
      return !picker.hidden;
    },
    // Only a returning owner without a direct destination needs a choice.
    // A fresh sign-in already selected a destination on the form.
    get shouldChoose() {
      const target = params.get("open");
      const billing = params.get("billing");
      return (
        target !== "property" &&
        target !== "studio" &&
        target !== "crm" &&
        billing !== "return" &&
        billing !== "cancelled"
      );
    },
    showPicker(email: string) {
      choices.hidden = true;
      byId("sign-in-panel").hidden = true;
      byId("property-terms").hidden = true;
      byId("picker-email").textContent = email;
      byId("picker-account").append(signout);
      signout.hidden = false;
      picker.hidden = false;
    },
    showProperty(owner: boolean) {
      byId("switch-workspace").hidden = !owner;
      if (!owner) return;
      // Reloading an open workspace should stay there. A new visit to / is neutral.
      const url = new URL(window.location.href);
      if (url.searchParams.get("open") !== "crm") {
        url.searchParams.set("open", "property");
        window.history.replaceState(null, "", url);
      }
    },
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
      byId("signout").hidden = false;
      denied.querySelector("a")?.focus();
    },
    reset() {
      picker.hidden = true;
      byId("picker-email").textContent = "";
      if (signout.parentElement !== accountTools) accountTools.append(signout);
      byId("switch-workspace").hidden = true;
      byId("sign-in-panel").hidden = false;
      choices.hidden = false;
      denied.hidden = true;
      byId("auth-controls").hidden = false;
      choices.disabled = false;
      property.checked = true;
      updateUrl();
      render();
    },
  };
}
