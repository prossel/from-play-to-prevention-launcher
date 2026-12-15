export function createInstallController(onAvailabilityChange) {
  const { userAgent, maxTouchPoints } = navigator;
  const isIOS = /iPhone|iPad|iPod/i.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  const isAndroid = /Android/i.test(userAgent);
  const standalone = matchMedia("(display-mode: standalone)");
  let installPrompt;
  let requesting = false;
  let installed = false;

  function available() {
    return !installed && !standalone.matches && !navigator.standalone &&
      Boolean(installPrompt || isIOS || isAndroid);
  }

  function updateAvailability() {
    onAvailabilityChange(available());
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event;
    updateAvailability();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    installPrompt = null;
    updateAvailability();
  });
  standalone.addEventListener("change", updateAvailability);

  const instructions = isIOS
    ? "Dans le menu Partager, choisissez « Sur l’écran d’accueil ». Activez « Ouvrir comme app web » si cette option apparaît, puis touchez « Ajouter ». Si l’option manque, ouvrez cette page dans Safari."
    : isAndroid
      ? "Ouvrez le menu ⋮ de votre navigateur. Choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil », puis confirmez."
      : "Ouvrez le menu de votre navigateur et choisissez l’option d’installation de cette application.";

  return {
    available,
    async request() {
      if (!available() || requesting) return null;
      if (!installPrompt) return instructions;

      const prompt = installPrompt;
      installPrompt = null;
      requesting = true;
      try {
        const { outcome } = await prompt.prompt();
        if (outcome === "accepted") installed = true;
        return null;
      } catch {
        return installed ? null : instructions;
      } finally {
        requesting = false;
        updateAvailability();
      }
    }
  };
}
