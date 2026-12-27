import { shallowRef, triggerRef } from "vue";

const LEVELS = ["log", "info", "warn", "error"] as const;
type LogLevel = (typeof LEVELS)[number];

export interface LogLine {
    id: number;
    level: LogLevel;
    message: string;
    /** How many times in a row it was logged. */
    count: number;
    /** When it was last logged, in ms since 1970. */
    time: number;
}

/** There has to be some limit, because the exhibit runs for months. */
const MAX_LINES = 5000;
const MAX_MESSAGE_LENGTH = 500;
const SAVE_DELAY_MS = 1000;

/**
 * Everything written to the browser console, plus uncaught errors, for reading without developer
 * tools. Stored in the browser, so the history is still there after a reload.
 * Must never throw or use the console itself.
 */
class AppLog {
    /** Oldest first. */
    readonly lines = shallowRef<LogLine[]>([]);

    /** Screens that share a browser keep separate logs. */
    private readonly storageKey = `log${window.location.search}`;
    private nextId = 0;
    private isStarted = false;
    private saveTimer: ReturnType<typeof setTimeout> | null = null;

    start() {
        if (this.isStarted) {
            return;
        }
        this.isStarted = true;
        this.load();

        for (const level of LEVELS) {
            const original = console[level];
            console[level] = (...args: unknown[]) => {
                original.apply(console, args);
                this.add(level, args.map(toText).join(" "));
            };
        }

        // Capture, because files that fail to load don't bubble.
        window.addEventListener("error", (event) => this.add("error", describeErrorEvent(event)), true);
        window.addEventListener("unhandledrejection", (event) => {
            this.add("error", `Unhandled rejection: ${toText(event.reason)}`);
        });
        window.addEventListener("pagehide", () => this.save());
    }

    private add(level: LogLevel, text: string) {
        const lines = this.lines.value;
        const message = text.slice(0, MAX_MESSAGE_LENGTH);
        const last = lines[lines.length - 1];

        // An error in every frame would otherwise push out the whole history within minutes.
        if (last && last.message === message && last.level === level) {
            last.count++;
            last.time = Date.now();
        } else {
            lines.push({ id: this.nextId++, level, message, count: 1, time: Date.now() });
            if (lines.length > MAX_LINES) {
                lines.shift();
            }
        }

        triggerRef(this.lines);
        this.saveTimer ??= setTimeout(() => this.save(), SAVE_DELAY_MS);
    }

    private load() {
        try {
            const saved: unknown = JSON.parse(localStorage.getItem(this.storageKey) ?? "[]");
            if (Array.isArray(saved)) {
                this.lines.value = saved.filter(isLine).slice(-MAX_LINES)
                    .map((line) => ({ ...line, id: this.nextId++ }));
            }
        } catch {
            // Storage is blocked or damaged. Start with an empty log.
        }
    }

    private save() {
        if (this.saveTimer !== null) {
            clearTimeout(this.saveTimer);
            this.saveTimer = null;
        }
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.lines.value));
        } catch {
            // Storage is full or blocked. The log still works until the page is closed.
        }
    }
}

function isLine(value: unknown): value is LogLine {
    const line = value as Partial<LogLine> | null;

    return typeof line?.message === "string"
        && typeof line.count === "number"
        && typeof line.time === "number"
        && LEVELS.some((level) => level === line.level);
}

function toText(value: unknown): string {
    try {
        return value instanceof Error ? value.message || value.name : String(value);
    } catch {
        return "(unreadable value)";
    }
}

function describeErrorEvent(event: Event): string {
    if (event instanceof ErrorEvent) {
        return `${event.message} (${event.filename}:${event.lineno})`;
    }

    const { target } = event;
    if (target instanceof HTMLImageElement || target instanceof HTMLScriptElement) {
        return `Failed to load ${target.src}`;
    }
    if (target instanceof HTMLLinkElement) {
        return `Failed to load ${target.href}`;
    }

    return "Unknown error";
}

export default new AppLog();
