import HttpService from '@src/services/HttpService';
import { retry, wait } from '@src/utils/retry';

/** After this many tries the exhibit opens without the file. */
const STARTUP_ATTEMPTS = 5;
const MISSING_RETRY_MS = 30000;

const Language = {
    EN: 'en',
    DE: 'de',
    RU: 'ru',
    LV: 'lv',
} as const;

type Language = (typeof Language)[keyof typeof Language];

export { Language };

export type TranslationData = {
    [key: string]: Record<Language, string>;
}

export default class TranslationsService {
    defaultLanguage: Language = Language.LV;
    languages: Language[] = [];
    translations: TranslationData = {};
    translationFiles: string[] = [];
    /** A file failed to load and is being tried again. */
    isRetrying = false;
    private missingFiles = new Set<string>();

    constructor(languages: Language[], defaultLanguage: Language = Language.LV) {
        this.languages = languages;
        this.defaultLanguage = defaultLanguage;
    }

    async loadTranslations(files: string[]) {
        this.translationFiles = files;
        await this.reloadTranslations();
    }

    /** Finishes even if a file can't be loaded. Its texts are added once it can. */
    async reloadTranslations() {
        await Promise.all(this.translationFiles.map(async (file) => {
            if (!await this.loadFile(file, STARTUP_ATTEMPTS)) {
                this.loadMissingFile(file);
            }
        }));
    }

    private async loadMissingFile(file: string) {
        if (this.missingFiles.has(file)) {
            return;
        }

        this.missingFiles.add(file);
        do {
            await wait(MISSING_RETRY_MS);
        } while (!await this.loadFile(file, 1));
        this.missingFiles.delete(file);
    }

    /** Returns whether the file was loaded. */
    private async loadFile(file: string, attempts: number): Promise<boolean> {
        const httpService = new HttpService();
        try {
            await retry(async () => this.mergeTranslations(await httpService.get(file)), attempts, (e) => {
                console.error("Error loading translations from " + file, e);
                this.isRetrying = true;
            });

            return true;
        } catch {
            return false;
        }
    }

    translate(key: string, language: Language): string {
        if (this.translations[key] && this.translations[key][language] && this.translations[key][language].length > 0) {
            return this.translations[key][language];
        }

        if (this.translations[key] && this.translations[key][this.defaultLanguage] && this.translations[key][this.defaultLanguage].length > 0) {
            return this.translations[key][this.defaultLanguage];
        }

        return key;
    }

    hasTranslation(key: string, language: Language): boolean {
        if (this.translations[key] && this.translations[key][language] && this.translations[key][language].length > 0) {
            return true;
        }

        if (this.translations[key] && this.translations[key][this.defaultLanguage] && this.translations[key][this.defaultLanguage].length > 0) {
            return true;
        }

        return false;
    }

    private mergeTranslations(newData: unknown) {
        if (typeof newData !== 'object' || newData === null) {
            throw new Error("Invalid translation data format");
        }

        for (const [key, value] of Object.entries(newData)) {
            if (typeof value !== 'object' || value === null) {
                continue;
            }

            this.addTranslation(key, value as Record<Language, string>);
        }
    }

    private addTranslation(key: string, translations: Record<Language, string>) {
        if (!this.translations[key]) {
            this.translations[key] = {} as Record<Language, string>;
        }

        for (const lang of this.languages) {
            if (lang in translations) {
                this.translations[key][lang] = translations[lang];
            }
        }
    }
}