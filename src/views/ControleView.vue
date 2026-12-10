<template>
    <main class="container">

        <header class="topo">
            <h1>🏓 Controle do Campeonato</h1>

            <div class="linha">
                <RouterLink class="link-tabela-pub" to="/tabela"  target="_blank">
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

            <!-- ═══════════════════════════════════════════════════════ -->
            <!-- FASE DE GRUPOS                                          -->
            <!-- ═══════════════════════════════════════════════════════ -->
            <header class="secao-titulo">
                <h2>Fase de grupos</h2>

                <p class="muted">
                    Crie os grupos e registre os resultados. Cada grupo
                    gera confrontos em formato todos-contra-todos
                    automaticamente.
                </p>
            </header>

            <!-- Criar grupo -->
            <CriarGrupo 
                :grupos-existentes="categoria.groups" 
                @criar="criarGrupo" 
            />

            <GerenciarGrupos
                :grupos="categoria.groups"
                @editar="editarGrupo"
                @excluir="excluirGrupo"
            />

            <!-- Resultados da fase de grupos -->
            <template v-if="categoria.groups.length">
                <h3 class="sub-titulo">Resultados dos grupos</h3>

                <RegistrarResultado
                    v-for="grupo in categoria.groups"
                    :key="grupo.id"
                    :titulo="grupo.name"
                    :jogos="jogosDoGrupo(grupo.id)"
                    :todos-jogos="categoria.games"
                    colapsavel
                    :aberto-inicial="grupoAbertoInicial(grupo.id)"
                    @salvar="salvarResultado"
                    @limpar="limparResultado"
                />
            </template>

            <SorteioDesempate
                :empates="empatesDesempate"
                @sortear="executarSorteioDesempate"
            />

            <!-- ═══════════════════════════════════════════════════════ -->
            <!-- MATA-MATA                                               -->
            <!-- ═══════════════════════════════════════════════════════ -->
            <header class="secao-titulo">
                <h2>Mata-mata</h2>

                <p class="muted">
                    {{ textoMataMata }}
                </p>
            </header>

            <!-- Mata-mata já gerado: painéis editáveis -->
            <template v-if="temMataMataGerado">
                <section v-if="chaveamentoIncompleto" class="card aviso-chaveamento">
                    <h3>Chaveamento incompleto</h3>
                    <p class="muted">
                        A quantidade de partidas não corresponde às fases necessárias para os classificados.
                        Com quatro classificados, por exemplo, devem existir duas semifinais e uma final.
                    </p>
                    <button
                        v-if="!mataMataTemResultado"
                        class="primario"
                        @click="regerarChaveamento"
                    >
                        Recriar chaveamento sem resultados
                    </button>
                    <p v-else class="muted">
                        Há resultados registrados no mata-mata. Apague esses resultados antes de recriar o chaveamento.
                    </p>
                </section>

                <template
                    v-for="fase in ORDEM_MATA_MATA"
                    :key="fase"
                >
                    <RegistrarResultado
                        v-if="jogosDaFase(fase).length"
                        :titulo="FASES[fase]"
                        :jogos="jogosDaFase(fase)"
                        :todos-jogos="categoria.games"
                        colapsavel
                        :aberto-inicial="faseAbertaInicial(fase)"
                        @salvar="salvarResultado"
                        @limpar="limparResultado"
                    />
                </template>

                <!-- Adicionar jogo manual (caso especial) -->
                <section class="card card-compacto">
                    <h3>Adicionar jogo manualmente</h3>

                    <p class="muted">
                        Use apenas se precisar criar um confronto
                        extra fora do chaveamento automático.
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
            </template>

            <!-- Mata-mata ainda não gerado: prévia projetada -->
            <template v-else-if="categoria.groups.length">
                <ChaveamentoMataMata :categoria="categoria" />
            </template>

            <!-- Estado vazio -->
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
import ChaveamentoMataMata from '../components/campeonato/ChaveamentoMataMata.vue'

import CriarGrupo from '../components/controle/CriarGrupo.vue'
import GerenciarGrupos from '../components/controle/GerenciarGrupos.vue'
import RegistrarResultado from '../components/controle/RegistrarResultado.vue'
import SorteioDesempate from '../components/controle/SorteioDesempate.vue'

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
    obterEmpatesDesempate,
    sortearDesempate,
    limparSorteiosDesempateDoGrupo,
    resolverJogos,
    gerarChaveamento,
    gruposFinalizados,
    identificarFase
} = useCampeonato()

// Categoria ativa
const categoriaAtiva = ref(CATEGORIAS[0])

const categoria = computed(() =>
    obterCategoria(categoriaAtiva.value)
)

const classificados = computed(() =>
    obterClassificados(categoria.value)
)

const empatesDesempate = computed(() =>
    obterEmpatesDesempate(categoria.value)
)

// Há algum jogo de mata-mata já gerado?
const temMataMataGerado = computed(() =>
    categoria.value.games.some(
        jogo => jogo.stage !== 'grupo'
    )
)

const mataMataTemResultado = computed(() =>
    categoria.value.games.some(jogo =>
        jogo.stage !== 'grupo' && (jogo.sa != null || jogo.sb != null)
    )
)

const chaveamentoIncompleto = computed(() => {
    const c = categoria.value
    if (!temMataMataGerado.value || !gruposFinalizados(c)) return false

    const classificados = obterClassificados(c).length
    if (classificados < 2 || classificados > 16) return false

    let tamanho = 1
    while (tamanho < classificados) tamanho *= 2

    let jogosNaFase = tamanho / 2
    const esperados = new Map()
    while (jogosNaFase >= 1) {
        esperados.set(identificarFase(jogosNaFase * 2), jogosNaFase)
        jogosNaFase /= 2
    }

    return [...esperados].some(([fase, quantidade]) =>
        c.games.filter(jogo => jogo.stage === fase).length < quantidade
    )
})

// Texto contextual da seção mata-mata
const textoMataMata = computed(() => {
    if (temMataMataGerado.value) {
        return 'Resultados do mata-mata. Edite qualquer partida a qualquer momento.'
    }

    const total = classificados.value.length

    if (!categoria.value.groups.length) {
        return 'Crie pelo menos um grupo para projetar o chaveamento.'
    }

    if (total < 2) {
        return 'Aguardando classificados para projetar o chaveamento.'
    }

    if (empatesDesempate.value.some(empate => !empate.resolvido)) {
        return 'Resolva os empates pelo sorteio acima para definir a classificação e gerar o mata-mata.'
    }

    if (!gruposFinalizados(categoria.value)) {
        return 'O chaveamento real será gerado automaticamente assim que todos os jogos da fase de grupos forem finalizados. Enquanto isso, veja a prévia abaixo.'
    }

    return 'O chaveamento será gerado automaticamente em instantes.'
})

// ─────────────── Colapso das seções ───────────────

// Abre apenas o primeiro grupo por padrão se houver 3 ou mais.
// Com até 2 grupos, deixa todos abertos (não atrapalha).
function grupoAbertoInicial(id) {
    const grupos = categoria.value.groups

    if (grupos.length <= 2) return true

    return grupos[0]?.id === id
}

// No mata-mata, abre só a fase atual (primeira com jogos sem resultado),
// mantendo as demais fechadas para não poluir a tela.
function faseAbertaInicial(fase) {
    const fases = ORDEM_MATA_MATA.filter(
        f => jogosDaFase(f).length > 0
    )

    if (fases.length <= 1) return true

    // Primeira fase com algum jogo sem resultado
    const faseAtual = fases.find(f =>
        jogosDaFase(f).some(jogo =>
            !jogo.bye && (jogo.sa == null || jogo.sb == null)
        )
    )

    // Se não houver jogo pendente, deixa a última fase aberta
    return (faseAtual || fases[fases.length - 1]) === fase
}

// ─────────────── Jogo manual ───────────────
const faseManual = ref('oitavas')
const atletaA = ref('')
const atletaB = ref('')

// ─────────────── Mensagens ───────────────
const mensagem = ref('')

// ─────────────── Link público ───────────────
const linkPublico = computed(() =>
    `${window.location.origin}/tabela`
)

const linkCopiado = ref(false)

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

// ─────────────── Lógica de Rodízio (Round Robin) ───────────────
function gerarConfrontosRoundRobin(atletas) {
    let lista = [...atletas]
    const temBye = lista.length % 2 !== 0
    if (temBye) lista.push(null) // Se for ímpar, adiciona um "fantasma"

    const n = lista.length
    const rodadas = n - 1
    const jogosPorRodada = n / 2
    const confrontos = []

    for (let r = 0; r < rodadas; r++) {
        for (let i = 0; i < jogosPorRodada; i++) {
            const a = lista[i]
            const b = lista[n - 1 - i]

            // Ignora o jogo contra o "fantasma"
            if (a !== null && b !== null) {
                confrontos.push({ a, b })
            }
        }
        // Rotaciona a lista (mantém o primeiro fixo, gira o resto)
        const ultimo = lista.pop()
        lista.splice(1, 0, ultimo)
    }
    return confrontos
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
// Criar grupo
async function criarGrupo({ nome, atletas }) {
    const grupo = {
        id: gerarId(),
        name: nome,
        players: atletas
    }

    categoria.value.groups.push(grupo)

    // Gera os jogos usando o rodízio
    const confrontos = gerarConfrontosRoundRobin(atletas)

    confrontos.forEach(confronto => {
        categoria.value.games.push({
            id: gerarId(),
            stage: 'grupo',
            group: grupo.id,
            a: confronto.a,
            b: confronto.b,
            sa: null,
            sb: null,
            sets: []
        })
    })

    await persistir('Grupo criado com sucesso.')
}

// Editar grupo
// Editar grupo
// Editar grupo
async function editarGrupo({ id, nome, atletas }) {
    const c = categoria.value
    const grupo = c.groups.find(g => g.id === id)
    if (!grupo) return

    const antigos = [...grupo.players]
    const houveMudancaQtd = antigos.length !== atletas.length
    const temMataMata = c.games.some(jogo => jogo.stage !== 'grupo')

    if (houveMudancaQtd) {
        // --- LÓGICA PARA ADIÇÃO OU REMOÇÃO DE ATLETAS ---
        if (
            temMataMata &&
            !confirm(
                'A alteração na quantidade de atletas modificará os classificados. ' +
                'Deseja remover o mata-mata atual e continuar?'
            )
        ) {
            return
        }

        c.games = c.games.filter(jogo => jogo.stage === 'grupo')
        c.byes = []

        // Apaga todos os jogos antigos desse grupo
        c.games = c.games.filter(jogo => 
            !(jogo.stage === 'grupo' && jogo.group === id)
        )

        // Gera os novos jogos usando o rodízio
        const confrontos = gerarConfrontosRoundRobin(atletas)
        confrontos.forEach(confronto => {
            c.games.push({
                id: gerarId(),
                stage: 'grupo',
                group: id,
                a: confronto.a,
                b: confronto.b,
                sa: null,
                sb: null,
                sets: []
            })
        })

    } else {
        // --- LÓGICA PARA APENAS RENOMEAÇÃO (MANTÉM OS RESULTADOS) ---
        const mapaRenomeacao = {}
        antigos.forEach((antigo, index) => {
            if (antigo !== atletas[index]) {
                mapaRenomeacao[antigo] = atletas[index]
            }
        })

        c.games.forEach(jogo => {
            if (mapaRenomeacao[jogo.a]) jogo.a = mapaRenomeacao[jogo.a]
            if (mapaRenomeacao[jogo.b]) jogo.b = mapaRenomeacao[jogo.b]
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

// Gera o mata-mata automaticamente assim que os grupos estiverem prontos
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

async function regerarChaveamento() {
    const c = categoria.value
    if (mataMataTemResultado.value) return

    const q = obterClassificados(c)
    let tamanho = 1
    while (tamanho < q.length) tamanho *= 2
    if (q.length < 2 || tamanho > 16) return

    const quantidadeByes = tamanho - q.length
    const byes = [...q]
        .sort((a, b) => a.pos - b.pos || b.pontos - a.pontos || b.saldo - a.saldo)
        .slice(0, quantidadeByes)
        .map(atleta => atleta.nome)

    try {
        gerarChaveamento(c, byes)
        resolverJogos(c)
        await persistir('Chaveamento recriado com as fases completas.')
    } catch (e) {
        alert(`Não foi possível recriar o chaveamento: ${e.message}`)
    }
}

async function executarSorteioDesempate(chave) {
    try {
        sortearDesempate(categoria.value, chave)
        resolverJogos(categoria.value)

        await persistir('Sorteio de desempate salvo.')
        await verificarChaveamentoAutomatico()
    } catch (e) {
        alert(`Não foi possível realizar o sorteio: ${e.message}`)
    }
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

    resolverJogos(c)

    await persistir('Resultado registrado.')
    await verificarChaveamentoAutomatico()
}

// Excluir apenas o resultado do jogo
async function limparResultado(id) {
    if (!confirm('Deseja apagar o resultado deste jogo?')) return

    const c = categoria.value

    const jogo = c.games.find(
        jogo => jogo.id === id
    )

    if (!jogo) return

    jogo.sa = null
    jogo.sb = null
    jogo.sets = []

    // Se um jogo de grupo voltar a ficar pendente, o mata-mata foi
    // calculado com uma classificação antiga e precisa voltar à prévia.
    if (jogo.stage === 'grupo') {
        limparSorteiosDesempateDoGrupo(c, jogo.group)
        c.games = c.games.filter(partida => partida.stage === 'grupo')
        c.byes = []
    }

    resolverJogos(c)

    await persistir(
        jogo.stage === 'grupo'
            ? 'Resultado apagado. O mata-mata voltou à prévia e os sorteios deste grupo serão refeitos se houver empate.'
            : 'Resultado apagado com sucesso.'
    )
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

.link-tabela-pub{
    text-decoration: none;
}

/* ───────── Seções ───────── */
.secao-titulo {
    margin: 28px 0 12px;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--bd);
}

.secao-titulo h2 {
    margin: 0 0 4px;
    font-size: 1.15rem;
    
}

.secao-titulo p {
    margin: 0;
    font-size: .88rem;
    line-height: 1.4;
}

.sub-titulo {
    margin: 20px 0 10px;
    font-size: 1rem;
    color: var(--mu);
}

.card-compacto {
    padding: 16px;
}

.card-compacto h3 {
    margin-bottom: 4px;
    font-size: 1rem;
}

/* ───────── Campos manuais ───────── */
.campos-manual {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr auto;
    gap: 8px;
    margin-top: 12px;
}

.campos-manual select,
.campos-manual button {
    padding: 10px;
    border-radius: 8px;
    border: 1px solid var(--bd);
    background: var(--bg);
    color: var(--tx);
    font-size: .9rem;
}

.campos-manual button {
    cursor: pointer;
    font-weight: 600;
    border: none;
}

/* ───────── Mensagens ───────── */
.sucesso {
    color: var(--ok);
    font-size: .9rem;
    margin-top: 8px;
}

.erro {
    color: var(--danger);
}

/* ───────── Link público ───────── */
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

/* ───────── Responsividade ───────── */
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
