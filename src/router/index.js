
import { createRouter, createWebHistory } from 'vue-router'

import { onAuthStateChanged } from 'firebase/auth'

import { auth, adminUid, firebaseConfigurado } from '../services/firebase'

import LoginView from '../views/LoginView.vue'
import ControleView from '../views/ControleView.vue'
import TabelaPublicaView from '../views/TabelaPublicaView.vue'

const routes = [
    {
        path: '/',
        redirect: '/controle'
    },
    {
        path: '/tabela',
        component: TabelaPublicaView
    },
    {
        path: '/login',
        component: LoginView
    },
    {
        path: '/controle',
        component: ControleView,
        meta: {
            admin: true
        }
    }
]

const router = createRouter({
    history: createWebHistory(),
    routes
})

function aguardarAutenticacao() {
    return new Promise(resolve => {
        const cancelar = onAuthStateChanged(auth, usuario => {
            cancelar()
            resolve(usuario)
        })
    })
}

router.beforeEach(async (to) => {
    if (!to.meta.admin) return true

    if (!firebaseConfigurado || !auth) {
        return '/login'
    }

    const usuario = await aguardarAutenticacao()

    if (!usuario) {
        return {
            path: '/login',
            query: { redirect: to.fullPath }
        }
    }

    if (!adminUid || usuario.uid !== adminUid) {
        return '/tabela'
    }

    return true
})

export default router
