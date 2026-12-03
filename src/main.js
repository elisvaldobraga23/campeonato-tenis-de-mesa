
import { createApp } from 'vue'

import App from './App.vue'
import router from './router'

import './assets/css/Variaveis.css'
import './assets/css/Global.css'

createApp(App)
    .use(router)
    .mount('#app')
