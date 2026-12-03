
<template>
    <main class="container login-container">
        <header class="topo">
            <h1>🏓 Administração</h1>

            <RouterLink to="/tabela">
                Ver tabela pública
            </RouterLink>
        </header>

        <form class="card" @submit.prevent="entrar">
            <h2>Entrar no controle</h2>

            <p class="muted">
                Acesse com seu e-mail e senha de administrador.
            </p>

            <div v-if="mensagem" class="erro">
                {{ mensagem }}
            </div>

            <div class="campo">
                <label for="email">E-mail</label>

                <input
                    id="email"
                    v-model.trim="email"
                    type="email"
                    placeholder="seu@email.com"
                    autocomplete="username"
                    required
                />
            </div>

            <div class="campo">
                <label for="senha">Senha</label>

                <div class="campo-senha">
                    <input
                        id="senha"
                        v-model="senha"
                        :type="mostrarSenha ? 'text' : 'password'"
                        placeholder="Sua senha"
                        autocomplete="current-password"
                        required
                    />

                    <button
                        type="button"
                        class="botao-olho"
                        @click="mostrarSenha = !mostrarSenha"
                        :aria-label="mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'"
                    >
                        <Icon
                            :icon="mostrarSenha ? 'mdi:eye-off' : 'mdi:eye'"
                        />
                    </button>
                </div>
            </div>

            <button
                type="submit"
                class="primario"
                style="width: 100%"
                :disabled="carregando"
            >
                {{ carregando ? 'Entrando...' : 'Entrar' }}
            </button>
        </form>
    </main>
</template>

<script setup>
import { ref } from 'vue'

import { Icon } from '@iconify/vue'

import { RouterLink, useRoute, useRouter } from 'vue-router'

import {
    signInWithEmailAndPassword,
    signOut
} from 'firebase/auth'

import {
    auth,
    adminUid,
    firebaseConfigurado
} from '../services/firebase'

const router = useRouter()
const route = useRoute()

const email = ref('')
const senha = ref('')

const mostrarSenha = ref(false)

const carregando = ref(false)
const mensagem = ref('')

async function entrar() {
    mensagem.value = ''

    if (!firebaseConfigurado || !auth) {
        mensagem.value = 'Firebase não configurado. Confira o arquivo .env.'
        return
    }

    if (!adminUid) {
        mensagem.value = 'UID do administrador não configurado.'
        return
    }

    carregando.value = true

    try {
        const credencial = await signInWithEmailAndPassword(
            auth,
            email.value,
            senha.value
        )

        if (credencial.user.uid !== adminUid) {
            await signOut(auth)

            mensagem.value =
                'Esta conta não possui permissão de administrador.'

            return
        }

        const destino =
            typeof route.query.redirect === 'string' &&
            route.query.redirect.startsWith('/')
                ? route.query.redirect
                : '/controle'

        await router.push(destino)

    } catch (erro) {
        if (
            erro.code === 'auth/invalid-credential' ||
            erro.code === 'auth/user-not-found' ||
            erro.code === 'auth/wrong-password'
        ) {
            mensagem.value = 'E-mail ou senha incorretos.'
        } else {
            mensagem.value = 'Não foi possível realizar o login.'
        }

        console.error(erro)

    } finally {
        carregando.value = false
    }
}
</script>

<style scoped>
.login-container {
    max-width: 460px;
}

.campo {
    margin-bottom: 14px;
}

.campo-senha {
    position: relative;
}

.campo-senha input {
    width: 100%;
    padding-right: 45px;
}

.botao-olho {
    position: absolute;
    top: 50%;
    right: 12px;
    transform: translateY(-50%);

    display: flex;
    align-items: center;
    justify-content: center;

    padding: 4px;
    border: none;
    background: transparent;
    color: var(--mu);

    cursor: pointer;
    font-size: 20px;
}

.botao-olho:hover {
    color: var(--tx);
}
 
.erro {
    color: var(--danger);
    font-size: .9rem;
    margin-bottom: 12px;
}
</style>
