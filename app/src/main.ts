import { createApp } from 'vue'
import "@styles/font.css";
import '@styles/main.scss'
import App from './App.vue'
import PerfMonitor from '@src/services/PerfMonitor'
import pkg from '../../package.json' assert { type: 'json' }

const app = createApp(App)

app.mount('#app')
PerfMonitor.start()

console.log(pkg.name, pkg.version);

window.addEventListener("contextmenu", e => e.preventDefault());


