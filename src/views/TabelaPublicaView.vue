
<template>
    <main class="container">
        <header class="topo">
            <h1>🏓 Tabela do Campeonato</h1>
        </header>

        <div v-if="carregando" class="card vazio">
            Carregando campeonato...
        </div>

        <div v-else-if="erro" class="card vazio">
            {{ erro }}
        </div>

        <template v-else>
            <!-- Seleção de categoria -->
            <section v-if="!categoriaSelecionada" class="card">
                <h2>Escolha a categoria</h2>

                <div class="grade-botoes">
                    <button
                        v-for="nome in CATEGORIAS"
                        :key="nome"
                        @click="selecionarCategoria(nome)"
                    >
                        {{ nome }}
                    </button>
                </div>

                <p v-if="!temDados" class="muted">
                    Os grupos ainda não foram cadastrados.
                </p>
            </section>

            <!-- Conteúdo da categoria -->
            <template v-else>
                <div class="linha categoria-topo">
                    <strong class="crescer">
                        {{ categoriaSelecionada }}
                    </strong>

                    <button @click="voltarCategorias">
                        ← Trocar categoria
                    </button>
                </div>

                <!-- Abas -->
                <div class="abas">
                    <button
                        :class="{ ativo: aba === 'grupos' }"
                        @click="aba = 'grupos'"
                    >
                        Grupos
                    </button>

                    <button
                        :class="{ ativo: aba === 'jogos' }"
                        @click="aba = 'jogos'"
                    >
                        Jogos
                    </button>
                </div>

                <!-- Classificação -->
                <template v-if="aba === 'grupos'">
                    <div
                        v-if="!categoria.groups.length"
                        class="card vazio"
                    >
                        Os grupos ainda não foram criados.
                    </div>

                    <TabelaGrupo
                        v-for="grupo in categoria.groups"
                        :key="grupo.id"
                        :grupo="grupo"
                        :linhas="calcularClassificacao(categoria, grupo)"
                    />
                </template>

                <!-- Jogos -->
                <template v-else>
                    <div
                        v-if="!categoria.games.length"
                        class="card vazio"
                    >
                        Nenhum jogo cadastrado.
                    </div>

                    <template v-else>
                        <!-- Fase de grupos -->
                        <template v-if="jogosGrupo.length">
                            <h3>Fase de grupos</h3>

                            <section
                                v-for="grupo in categoria.groups"
                                :key="grupo.id"
                                v-show="jogosPorGrupo(grupo.id).length"
                                class="card"
                            >
                                <h2>{{ grupo.name }}</h2>

                                <ListaJogos
                                    v-for="jogo in jogosPorGrupo(grupo.id)"
                                    :key="jogo.id"
                                    :jogo="jogo"
                                />
                            </section>
                        </template>

                        <!-- Mata-mata -->
                        <template
                            v-for="fase in ORDEM_MATA_MATA"
                            :key="fase"
                        >
                            <template v-if="jogosDaFase(fase).length">
                                <h3>{{ FASES[fase] }}</h3>

                                <Chaveamento
                                    :titulo="FASES[fase]"
                                    :jogos="jogosDaFase(fase)"
                                    :todos-jogos="categoria.games"
                                />
                            </template>
                        </template>

                        <!-- Pódio -->
                        <section v-if="podio" class="card podio">
                            <h2>🏆 Pódio do Campeonato</h2>

                            <div class="podio-lista">
                                <div class="podio-item campeao">
                                    <span class="medalha">🥇</span>

                                    <div>
                                        <strong>{{ podio.campeao }}</strong>
                                        <span>Campeão</span>
                                    </div>
                                </div>

                                <div class="podio-item vice">
                                    <span class="medalha">🥈</span>

                                    <div>
                                        <strong>{{ podio.vice }}</strong>
                                        <span>Vice-campeão</span>
                                    </div>
                                </div>

                                <div
                                    v-for="(nome, indice) in podio.terceiros"
                                    :key="indice"
                                    class="podio-item terceiro"
                                >
                                    <span class="medalha">🥉</span>

                                    <div>
                                        <strong>{{ nome }}</strong>
                                        <span>3º lugar</span>
                                    </div>
                                </div>
                            </div>
                        </section>
                    </template>
                </template>
            </template>
        </template>
    </main>
</template>

<script setup>
import {
    computed,
    onMounted,
    onUnmounted,
    ref,
    watch
} from 'vue'

import {
    CATEGORIAS,
    FASES,
    ORDEM_MATA_MATA,
    useCampeonato
} from '../composables/useCampeonato'

import TabelaGrupo from '../components/campeonato/TabelaGrupo.vue'
import ListaJogos from '../components/campeonato/ListaJogos.vue'
import Chaveamento from '../components/campeonato/Chaveamento.vue'

const {
    estado,
    carregando,
    erro,
    iniciarCampeonato,
    pararCampeonato,
    calcularClassificacao,
    resolverJogos
} = useCampeonato()

const categoriaSelecionada = ref('')
const aba = ref('grupos')

const categoria = computed(() => {
    return estado.cats[categoriaSelecionada.value] || {
        groups: [],
        games: [],
        byes: []
    }
})

const temDados = computed(() =>
    CATEGORIAS.some(nome =>
        estado.cats[nome]?.groups?.length
    )
)

const jogosGrupo = computed(() =>
    categoria.value.games.filter(jogo =>
        jogo.stage === 'grupo'
    )
)

function selecionarCategoria(nome) {
    categoriaSelecionada.value = nome
    aba.value = 'grupos'
}

function voltarCategorias() {
    categoriaSelecionada.value = ''
    aba.value = 'grupos'
}

function jogosPorGrupo(id) {
    return categoria.value.games.filter(jogo =>
        jogo.stage === 'grupo' &&
        jogo.group === id
    )
}

function jogosDaFase(fase) {
    return categoria.value.games.filter(jogo =>
        jogo.stage === fase
    )
}

// Calcular o pódio da categoria
const podio = computed(() => {
    const final = jogosDaFase('final')[0]
    const semifinais = jogosDaFase('semi')

    // Verificar se todas as partidas terminaram
    if (
        !final ||
        final.sa == null ||
        final.sb == null ||
        semifinais.length !== 2 ||
        semifinais.some(jogo => jogo.sa == null || jogo.sb == null)
    ) {
        return null
    }

    // Campeão e vice-campeão
    const campeao = final.sa > final.sb ? final._a : final._b
    const vice = final.sa > final.sb ? final._b : final._a

    // Perdedores das semifinais
    const terceiros = semifinais.map(jogo =>
        jogo.sa > jogo.sb ? jogo._b : jogo._a
    )

    if (!campeao || !vice || terceiros.some(nome => !nome)) {
        return null
    }

    return {
        campeao,
        vice,
        terceiros
    }
})

// Resolver confrontos que dependem de jogos anteriores.
// Não observamos os campos auxiliares _a e _b para evitar ciclos.
const assinaturaJogos = computed(() =>
    JSON.stringify(
        categoria.value.games.map(jogo => [
            jogo.id,
            jogo.a,
            jogo.b,
            jogo.sa,
            jogo.sb,
            jogo.srcA,
            jogo.srcB,
            jogo.bye
        ])
    )
)

watch(
    assinaturaJogos,
    () => resolverJogos(categoria.value),
    { immediate: true }
)

onMounted(iniciarCampeonato)
onUnmounted(pararCampeonato)
</script>

<style scoped>
.grade-botoes {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
}

.grade-botoes button {
    padding: 28px 10px;
    font-size: 1.1rem;
    font-weight: 600;
}

.categoria-topo {
    margin-bottom: 14px;
}

/* Pódio */
.podio {
    margin-top: 24px;
}

.podio h2 {
    margin-bottom: 20px;
}

.podio-lista {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
}

.podio-item {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 16px;
    border: 1px solid var(--bd);
    border-radius: 12px;
}

.podio-item .medalha {
    font-size: 2rem;
}

.podio-item div {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
}

.podio-item strong {
    overflow-wrap: anywhere;
}

.podio-item span:not(.medalha) {
    color: var(--mu);
    font-size: .85rem;
}

@media (max-width: 550px) {
    .podio-lista {
        grid-template-columns: 1fr;
    }
}

@media (max-width: 450px) {
    .grade-botoes {
        grid-template-columns: 1fr;
    }
}
</style>
