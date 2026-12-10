<template>
    <section v-if="empates.length" class="card sorteios-desempate">
        <h2>Sorteio de desempate</h2>

        <p class="muted">
            Os critérios de classificação terminaram empatados. O resultado
            do sorteio será salvo e usado na classificação do grupo.
        </p>

        <article
            v-for="empate in empates"
            :key="empate.chave"
            class="empate-sorteio"
        >
            <h3>{{ empate.grupoNome }}</h3>

            <template v-if="empate.resolvido">
                <p class="muted">Resultado do sorteio:</p>

                <ol class="resultado-sorteio">
                    <li
                        v-for="(nome, indice) in empate.ordemSorteada"
                        :key="nome"
                        :class="{
                            classificado: empate.posicao + indice < 2
                        }"
                    >
                        <strong>{{ empate.posicao + indice + 1 }}º</strong>
                        {{ nome }}
                        <span
                            v-if="empate.posicao + indice < 2"
                            class="selo-classificado"
                        >
                            Classificado
                        </span>
                    </li>
                </ol>
            </template>

            <template v-else>
                <p class="muted">Atletas empatados:</p>

                <div
                    v-if="sorteioAtivo === empate.chave"
                    class="animacao-sorteio"
                    role="status"
                    aria-live="polite"
                    aria-label="Sorteio em andamento"
                >
                    <span class="carregador-sorteio" aria-hidden="true"></span>
                    <span class="texto-sorteio">Sorteando...</span>
                    <strong :key="nomeEmAnimacao" class="nome-animado">
                        {{ nomeEmAnimacao }}
                    </strong>
                    <div class="trilho-progresso">
                        <span class="progresso-sorteio"></span>
                    </div>
                </div>

                <template v-else>
                    <ul class="atletas-empatados">
                        <li v-for="nome in empate.atletas" :key="nome">
                            {{ nome }}
                        </li>
                    </ul>

                    <button
                        type="button"
                        class="primario botao-sorteio"
                        :disabled="!!sorteioAtivo"
                        @click="iniciarSorteio(empate)"
                    >
                        Sortear ordem
                    </button>
                </template>
            </template>
        </article>
    </section>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue'

defineProps({
    empates: {
        type: Array,
        default: () => []
    }
})

const emit = defineEmits(['sortear'])

const sorteioAtivo = ref('')
const nomeEmAnimacao = ref('')

let intervaloSorteio = null
let temporizadorSorteio = null

function limparAnimacao() {
    if (intervaloSorteio) {
        clearInterval(intervaloSorteio)
        intervaloSorteio = null
    }

    if (temporizadorSorteio) {
        clearTimeout(temporizadorSorteio)
        temporizadorSorteio = null
    }
}

function iniciarSorteio(empate) {
    if (sorteioAtivo.value || !empate.atletas?.length) return

    sorteioAtivo.value = empate.chave

    let indice = 0
    nomeEmAnimacao.value = empate.atletas[indice]

    intervaloSorteio = setInterval(() => {
        indice = (indice + 1) % empate.atletas.length
        nomeEmAnimacao.value = empate.atletas[indice]
    }, 110)

    temporizadorSorteio = setTimeout(() => {
        limparAnimacao()
        sorteioAtivo.value = ''
        nomeEmAnimacao.value = ''

        // O resultado aleatório é definido e salvo depois da animação.
        emit('sortear', empate.chave)
    }, 5000)
}

onBeforeUnmount(limparAnimacao)
</script>

<style scoped>
.sorteios-desempate > p {
    margin: 0 0 16px;
}

.empate-sorteio {
    padding: 16px 0;
    border-top: 1px solid var(--bd);
}

.empate-sorteio h3 {
    margin: 0 0 8px;
}

.empate-sorteio p {
    margin: 0 0 8px;
}

.atletas-empatados,
.resultado-sorteio {
    margin: 8px 0 14px;
    padding-left: 24px;
}

.atletas-empatados li,
.resultado-sorteio li {
    padding: 6px 8px;
    border-radius: 6px;
}

.resultado-sorteio li.classificado {
    background: rgba(37, 99, 235, 0.09);
}

.selo-classificado {
    margin-left: 8px;
    color: var(--pr);
    font-size: .75rem;
    font-weight: 700;
}

.botao-sorteio {
    margin-top: 4px;
}

.animacao-sorteio {
    display: grid;
    justify-items: center;
    gap: 10px;
    max-width: 420px;
    margin: 12px 0;
    padding: 20px;
    border: 1px solid var(--bd);
    border-radius: 12px;
    background: var(--bg);
}

.carregador-sorteio {
    display: inline-block;
    width: 34px;
    height: 34px;
    border: 4px solid var(--bd);
    border-top-color: var(--pr);
    border-radius: 50%;
    animation: girar-carregador .8s linear infinite;
}

.texto-sorteio {
    color: var(--mu);
    font-size: .9rem;
}

.nome-animado {
    min-height: 1.5em;
    color: var(--pr);
    font-size: 1.15rem;
    animation: aparecer-nome .12s ease-out;
}

.trilho-progresso {
    width: 100%;
    height: 6px;
    overflow: hidden;
    border-radius: 999px;
    background: var(--bd);
}

.progresso-sorteio {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: inherit;
    background: var(--pr);
    transform: scaleX(0);
    transform-origin: left;
    animation: preencher-progresso 5s linear forwards;
}

.botao-sorteio:disabled {
    cursor: wait;
    opacity: .65;
}

@keyframes girar-carregador {
    to { transform: rotate(360deg); }
}

@keyframes aparecer-nome {
    from { opacity: .35; transform: translateY(3px); }
    to { opacity: 1; transform: translateY(0); }
}

@keyframes preencher-progresso {
    to { transform: scaleX(1); }
}
</style>
