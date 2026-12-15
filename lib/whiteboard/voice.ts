let currentUtterance: SpeechSynthesisUtterance | null = null;

export function speechAvailable() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function speak(text: string, lang: "en" | "hi", rate = 1) {
  if (!speechAvailable()) return Promise.resolve(false);
  cancelSpeech();
  return new Promise<boolean>((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "hi" ? "hi-IN" : "en-IN";
    u.rate = rate;
    u.onend = () => resolve(true);
    u.onerror = () => resolve(false);
    currentUtterance = u;
    window.speechSynthesis.speak(u);
  });
}

export function cancelSpeech() {
  if (!speechAvailable()) return;
  window.speechSynthesis.cancel();
  currentUtterance = null;
}

export function pauseSpeech() {
  if (!speechAvailable()) return;
  window.speechSynthesis.pause();
}

export function resumeSpeech() {
  if (!speechAvailable()) return;
  window.speechSynthesis.resume();
}