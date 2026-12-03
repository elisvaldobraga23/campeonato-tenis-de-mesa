
<template>
    <main class="container">

        <header class="topo">
            <h1>🏓 Controle do Campeonato</h1>

            <div class="linha">
                <RouterLink to="/tabela">
                    Ver tabela pública
                </RouterLink>

                <button @click="sair">
                    Sair
                </button>
            </div>
        </header>

        <!-- Link para compartilhar a tabela pública -->
        <section class="card link-publico">
            <div>
                <h2>Link público do campeonato</h2>

                <p class="muted">
                    Compartilhe este link para que todos acompanhem os jogos e resultados.
                </p>
            </div>

            <div class="campo-link">
                <input
                    type="text"
                    :value="linkPublico"
                    readonly
                />

                <button
                    class="primario"
                    @click="copiarLink"
                >
                    <span v-if="!linkCopiado">
                        Copiar link
                    </span>

                    <span v-else>
                        ✓ Copiado!
                    </span>
                </button>
            </div>
        </section>

        <div v-if="carregando" class="card vazio">
            Carregando campeonato...
        </div>

        <div v-else-if="erro" class="card">
            <p class="erro">{{ erro }}</p>
        </div>

        <template v-else>

            <!-- Seleção de categoria -->
            <SeletorCategoria
                v-model="categoriaAtiva"
                :categorias="CATEGORIAS"
            />

            <!-- Criar grupo -->
            <CriarGrupo @criar="criarGrupo" />

            <!-- Gerenciar grupos -->
            <GerenciarGrupos
                :grupos="categoria.groups"
                @editar="editarGrupo"
                @excluir="excluirGrupo"
            />

            <!-- Chaveamento -->
            <GerarChaveamento
                :classificados="classificados"
                :byes="categoria.byes || []"
                @gerar="gerar"
                @limpar="limparMataMata"
            />

            <!-- Adicionar jogo manualmente -->
            <section class="card">
                <h2>Adicionar jogo de mata-mata</h2>

                <p class="muted">
                    Escolha dois atletas classificados.
                </p>

                <div class="campos-manual">
                    <select v-model="faseManual">
                        <option
                            v-for="fase in ORDEM_MATA_MATA"
                            :key="fase"
                            :value="fase"
                        >
                            {{ FASES[fase] }}
                        </option>
                    </select>

                    <select v-model="atletaA">
                        <option value="">Atleta A</option>

                        <option
                            v-for="atleta in classificados"
                            :key="atleta.nome"
                            :value="atleta.nome"
                        >
                            {{ atleta.rotulo }}
                        </option>
                    </select>

                    <select v-model="atletaB">
                        <option value="">Atleta B</option>

                        <option
                            v-for="atleta in classificados"
                            :key="atleta.nome"
                            :value="atleta.nome"
                        >
                            {{ atleta.rotulo }}
                        </option>
                    </select>

                    <button
                        class="primario"
                        @click="adicionarJogo"
                    >
                        Adicionar
                    </button>
                </div>
            </section>

            <!-- Resultados -->
            <h2>Resultados dos jogos</h2>

            <!-- Jogos da fase de grupos -->
            <RegistrarResultado
                v-for="grupo in categoria.groups"
                :key="grupo.id"
                :titulo="grupo.name"
                :jogos="jogosDoGrupo(grupo.id)"
                :todos-jogos="categoria.games"
                @salvar="salvarResultado"
                @excluir="excluirJogo"
            />

            <!-- Jogos do mata-mata -->
            <template
                v-for="fase in ORDEM_MATA_MATA"
                :key="fase"
            >
                <RegistrarResultado
                    v-if="jogosDaFase(fase).length"
                    :titulo="FASES[fase]"
                    :jogos="jogosDaFase(fase)"
                    :todos-jogos="categoria.games"
                    @salvar="salvarResultado"
                    @excluir="excluirJogo"
                />
            </template>

            <div
                v-if="!categoria.games.length"
                class="card vazio"
            >
                Crie um grupo para começar.
            </div>

            <p v-if="salvando" class="muted">
                Salvando alterações...
            </p>

            <p v-if="mensagem" class="sucesso">
                {{ mensagem }}
            </p>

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

import { RouterLink, useRouter } from 'vue-router'

import { signOut } from 'firebase/auth'

import { auth } from '../services/firebase'

import {
    CATEGORIAS,
    FASES,
    ORDEM_MATA_MATA,
    useCampeonato
} from '../composables/useCampeonato'

import SeletorCategoria from '../components/campeonato/SeletorCategoria.vue'

import CriarGrupo from '../components/controle/CriarGrupo.vue'
import GerenciarGrupos from '../components/controle/GerenciarGrupos.vue'
import GerarChaveamento from '../components/controle/GerarChaveamento.vue'
import RegistrarResultado from '../components/controle/RegistrarResultado.vue'

const router = useRouter()

const {
    estado,
    carregando,
    salvando,
    erro,
    iniciarCampeonato,
    pararCampeonato,
    salvar,
    obterCategoria,
    obterClassificados,
    resolverJogos,
    gerarChaveamento,
    gruposFinalizados
} = useCampeonato()

// Categoria ativa
const categoriaAtiva = ref(CATEGORIAS[0])

const categoria = computed(() =>
    obterCategoria(categoriaAtiva.value)
)

const classificados = computed(() =>
    obterClassificados(categoria.value)
)

// Jogo manual
const faseManual = ref('oitavas')
const atletaA = ref('')
const atletaB = ref('')

// Mensagens
const mensagem = ref('')

// Link público
const linkPublico = computed(() =>
    `${window.location.origin}/tabela`
)

const linkCopiado = ref(false)

// Copiar link público
async function copiarLink() {
    try {
        await navigator.clipboard.writeText(linkPublico.value)

        linkCopiado.value = true

        setTimeout(() => {
            linkCopiado.value = false
        }, 2500)

    } catch (e) {
        alert('Não foi possível copiar o link.')
    }
}

// IDs
function gerarId() {
    return crypto.randomUUID
        ? crypto.randomUUID()
        : Math.random().toString(36).slice(2)
}

// Salvar dados
async function persistir(texto = 'Alterações salvas.') {
    try {
        await salvar()

        mensagem.value = texto

        setTimeout(() => {
            mensagem.value = ''
        }, 3000)

    } catch (e) {
        alert(`Erro ao salvar: ${e.message}`)
    }
}

// Criar grupo
async function criarGrupo({ nome, atletas }) {
    const grupo = {
        id: gerarId(),
        name: nome,
        players: atletas
    }

    categoria.value.groups.push(grupo)

    for (let i = 0; i < atletas.length; i++) {
        for (let j = i + 1; j < atletas.length; j++) {
            categoria.value.games.push({
                id: gerarId(),
                stage: 'grupo',
                group: grupo.id,
                a: atletas[i],
                b: atletas[j],
                sa: null,
                sb: null,
                sets: []
            })
        }
    }

    await persistir('Grupo criado com sucesso.')
}

// Editar grupo
async function editarGrupo({ id, nome, atletas }) {
    const c = categoria.value

    const grupo = c.groups.find(g => g.id === id)

    if (!grupo) return

    const antigos = [...grupo.players]

    const removidos = antigos.filter(
        nome => !atletas.includes(nome)
    )

    const adicionados = atletas.filter(
        nome => !antigos.includes(nome)
    )

    const houveAlteracaoAtletas =
        removidos.length > 0 ||
        adicionados.length > 0

    if (houveAlteracaoAtletas) {
        const temMataMata = c.games.some(
            jogo => jogo.stage !== 'grupo'
        )

        if (
            temMataMata &&
            !confirm(
                'A alteração dos atletas modificará os classificados. ' +
                'Deseja remover o mata-mata atual e continuar?'
            )
        ) {
            return
        }

        // Remover mata-mata antigo
        c.games = c.games.filter(
            jogo => jogo.stage === 'grupo'
        )

        c.byes = []
    }

    if (!houveAlteracaoAtletas) {
        // Corrigir nomes mantendo os resultados
        c.games.forEach(jogo => {
            const indiceA = antigos.indexOf(jogo.a)
            const indiceB = antigos.indexOf(jogo.b)

            if (indiceA !== -1) {
                jogo.a = atletas[indiceA]
            }

            if (indiceB !== -1) {
                jogo.b = atletas[indiceB]
            }
        })

    } else {
        // Remover jogos dos atletas excluídos
        c.games = c.games.filter(jogo =>
            jogo.stage !== 'grupo' ||
            (
                jogo.group !== id ||
                (
                    atletas.includes(jogo.a) &&
                    atletas.includes(jogo.b)
                )
            )
        )

        // Criar jogos dos novos atletas
        const mantidos = atletas.filter(
            nome => !adicionados.includes(nome)
        )

        adicionados.forEach((novo, indice) => {
            const anteriores = [
                ...mantidos,
                ...adicionados.slice(0, indice)
            ]

            anteriores.forEach(outro => {
                c.games.push({
                    id: gerarId(),
                    stage: 'grupo',
                    group: id,
                    a: outro,
                    b: novo,
                    sa: null,
                    sb: null,
                    sets: []
                })
            })
        })
    }

    grupo.name = nome
    grupo.players = atletas

    await persistir('Grupo atualizado.')
}

// Excluir grupo
async function excluirGrupo(id) {
    if (!confirm('Excluir o grupo e seus jogos?')) return

    const c = categoria.value

    const temMataMata = c.games.some(
        jogo => jogo.stage !== 'grupo'
    )

    if (
        temMataMata &&
        !confirm('O mata-mata atual também será removido. Continuar?')
    ) {
        return
    }

    c.groups = c.groups.filter(
        grupo => grupo.id !== id
    )

    c.games = c.games.filter(
        jogo => jogo.group !== id &&
        jogo.stage === 'grupo'
    )

    c.byes = []

    await persistir('Grupo excluído.')
}

// Gerar chaveamento
async function gerar(byes) {
    const c = categoria.value

    if (!gruposFinalizados(c)) {
        alert('Finalize todos os jogos da fase de grupos primeiro.')
        return
    }

    const temMataMata = c.games.some(
        jogo => jogo.stage !== 'grupo'
    )

    if (
        temMataMata &&
        !confirm('Os jogos atuais do mata-mata serão substituídos. Continuar?')
    ) {
        return
    }

    try {
        gerarChaveamento(c, byes)

        resolverJogos(c)

        await persistir('Chaveamento gerado com sucesso.')

    } catch (e) {
        alert(e.message)
    }
}

// Gerar BYEs automaticamente, seguindo a classificação
async function verificarChaveamentoAutomatico() {
    const c = categoria.value

    if (!gruposFinalizados(c)) return

    if (c.games.some(jogo => jogo.stage !== 'grupo')) return

    const q = obterClassificados(c)

    let tamanho = 1

    while (tamanho < q.length) {
        tamanho *= 2
    }

    if (q.length < 2 || tamanho > 16) return

    const quantidadeByes = tamanho - q.length

    const byes = [...q]
        .sort((a, b) =>
            a.pos - b.pos ||
            b.pontos - a.pontos ||
            b.saldo - a.saldo
        )
        .slice(0, quantidadeByes)
        .map(atleta => atleta.nome)

    try {
        gerarChaveamento(c, byes)

        resolverJogos(c)

        await persistir('Mata-mata gerado automaticamente.')

    } catch (e) {
        console.error(e)
    }
}

// Limpar mata-mata
async function limparMataMata() {
    if (!confirm('Apagar todos os jogos do mata-mata?')) return

    categoria.value.games = categoria.value.games.filter(
        jogo => jogo.stage === 'grupo'
    )

    categoria.value.byes = []

    await persistir('Mata-mata removido.')
}

// Adicionar jogo manual
async function adicionarJogo() {
    if (
        !atletaA.value ||
        !atletaB.value ||
        atletaA.value === atletaB.value
    ) {
        alert('Escolha dois atletas diferentes.')
        return
    }

    categoria.value.games.push({
        id: gerarId(),
        stage: faseManual.value,
        a: atletaA.value,
        b: atletaB.value,
        sa: null,
        sb: null,
        sets: []
    })

    atletaA.value = ''
    atletaB.value = ''

    await persistir('Jogo adicionado.')
}

// Salvar resultado
async function salvarResultado(resultado) {
    const c = categoria.value

    const jogo = c.games.find(
        j => j.id === resultado.id
    )

    if (!jogo) return

    jogo.sets = resultado.sets
    jogo.sa = resultado.sa
    jogo.sb = resultado.sb

    // Resolver imediatamente os jogos das próximas fases
    resolverJogos(c)

    await persistir('Resultado registrado.')
    await verificarChaveamentoAutomatico()
}

// Excluir jogo
async function excluirJogo(id) {
    if (!confirm('Excluir este jogo?')) return

    categoria.value.games = categoria.value.games.filter(
        jogo => jogo.id !== id
    )

    await persistir('Jogo excluído.')
}

// Jogos dos grupos
function jogosDoGrupo(id) {
    return categoria.value.games.filter(
        jogo =>
            jogo.stage === 'grupo' &&
            jogo.group === id
    )
}

// Jogos das fases eliminatórias
function jogosDaFase(fase) {
    return categoria.value.games.filter(
        jogo => jogo.stage === fase
    )
}

// Atualizar jogadores que avançam no chaveamento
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

// Verificar se os grupos já estavam finalizados ao abrir o controle
watch(
    carregando,
    async (valor) => {
        if (!valor) {
            await verificarChaveamentoAutomatico()
        }
    },
    { immediate: true }
)

// Encerrar sessão
async function sair() {
    if (auth) {
        await signOut(auth)
    }

    router.push('/login')
}

onMounted(iniciarCampeonato)

onUnmounted(pararCampeonato)
</script>

<style scoped>
.campos-manual {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr auto;
    gap: 8px;
}

/* Mensagens */
.sucesso {
    color: var(--ok);
    font-size: .9rem;
}

.erro {
    color: var(--danger);
}

/* Link público */
.link-publico {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.link-publico h2 {
    margin-bottom: 6px;
}

.campo-link {
    display: flex;
    gap: 10px;
}

.campo-link input {
    flex: 1;
    min-width: 0;
    padding: 10px 12px;
    border: 1px solid var(--bd);
    border-radius: 8px;
    background: var(--bg);
    color: var(--tx);
}

.campo-link button {
    white-space: nowrap;
}

/* Responsividade */
@media (max-width: 700px) {
    .campos-manual {
        grid-template-columns: 1fr 1fr;
    }
}

@media (max-width: 500px) {
    .campo-link {
        flex-direction: column;
    }

    .campo-link button {
        width: 100%;
    }
}

@media (max-width: 450px) {
    .campos-manual {
        grid-template-columns: 1fr;
    }
}
</style>
