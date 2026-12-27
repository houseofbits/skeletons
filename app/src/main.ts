import { createApp } from 'vue'
import "@styles/font.css";
import '@styles/main.scss'
import App from './App.vue'
import PerfMonitor from '@src/services/PerfMonitor'
import AppLog from '@src/services/AppLog'
import pkg from '../../package.json' assert { type: 'json' }

// First, so that everything during startup is logged too.
AppLog.start()

const app = createApp(App)

app.mount('#app')
PerfMonitor.start()

console.log(pkg.name, pkg.version);

window.addEventListener("contextmenu", e => e.preventDefault());


