import type { ParentConsent, Settings } from "./types";

export function aiTutorBlocked(settings: Settings, consent: ParentConsent): string | null {
  if (settings.testMode) return "Test mode is on. AI features are disabled during exams.";
  if (!settings.aiEnabled) return "Your teacher has turned off AI features for the class.";
  if (!consent.aiAllowed) return "Your parent has not allowed AI features yet.";
  return null;
}

export function whiteboardBlocked(settings: Settings, consent: ParentConsent): string | null {
  if (settings.whiteboardEnabled === false) return "Your teacher has disabled the AI Whiteboard.";
  return aiTutorBlocked(settings, consent);
}