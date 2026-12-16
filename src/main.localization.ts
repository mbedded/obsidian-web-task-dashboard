/**
 * Localization has been outsourced to this file to keep the code and implementation together.
 * Especially the header and method may become long when more languages are added.
 * "localizer" provides a singleton, so it's safe to configure it here.
 */
import { LocalizerParser } from "./localizer/LocalizerParser";
import localizer from "./localizer/Localizer";

const FALLBACK_LANGUAGE: string = "en"

/**
 * Loads the available translations and sets the active language.
 * Falls back to English when the requested language is empty or unavailable.
 *
 * @param language The language to activate.
 */
export function initializeLocalization(language: string) {
  // Setup languages
  const parsedTexts = new LocalizerParser().getParsedFiles();
  localizer.initialize(parsedTexts);

  // Use app language or do fallback
  if (!language || !localizer.isLocale(language)) {
    language = FALLBACK_LANGUAGE;
  }

  localizer.setLocale(language);
}
