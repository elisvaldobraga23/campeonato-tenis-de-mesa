import { reactive, ref } from 'vue'

import {
    observarCampeonato,
    salvarCampeonato
} from '../services/campeonatoService'

// Categorias do campeonato
export const CATEGORIAS = [
    'Iniciante I',
    'Iniciante II'
]

// Fases do campeonato
export const FASES = {
    grupo: 'Fase de grupos',
    oitavas: 'Oitavas de final',
    quartas: 'Quartas de final',
    semi: 'Semifinais',
    final: 'Final'
}

export const ORDEM_MATA_MATA = [
    'oitavas',
    'quartas',
    'semi',
    'final'
]

// Estado inicial
function criarEstadoInicial() {
    return {
        cats: Object.fromEntries(
            CATEGORIAS.map(nome => [
                nome,
                {
                    groups: [],
                    games: [],
                    byes: []
                }
            ])
        )
    }
}

const gerarId = () =>
    crypto.randomUUID
        ? crypto.randomUUID()
        : Math.random().toString(36).slice(2, 10)

// Estado compartilhado
const estado = reactive(criarEstadoInicial())

const carregando = ref(true)
const salvando = ref(false)
const erro = ref('')

let cancelarObservacao = null

// Inicializar observação do Firebase
function iniciarCampeonato() {
    if (cancelarObservacao) return

    try {
        cancelarObservacao = observarCampeonato(
            (dados) => {
                try {
                    const recebido = dados?.json
                        ? JSON.parse(dados.json)
                        : criarEstadoInicial()

                    estado.cats = Object.fromEntries(
                        CATEGORIAS.map(nome => [
                            nome,
                            recebido.cats?.[nome] || {
                                groups: [],
                                games: [],
                                byes: []
                            }
                        ])
                    )

                    // Resolver novamente os jogadores das partidas
                    CATEGORIAS.forEach(nome => {
                        resolverJogos(estado.cats[nome])
                    })

                    carregando.value = false
                    erro.value = ''
                } catch {
                    erro.value = 'Não foi possível interpretar os dados.'
                    carregando.value = false
                }
            },
            (e) => {
                erro.value = e.message
                carregando.value = false
            }
        )
    } catch (e) {
        erro.value = e.message
        carregando.value = false
    }
}

// Encerrar observação
function pararCampeonato() {
    cancelarObservacao?.()

    cancelarObservacao = null

    carregando.value = true
}

// Salvar no Firebase
async function salvar() {
    salvando.value = true
    erro.value = ''

    try {
        const dados = JSON.stringify(
            estado,
            (chave, valor) => chave.startsWith('_')
                ? undefined
                : valor
        )

        await salvarCampeonato({ json: dados })

    } catch (e) {
        erro.value = e.message
        throw e

    } finally {
        salvando.value = false
    }
}

// Obter categoria
function obterCategoria(nome) {
    return estado.cats[nome]
}

// Calcular classificação
function calcularClassificacao(categoria, grupo) {
    const atletas = grupo.players.map(nome => ({
        nome,
        jogos: 0,
        vitorias: 0,
        derrotas: 0,
        setsPro: 0,
        setsContra: 0,
        pontos: 0,
        saldo: 0
    }))

    const jogos = categoria.games.filter(jogo =>
        jogo.stage === 'grupo' &&
        jogo.group === grupo.id &&
        jogo.sa != null &&
        jogo.sb != null
    )

    jogos.forEach(jogo => {
        const atletaA = atletas.find(a => a.nome === jogo.a)
        const atletaB = atletas.find(a => a.nome === jogo.b)

        if (!atletaA || !atletaB) return

        atletaA.jogos++
        atletaB.jogos++

        atletaA.setsPro += jogo.sa
        atletaA.setsContra += jogo.sb

        atletaB.setsPro += jogo.sb
        atletaB.setsContra += jogo.sa

        if (jogo.sa > jogo.sb) {
            atletaA.vitorias++
            atletaB.derrotas++
        } else {
            atletaB.vitorias++
            atletaA.derrotas++
        }
    })

    atletas.forEach(atleta => {
        atleta.pontos =
            atleta.vitorias * 2 +
            atleta.derrotas

        atleta.saldo =
            atleta.setsPro -
            atleta.setsContra
    })

    return atletas.sort((a, b) =>
        b.pontos - a.pontos ||
        b.saldo - a.saldo ||
        b.setsPro - a.setsPro ||
        a.nome.localeCompare(b.nome)
    )
}

// Obter os dois primeiros de cada grupo
function obterClassificados(categoria) {
    return categoria.groups.flatMap((grupo, indice) => {
        return calcularClassificacao(categoria, grupo)
            .slice(0, 2)
            .map((atleta, posicao) => ({
                nome: atleta.nome,
                gi: indice,
                pos: posicao + 1,
                grupo: grupo.name,
                pontos: atleta.pontos,
                saldo: atleta.saldo,
                setsPro: atleta.setsPro,
                rotulo: `${atleta.nome} (${posicao + 1}º ${grupo.name})`
            }))
    })
}

// ---------------------------------------------------------------------------
// RESOLVER JOGOS (propaga vencedores e marca BYE na próxima fase)
// ---------------------------------------------------------------------------
function resolverJogos(categoria) {
    const mapa = Object.fromEntries(
        categoria.games.map(jogo => [jogo.id, jogo])
    )

    categoria.games.forEach(jogo => {
        delete jogo._a
        delete jogo._b
        delete jogo._byeA
        delete jogo._byeB
        delete jogo._resolvendo
    })

    function vencedor(jogo) {
        if (jogo.bye) return jogo._a

        if (jogo.sa == null || jogo.sb == null) {
            return null
        }

        return jogo.sa > jogo.sb
            ? jogo._a
            : jogo._b
    }

    function resolver(jogo) {
        if (!jogo || jogo._resolvendo) return

        jogo._resolvendo = true

        for (const lado of ['a', 'b']) {
            const L = lado.toUpperCase()
            const origem = jogo[`src${L}`]

            if (jogo[lado]) {
                jogo[`_${lado}`] = jogo[lado]
                jogo[`_bye${L}`] = false
            } else if (origem && mapa[origem]) {
                resolver(mapa[origem])
                jogo[`_${lado}`] = vencedor(mapa[origem])
                jogo[`_bye${L}`] = !!mapa[origem].bye
            } else {
                jogo[`_${lado}`] = null
                jogo[`_bye${L}`] = false
            }
        }

        jogo._resolvendo = false
    }

    categoria.games.forEach(resolver)
}

// Identificar fase pela quantidade de jogadores na chave
function identificarFase(quantidadeJogadores) {
    return {
        16: 'oitavas',
        8: 'quartas',
        4: 'semi',
        2: 'final'
    }[quantidadeJogadores]
}

// ---------------------------------------------------------------------------
// GERAR CHAVEAMENTO
// ---------------------------------------------------------------------------
function gerarChaveamento(categoria, byes = []) {
    const classificados = obterClassificados(categoria)
    const total = classificados.length

    let tamanho = 1
    while (tamanho < total) tamanho *= 2

    if (total < 2 || tamanho > 16) {
        throw new Error('O chaveamento aceita de 2 até 16 classificados.')
    }

    const quantidadeByes = tamanho - total

    if (byes.length !== quantidadeByes) {
        throw new Error(`Selecione exatamente ${quantidadeByes} atleta(s) com BYE.`)
    }

    if (new Set(byes).size !== byes.length) {
        throw new Error('Não selecione o mesmo atleta mais de uma vez.')
    }

    if (!byes.every(nome => classificados.some(atleta => atleta.nome === nome))) {
        throw new Error('Existe um atleta inválido na seleção de BYE.')
    }

    let nomes = []

    if (quantidadeByes === 0) {
        // Lógica de grupos (sem BYE)
        const sequencia = []
        const quantidadeGrupos = categoria.groups.length
        const pegar = (grupo, posicao) =>
            classificados.find(atleta => atleta.gi === grupo && atleta.pos === posicao)

        if (quantidadeGrupos % 2 === 0) {
            for (let i = 0; i < quantidadeGrupos; i += 2) {
                sequencia.push(
                    pegar(i, 1),
                    pegar(i + 1, 2),
                    pegar(i + 1, 1),
                    pegar(i, 2)
                )
            }
        } else {
            for (let i = 0; i < quantidadeGrupos; i++) {
                sequencia.push(
                    pegar(i, 1),
                    pegar((i + 1) % quantidadeGrupos, 2)
                )
            }
        }
        nomes = sequencia.filter(Boolean).map(a => a.nome)
    } else {
        // Lógica de ranking geral (com BYE)
        const rankingGeral = [...classificados].sort((a, b) =>
            b.pontos - a.pontos ||
            b.saldo - a.saldo ||
            b.setsPro - a.setsPro ||
            a.nome.localeCompare(b.nome)
        )
        
        nomes = rankingGeral
            .filter(a => !byes.includes(a.nome))
            .map(a => a.nome)
    }

    if (nomes.length !== total - quantidadeByes) {
        throw new Error('Não foi possível organizar todos os classificados.')
    }

    categoria.games = categoria.games.filter(jogo => jogo.stage === 'grupo')
    categoria.byes = [...byes]

    const metade = tamanho / 2
    const bits = Math.log2(metade)

    function inverterBits(numero) {
        let resultado = 0
        for (let i = 0; i < bits; i++) {
            resultado = (resultado << 1) | ((numero >> i) & 1)
        }
        return resultado
    }

    const posicoesBye = Array
        .from({ length: metade }, (_, i) => inverterBits(i))
        .slice(0, quantidadeByes)

    let indiceNome = 0
    let indiceBye = 0
    let atual = []

    // PRIMEIRA RODADA
    for (let i = 0; i < metade; i++) {
        let jogo

        if (posicoesBye.includes(i)) {
            jogo = {
                id: gerarId(),
                stage: identificarFase(tamanho),
                a: byes[indiceBye++],
                b: null,
                bye: true,
                sa: null,
                sb: null,
                sets: []
            }
        } else {
            jogo = {
                id: gerarId(),
                stage: identificarFase(tamanho),
                a: nomes[indiceNome++],
                b: nomes[indiceNome++],
                sa: null,
                sb: null,
                sets: []
            }
        }

        categoria.games.push(jogo)
        atual.push({ jogo })
    }

    // PRÓXIMAS RODADAS
    let quantidadeJogos = metade
    while (quantidadeJogos > 1) {
        quantidadeJogos /= 2
        const proxima = []
        for (let i = 0; i < quantidadeJogos; i++) {
            const jogo = {
                id: gerarId(),
                stage: identificarFase(quantidadeJogos * 2),
                sa: null,
                sb: null,
                sets: []
            }
            jogo.srcA = atual[i * 2].jogo.id
            jogo.srcB = atual[i * 2 + 1].jogo.id
            categoria.games.push(jogo)
            proxima.push({ jogo })
        }
        atual = proxima
    }
}

// Verificar se todos os jogos da fase de grupos terminaram
function gruposFinalizados(categoria) {
    const jogos = categoria.games.filter(
        jogo => jogo.stage === 'grupo'
    )

    return jogos.length > 0 &&
        jogos.every(jogo =>
            jogo.sa != null &&
            jogo.sb != null
        )
}

// ---------------------------------------------------------------------------
// PREVER CHAVEAMENTO (exibição antes dos grupos terminarem)
// ---------------------------------------------------------------------------

// Helper: verifica se todos os jogos de um grupo têm resultado
function grupoTerminado(categoria, grupo) {
    const jogos = categoria.games.filter(
        jogo => jogo.stage === 'grupo' && jogo.group === grupo.id
    )

    return jogos.length > 0 && jogos.every(
        jogo => jogo.sa != null && jogo.sb != null
    )
}

function preverChaveamento(categoria) {
    const classificados = obterClassificados(categoria)
    const total = classificados.length

    if (total < 2) return null
    if (!categoria.groups?.length) return null

    let tamanho = 1
    while (tamanho < total) tamanho *= 2
    if (tamanho > 16) return null

    const quantidadeByes = tamanho - total

    // Ranking Geral (Puro) para definir BYE e confrontos
    const rankingGeral = [...classificados].sort((a, b) =>
        b.pontos - a.pontos ||
        b.saldo - a.saldo ||
        b.setsPro - a.setsPro ||
        a.nome.localeCompare(b.nome)
    )

    const byesList = quantidadeByes > 0
        ? rankingGeral.slice(0, quantidadeByes)
        : []

    const nomesBye = new Set(byesList.map(a => a.nome))

    // Slots baseados na posição do grupo (usado quando NÃO tem BYE)
    const criarSlotPosicao = (gi, pos) => {
        const grupo = categoria.groups[gi]
        const atleta = classificados.find(a => a.gi === gi && a.pos === pos)
        const finalizado = grupo ? grupoTerminado(categoria, grupo) : false

        return {
            tipo: 'posicao',
            nome: finalizado ? (atleta?.nome || null) : null,
            descricao: `${pos}º ${grupo?.name || `Grupo ${gi + 1}`}`,
            isBye: atleta ? nomesBye.has(atleta.nome) : false,
            grupoFinalizado: finalizado
        }
    }

    // Slots baseados no ranking geral (usado quando TEM BYE)
    const criarSlotRanking = (atleta) => {
        if (!atleta) return null
        const grupo = categoria.groups[atleta.gi]
        const finalizado = grupo ? grupoTerminado(categoria, grupo) : false

        return {
            tipo: 'posicao',
            nome: finalizado ? atleta.nome : null,
            descricao: `${atleta.pos}º ${atleta.grupo}`,
            isBye: false,
            grupoFinalizado: finalizado
        }
    }

    let naoBye = []

    if (quantidadeByes === 0) {
        // Lógica de cruzamento de grupos
        const sequencia = []
        const qtdGrupos = categoria.groups.length

        if (qtdGrupos % 2 === 0) {
            for (let i = 0; i < qtdGrupos; i += 2) {
                sequencia.push(
                    criarSlotPosicao(i, 1),
                    criarSlotPosicao(i + 1, 2),
                    criarSlotPosicao(i + 1, 1),
                    criarSlotPosicao(i, 2)
                )
            }
        } else {
            for (let i = 0; i < qtdGrupos; i++) {
                sequencia.push(
                    criarSlotPosicao(i, 1),
                    criarSlotPosicao((i + 1) % qtdGrupos, 2)
                )
            }
        }
        naoBye = sequencia
    } else {
        // Lógica de ranking geral (os que sobraram)
        naoBye = rankingGeral
            .filter(a => !nomesBye.has(a.nome))
            .map(a => criarSlotRanking(a))
    }

    // Posições de BYE na chave (bit-reversal)
    const metade = tamanho / 2
    const bits = Math.log2(metade)

    const inverterBits = (numero) => {
        let resultado = 0
        for (let i = 0; i < bits; i++) {
            resultado = (resultado << 1) | ((numero >> i) & 1)
        }
        return resultado
    }

    const posicoesBye = quantidadeByes > 0
        ? Array
            .from({ length: metade }, (_, i) => inverterBits(i))
            .slice(0, quantidadeByes)
        : []

    // Fases exibidas
    const faseInicial = identificarFase(tamanho)
    const indiceFase = ORDEM_MATA_MATA.indexOf(faseInicial)
    const fases = ORDEM_MATA_MATA.slice(indiceFase)

    const jogos = {}
    fases.forEach(f => { jogos[f] = [] })

    // PRIMEIRA FASE
    let indiceNaoBye = 0
    let indiceBye = 0

    for (let i = 0; i < metade; i++) {
        if (posicoesBye.includes(i)) {
            const atletaBye = byesList[indiceBye++]
            const grupoDoAtleta = categoria.groups[atletaBye.gi]
            const finalizado = grupoDoAtleta ? grupoTerminado(categoria, grupoDoAtleta) : false

            jogos[faseInicial].push({
                numero: i + 1,
                fase: faseInicial,
                a: {
                    tipo: 'bye',
                    nome: finalizado ? atletaBye.nome : null,
                    descricao: `${atletaBye.nome} (${atletaBye.grupo})`,
                    grupoFinalizado: finalizado
                },
                b: null,
                bye: true
            })
        } else {
            jogos[faseInicial].push({
                numero: i + 1,
                fase: faseInicial,
                a: naoBye[indiceNaoBye++] || null,
                b: naoBye[indiceNaoBye++] || null,
                bye: false
            })
        }
    }

    // PRÓXIMAS FASES
    function slotOrigem(faseOrigem, numeroOriginal) {
        const jogoAnterior = (jogos[faseOrigem] || [])
            .find(j => j.numero === numeroOriginal)

        // Jogo anterior era BYE → atleta avança direto
        if (jogoAnterior?.bye && jogoAnterior.a) {
            return {
                tipo: 'vencedor',
                fase: faseOrigem,
                jogo: numeroOriginal,
                nome: jogoAnterior.a.nome || null,
                descricao: jogoAnterior.a.nome || jogoAnterior.a.descricao || 'BYE',
                isBye: true
            }
        }

        return {
            tipo: 'vencedor',
            fase: faseOrigem,
            jogo: numeroOriginal,
            descricao: `Vencedor Jogo ${numeroOriginal}`,
            isBye: false
        }
    }

    let faseAnterior = faseInicial
    let qtdJogosAnterior = metade

    for (let i = 1; i < fases.length; i++) {
        const fase = fases[i]
        const qtdJogos = qtdJogosAnterior / 2

        for (let j = 0; j < qtdJogos; j++) {
            jogos[fase].push({
                numero: j + 1,
                fase,
                a: slotOrigem(faseAnterior, j * 2 + 1),
                b: slotOrigem(faseAnterior, j * 2 + 2),
                bye: false
            })
        }

        faseAnterior = fase
        qtdJogosAnterior = qtdJogos
    }

    return {
        total,
        tamanho,
        quantidadeByes,
        fases,
        jogos
    }
}

export function useCampeonato() {
    return {
        estado,
        carregando,
        salvando,
        erro,

        iniciarCampeonato,
        pararCampeonato,
        salvar,

        obterCategoria,
        calcularClassificacao,
        obterClassificados,
        resolverJogos,
        gerarChaveamento,
        gruposFinalizados,
        preverChaveamento,
        identificarFase
    }
}