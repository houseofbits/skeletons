import { reactive, ref } from "vue";
import TranslationsService, { Language } from "@src/services/TranslationsService";

const selectedLanguage = ref<Language>(Language.LV);
// Reactive, so texts update when the translation files arrive.
const translationService = reactive(new TranslationsService([
    Language.EN,
    Language.LV,
], Language.LV));

export function useLanguage() {
    function selectLanguage(language: Language) {
        selectedLanguage.value = language;
    }

    async function loadTranslations(files: string[]) {
        return await translationService.loadTranslations(files);
    }

    function translate(key: string) {
        return translationService.translate(key, selectedLanguage.value);
    }

    function hasTranslation(key: string) {
        return translationService.hasTranslation(key, selectedLanguage.value);
    }

    function reloadTranslations() {
        return translationService.reloadTranslations();
    }

    function isRetryingTranslations() {
        return translationService.isRetrying;
    }

    return {
        selectedLanguage,
        selectLanguage,
        loadTranslations,
        reloadTranslations,
        isRetryingTranslations,
        translate,
        hasTranslation
    }
}

export function translate(key: string) {
    return translationService.translate(key, selectedLanguage.value);
}