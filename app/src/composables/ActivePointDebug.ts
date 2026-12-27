import { ref } from "vue";

const isEnabledByUrl = window.location.href.includes("debug=true");

/** Shows all active points, including those without a text. */
const showAllActivePoints = ref(isEnabledByUrl);

export function useActivePointDebug() {
    function resetActivePointDebug() {
        showAllActivePoints.value = isEnabledByUrl;
    }

    return { showAllActivePoints, resetActivePointDebug };
}
