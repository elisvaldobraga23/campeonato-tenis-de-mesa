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

                    <button class="btn-voltar" @click="voltarCategorias">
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

                    <button
                        :class="{ ativo: aba === 'geral' }"
                        @click="aba = 'geral'"
                    >
                        Tabela Geral
                    </button>
                </div>


                <!-- Classificação por Grupo -->
                <template v-if="aba === 'grupos'">
                    <div
                        v-if="!categoria.groups.length"
                        class="card vazio"
                    >
                        Os grupos ainda não foram criados.
                    </div>

                    <section
                        v-if="empatesDesempatePendentes.length"
                        class="card aviso-sorteio-publico"
                    >
                        <h3>Desempate aguardando sorteio</h3>
                        <p class="muted">
                            A classificação desses grupos será definida após
                            o sorteio realizado pelo organizador.
                        </p>
                        <ul>
                            <li
                                v-for="empate in empatesDesempatePendentes"
                                :key="empate.chave"
                            >
                                {{ empate.grupoNome }}:
                                {{ empate.atletas.join(', ') }}
                            </li>
                        </ul>
                    </section>

                    <TabelaGrupo
                        v-for="grupo in categoria.groups"
                        :key="grupo.id"
                        :grupo="grupo"
                        :linhas="calcularClassificacao(categoria, grupo)"
                    />
                </template>

                <!-- Tabela Geral -->
                <template v-else-if="aba === 'geral'">
                    <div
                        v-if="!categoria.groups.length"
                        class="card vazio"
                    >
                        Nenhum atleta cadastrado.
                    </div>

                    <section v-else class="card">
                        <h2>Classificação Geral</h2>
                        
                        <p class="muted mb-3">
                            Classificação somando todos os grupos.
                        </p>

                        <div class="tabela-wrap">
                            <table>
                                <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>Atleta</th>
                                        <th>Grupo</th>
                                        <th>Pts</th>
                                        <th>J</th>
                                        <th>V</th>
                                        <th>D</th>
                                        <th>Sets</th>
                                        <th>Saldo</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    <tr
                                        v-for="(atleta, indice) in tabelaGeral"
                                        :key="atleta.nome"
                                    >
                                        <td>{{ indice + 1 }}</td>
                                        <td><strong>{{ atleta.nome }}</strong></td>
                                        <td class="muted">{{ atleta.grupoNome }}</td>
                                        <td><b>{{ atleta.pontos }}</b></td>
                                        <td>{{ atleta.jogos }}</td>
                                        <td>{{ atleta.vitorias }}</td>
                                        <td>{{ atleta.derrotas }}</td>
                                        <td>{{ atleta.setsPro }}-{{ atleta.setsContra }}</td>
                                        <td>
                                            {{ atleta.saldo > 0 ? '+' : '' }}{{ atleta.saldo }}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                    </section>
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
                            <h3 class="sub-titulo">Fase de grupos</h3>

                            <section
                                v-for="grupo in categoria.groups"
                                :key="grupo.id"
                                v-show="jogosPorGrupo(grupo.id).length"
                                class="card card-grupo-jogos"
                            >
                                <h2 
                                    class="titulo-toggle"
                                    @click="toggleGrupo(grupo.id)"
                                >
                                    <span class="chevron" :class="{ aberto: estaAberto(grupo.id) }">▶</span>
                                    <span class="crescer">{{ grupo.name }}</span>
                                    <span class="contador">{{ jogosPorGrupo(grupo.id).length }} jogos</span>
                                </h2>

                                <div v-show="estaAberto(grupo.id)">
                                    <ListaJogos
                                        v-for="jogo in jogosPorGrupo(grupo.id)"
                                        :key="jogo.id"
                                        :jogo="jogo"
                                    />
                                </div>
                            </section>
                        </template>

                        <!-- Mata-mata -->
                        <ChaveamentoMataMata
                            :categoria="categoria"
                            :fases-fechadas="fasesMataMataFechadas"
                            @alternar-fase="toggleFaseMataMata"
                        />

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
import ChaveamentoMataMata from '../components/campeonato/ChaveamentoMataMata.vue'

const {
    estado,
    carregando,
    erro,
    iniciarCampeonato,
    pararCampeonato,
    calcularClassificacao,
    obterEmpatesDesempate,
    resolverJogos
} = useCampeonato()

const categoriaSelecionada = ref('')
const aba = ref('grupos')
const fasesMataMataFechadas = ref({})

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

const empatesDesempatePendentes = computed(() =>
    obterEmpatesDesempate(categoria.value)
        .filter(empate => !empate.resolvido)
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

// ─────────────── Tabela Geral ───────────────
const tabelaGeral = computed(() => {
    if (!categoria.value.groups.length) return []

    let atletas = []

    categoria.value.groups.forEach(grupo => {
        const classificacao = calcularClassificacao(categoria.value, grupo)
        classificacao.forEach(atleta => {
            atletas.push({
                ...atleta,
                grupoNome: grupo.name
            })
        })
    })

    return atletas.sort((a, b) =>
        b.pontos - a.pontos ||
        b.saldo - a.saldo ||
        b.setsPro - a.setsPro ||
        a.nome.localeCompare(b.nome)
    )
})

// ─────────────── Colapso dos Grupos ───────────────
// Começa tudo aberto. Guardamos apenas os IDs que foram FECHADOS.
const gruposFechados = ref({})

function toggleGrupo(id) {
    gruposFechados.value[id] = !gruposFechados.value[id]
}

function estaAberto(id) {
    return !gruposFechados.value[id]
}

function toggleFaseMataMata(fase) {
    fasesMataMataFechadas.value[fase] = !fasesMataMataFechadas.value[fase]
}

// ─────────────── Pódio ───────────────
const podio = computed(() => {
    const final = jogosDaFase('final')[0]
    const semifinais = jogosDaFase('semi')

    if (
        !final ||
        final.sa == null ||
        final.sb == null ||
        semifinais.length !== 2 ||
        semifinais.some(jogo => jogo.sa == null || jogo.sb == null)
    ) {
        return null
    }

    const campeao = final.sa > final.sb ? final._a : final._b
    const vice = final.sa > final.sb ? final._b : final._a

    const terceiros = semifinais.map(jogo =>
        jogo.sa > jogo.sb ? jogo._b : jogo._a
    )

    if (!campeao || !vice || terceiros.some(nome => !nome)) {
        return null
    }

    return { campeao, vice, terceiros }
})

// Observar alterações para recalcular as árvores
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
/* ───────── Botões principais ───────── */
.grade-botoes {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
}

.grade-botoes button {
    padding: 28px 10px;
    font-size: 1.1rem;
    font-weight: 600;
    border-radius: 12px;
    border: 1px solid var(--bd);
    background: var(--bg);
    color: var(--tx);
    cursor: pointer;
    transition: all 0.2s;
}

.grade-botoes button:hover {
    border-color: var(--pr);
    color: var(--pr);
}

.categoria-topo {
    margin-bottom: 16px;
}

.btn-voltar {
    padding: 8px 16px;
    border-radius: 8px;
    border: 1px solid var(--bd);
    background: var(--card);
    color: var(--tx);
    font-weight: 600;
    cursor: pointer;
    font-size: 0.9rem;
}

/* ───────── Abas ───────── */
.abas {
    display: flex;
    gap: 8px;
    margin-bottom: 24px;
    overflow-x: auto;
    padding-bottom: 4px;
    /* Esconde a barra de rolagem no mobile */
    scrollbar-width: none;
}
.abas::-webkit-scrollbar {
    display: none;
}

.abas button {
    padding: 10px 20px;
    border: 1px solid var(--bd);
    background: var(--bg);
    color: var(--mu);
    border-radius: 999px;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
    transition: all 0.2s;
    font-size: 0.95rem;
}

.abas button.ativo {
    background: var(--pr);
    color: var(--prt);
    border-color: var(--pr);
}

/* ───────── Grupos Colapsáveis ───────── */
.sub-titulo {
    margin: 20px 0 12px;
    font-size: 1rem;
    color: var(--mu);
}

.card-grupo-jogos {
    padding: 0 16px; /* O padding lateral fica no card, o topo/baixo é controlado pelo título */
}

.titulo-toggle {
    display: flex;
    align-items: center;
    gap: 12px;
    cursor: pointer;
    user-select: none;
    padding: 16px 0; /* Aumenta a área de toque */
    margin: 0;
    transition: color .15s ease;
}

.titulo-toggle:hover {
    color: var(--pr);
}

.chevron {
    display: inline-block;
    font-size: .75rem;
    transition: transform .2s ease;
    color: var(--mu);
}

.chevron.aberto {
    transform: rotate(90deg);
}

.titulo-toggle .crescer {
    flex: 1;
    font-size: 1.1rem;
}

.contador {
    font-size: .75rem;
    font-weight: 600;
    color: var(--mu);
    padding: 4px 10px;
    border-radius: 999px;
    background: var(--bg);
    border: 1px solid var(--bd);
}

/* ───────── Tabelas ───────── */
.tabela-wrap {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    margin: 0 -4px; /* Compensa o padding para a tabela usar toda a largura */
    padding: 0 4px;
}

table {
    width: 100%;
    border-collapse: collapse;
    font-size: .9rem;
    min-width: 480px; /* Reduzido para caber melhor no mobile */
}

th, td {
    padding: 12px 8px;
    text-align: left;
    border-bottom: 1px solid var(--bd);
}

th {
    color: var(--mu);
    font-size: .75rem;
    text-transform: uppercase;
    letter-spacing: .04em;
    font-weight: 700;
}

td b {
    color: var(--pr);
}

tr:last-child td {
    border-bottom: 0;
}

.mb-3 { margin-bottom: 16px; }
.mt-3 { margin-top: 16px; }

/* ───────── Pódio ───────── */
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
    gap: 16px;
    padding: 20px;
    border: 1px solid var(--bd);
    border-radius: 12px;
    background: var(--bg);
}

.podio-item .medalha {
    font-size: 2.2rem;
    filter: drop-shadow(0 2px 4px rgba(0,0,0,0.1));
}

.podio-item div {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
}

.podio-item strong {
    font-size: 1.1rem;
    overflow-wrap: anywhere;
}

.podio-item span:not(.medalha) {
    color: var(--mu);
    font-size: .85rem;
}

/* ───────── Responsividade (Mobile) ───────── */
@media (max-width: 550px) {
    .podio-lista {
        grid-template-columns: 1fr;
    }

    .podio-item {
        padding: 16px;
        gap: 12px;
    }

    .podio-item .medalha {
        font-size: 1.8rem;
    }
}

@media (max-width: 500px) {
    .abas {
        gap: 6px;
        margin-bottom: 16px;
    }

    .abas button {
        padding: 8px 16px;
        font-size: 0.85rem;
    }

    table {
        min-width: 420px; /* Compacta mais a tabela */
    }

    th, td {
        padding: 10px 6px;
        font-size: 0.82rem;
    }

    th {
        font-size: 0.7rem;
    }

    .card-grupo-jogos {
        padding: 0 12px;
    }

    .titulo-toggle {
        padding: 14px 0;
    }
}

@media (max-width: 450px) {
    .grade-botoes {
        grid-template-columns: 1fr;
    }
}
</style>
