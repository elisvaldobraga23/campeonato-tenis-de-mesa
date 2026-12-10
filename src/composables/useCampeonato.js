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
                    byes: [],
                    sorteiosDesempate: {}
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
                        CATEGORIAS.map(nome => {
                            const categoriaRecebida = recebido.cats?.[nome] || {}

                            return [nome, {
                                groups: [],
                                games: [],
                                byes: [],
                                sorteiosDesempate: {},
                                ...categoriaRecebida,
                                sorteiosDesempate:
                                    categoriaRecebida.sorteiosDesempate || {}
                            }]
                        })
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

function calcularDadosGrupo(categoria, grupo) {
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

    return { atletas, jogos }
}

function criarChaveSorteio(categoria, grupo, atletas) {
    const nomes = new Set(atletas.map(atleta => atleta.nome))
    const jogosDiretos = categoria.games
        .filter(jogo =>
            jogo.stage === 'grupo' &&
            jogo.group === grupo.id &&
            nomes.has(jogo.a) &&
            nomes.has(jogo.b)
        )
        .map(jogo => ({
            a: jogo.a,
            b: jogo.b,
            sa: jogo.sa,
            sb: jogo.sb
        }))
        .sort((a, b) => `${a.a}|${a.b}`.localeCompare(`${b.a}|${b.b}`))

    return JSON.stringify({
        grupo: String(grupo.id),
        atletas: [...atletas]
            .sort((a, b) => a.nome.localeCompare(b.nome))
            .map(atleta => [
                atleta.nome,
                atleta.pontos,
                atleta.vitorias,
                atleta.saldo,
                atleta.setsPro
            ]),
        jogosDiretos
    })
}

function obterOrdemSorteada(categoria, grupo, atletas) {
    const chave = criarChaveSorteio(categoria, grupo, atletas)
    const ordem = categoria.sorteiosDesempate?.[chave]

    if (
        !Array.isArray(ordem) ||
        ordem.length !== atletas.length ||
        atletas.some(atleta => !ordem.includes(atleta.nome))
    ) {
        return null
    }

    return ordem
}

function jogosDoGrupoFinalizados(categoria, grupo) {
    const jogos = categoria.games.filter(jogo =>
        jogo.stage === 'grupo' && jogo.group === grupo.id
    )

    return jogos.length > 0 && jogos.every(jogo =>
        jogo.sa != null && jogo.sb != null
    )
}

function obterEmpatesDesempate(categoria) {
    return categoria.groups.flatMap(grupo => {
        if (!jogosDoGrupoFinalizados(categoria, grupo)) return []

        const { atletas, jogos } = calcularDadosGrupo(categoria, grupo)
        const analise = analisarClassificacao(categoria, grupo, atletas, jogos)

        return analise.empates
            .filter(empate => empate.posicao < 2)
            .map(empate => ({
                ...empate,
                grupoId: grupo.id,
                grupoNome: grupo.name
            }))
    })
}

function sortearDesempate(categoria, chave) {
    const empate = obterEmpatesDesempate(categoria).find(
        item => item.chave === chave
    )

    if (!empate) {
        throw new Error('Esse empate não está mais pendente de sorteio.')
    }

    if (empate.resolvido) return empate.ordemSorteada

    const ordem = [...empate.atletas]

    for (let i = ordem.length - 1; i > 0; i--) {
        const indiceAleatorio = Math.floor(Math.random() * (i + 1))
        ;[ordem[i], ordem[indiceAleatorio]] = [
            ordem[indiceAleatorio],
            ordem[i]
        ]
    }

    if (!categoria.sorteiosDesempate) {
        categoria.sorteiosDesempate = {}
    }

    categoria.sorteiosDesempate[chave] = ordem
    return ordem
}

function limparSorteiosDesempateDoGrupo(categoria, grupoId) {
    if (!categoria.sorteiosDesempate) return

    Object.keys(categoria.sorteiosDesempate).forEach(chave => {
        try {
            const dados = JSON.parse(chave)
            if (dados.grupo === String(grupoId)) {
                delete categoria.sorteiosDesempate[chave]
            }
        } catch {
            // Ignora chaves antigas que não seguem o formato atual.
        }
    })
}

function analisarClassificacao(categoria, grupo, atletas, jogos) {
    const empates = []

    function ordenarSubgrupo(subgrupo, posicaoInicial) {
        if (subgrupo.length <= 1) return subgrupo

        const nomes = new Set(subgrupo.map(atleta => atleta.nome))
        const vitoriasDiretas = new Map(
            subgrupo.map(atleta => [atleta.nome, 0])
        )

        jogos.forEach(jogo => {
            if (!nomes.has(jogo.a) || !nomes.has(jogo.b)) return

            const vencedor = jogo.sa > jogo.sb ? jogo.a : jogo.b
            vitoriasDiretas.set(
                vencedor,
                vitoriasDiretas.get(vencedor) + 1
            )
        })

        function comparar(a, b) {
            return (
                vitoriasDiretas.get(b.nome) - vitoriasDiretas.get(a.nome) ||
                b.vitorias - a.vitorias ||
                b.saldo - a.saldo ||
                b.setsPro - a.setsPro
            )
        }

        const ordenados = [...subgrupo].sort(comparar)
        const resultado = []

        for (let inicio = 0; inicio < ordenados.length;) {
            let fim = inicio + 1

            while (
                fim < ordenados.length &&
                comparar(ordenados[inicio], ordenados[fim]) === 0
            ) {
                fim++
            }

            const aindaEmpatados = ordenados.slice(inicio, fim)
            const posicaoEmpate = posicaoInicial + resultado.length

            if (aindaEmpatados.length === 1) {
                resultado.push(aindaEmpatados[0])
            } else if (aindaEmpatados.length < subgrupo.length) {
                // Recalcula o confronto direto somente entre quem segue empatado.
                resultado.push(
                    ...ordenarSubgrupo(aindaEmpatados, posicaoEmpate)
                )
            } else {
                const chave = criarChaveSorteio(
                    categoria,
                    grupo,
                    aindaEmpatados
                )
                const ordemSorteada = obterOrdemSorteada(
                    categoria,
                    grupo,
                    aindaEmpatados
                )
                const ordem = ordemSorteada
                    ? new Map(ordemSorteada.map((nome, indice) => [nome, indice]))
                    : null

                empates.push({
                    chave,
                    posicao: posicaoEmpate,
                    atletas: aindaEmpatados.map(atleta => atleta.nome),
                    ordemSorteada,
                    resolvido: !!ordemSorteada
                })

                resultado.push(
                    ...[...aindaEmpatados].sort((a, b) => {
                        if (ordem) return ordem.get(a.nome) - ordem.get(b.nome)
                        return a.nome.localeCompare(b.nome)
                    })
                )
            }

            inicio = fim
        }

        return resultado
    }

    const porPontos = [...atletas].sort((a, b) => b.pontos - a.pontos)
    const resultado = []

    for (let inicio = 0; inicio < porPontos.length;) {
        let fim = inicio + 1

        while (
            fim < porPontos.length &&
            porPontos[fim].pontos === porPontos[inicio].pontos
        ) {
            fim++
        }

        resultado.push(
            ...ordenarSubgrupo(
                porPontos.slice(inicio, fim),
                resultado.length
            )
        )

        inicio = fim
    }

    return { resultado, empates }
}

// Classifica por pontos, confronto direto, vitórias e critérios de sets.
function calcularClassificacao(categoria, grupo) {
    const { atletas, jogos } = calcularDadosGrupo(categoria, grupo)

    return analisarClassificacao(
        categoria,
        grupo,
        atletas,
        jogos
    ).resultado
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
    const classificacaoPorNome = new Map(
        classificados.map(atleta => [
            atleta.nome,
            `${atleta.pos}º ${atleta.grupo}`
        ])
    )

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
            const nomeBye = byes[indiceBye++]
            jogo = {
                id: gerarId(),
                stage: identificarFase(tamanho),
                a: nomeBye,
                seedA: classificacaoPorNome.get(nomeBye) || null,
                b: null,
                bye: true,
                sa: null,
                sb: null,
                sets: []
            }
        } else {
            const nomeA = nomes[indiceNome++]
            const nomeB = nomes[indiceNome++]
            jogo = {
                id: gerarId(),
                stage: identificarFase(tamanho),
                a: nomeA,
                b: nomeB,
                seedA: classificacaoPorNome.get(nomeA) || null,
                seedB: classificacaoPorNome.get(nomeB) || null,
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

// Só considera a fase de grupos pronta quando os jogos e os sorteios
// de desempates necessários também foram resolvidos.
function gruposFinalizados(categoria) {
    const jogos = categoria.games.filter(
        jogo => jogo.stage === 'grupo'
    )

    const jogosConcluidos = jogos.length > 0 && jogos.every(jogo =>
            jogo.sa != null &&
            jogo.sb != null
        )

    if (!jogosConcluidos) return false

    return obterEmpatesDesempate(categoria).every(empate => empate.resolvido)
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

function sorteioPendenteNaPosicao(categoria, grupo, posicao) {
    const posicaoZeroBased = posicao - 1

    return obterEmpatesDesempate(categoria).some(empate =>
        empate.grupoId === grupo.id &&
        !empate.resolvido &&
        posicaoZeroBased >= empate.posicao &&
        posicaoZeroBased < empate.posicao + empate.atletas.length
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

    const todosOsJogosFinalizados = gruposFinalizados(categoria)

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
        const grupoFinalizado = grupo ? grupoTerminado(categoria, grupo) : false
        const aguardandoSorteio = !!(
            grupoFinalizado &&
            grupo &&
            sorteioPendenteNaPosicao(categoria, grupo, pos)
        )
        const finalizado = grupoFinalizado && !aguardandoSorteio

        return {
            tipo: 'posicao',
            nome: finalizado ? (atleta?.nome || null) : null,
            descricao: `${pos}º ${grupo?.name || `Grupo ${gi + 1}`}`,
            isBye: atleta ? nomesBye.has(atleta.nome) : false,
            grupoFinalizado,
            aguardandoSorteio
        }
    }

    // Slots baseados no ranking geral (usado quando TEM BYE)
    const criarSlotRanking = (atleta) => {
        if (!atleta) return null
        const grupo = categoria.groups[atleta.gi]
        const grupoFinalizado = grupo ? grupoTerminado(categoria, grupo) : false
        const aguardandoSorteio = !!(
            grupoFinalizado &&
            grupo &&
            sorteioPendenteNaPosicao(categoria, grupo, atleta.pos)
        )
        const finalizado = grupoFinalizado && !aguardandoSorteio

        return {
            tipo: 'posicao',
            nome: finalizado ? atleta.nome : null,
            descricao: `${atleta.pos}º ${atleta.grupo}`,
            isBye: false,
            grupoFinalizado,
            aguardandoSorteio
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
            const posicaoRankingBye = indiceBye + 1
    const atletaBye = byesList[indiceBye++]

    jogos[faseInicial].push({
        numero: i + 1,
        fase: faseInicial,
        a: {
            tipo: 'bye',
            nome: todosOsJogosFinalizados
                ? atletaBye.nome
                : null,
            descricao: `${posicaoRankingBye}º da classificação geral`,
                grupoFinalizado: todosOsJogosFinalizados,
                aguardandoSorteio: !todosOsJogosFinalizados &&
                    obterEmpatesDesempate(categoria).some(empate => !empate.resolvido)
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
        obterEmpatesDesempate,
        sortearDesempate,
        limparSorteiosDesempateDoGrupo,
        obterClassificados,
        resolverJogos,
        gerarChaveamento,
        gruposFinalizados,
        preverChaveamento,
        identificarFase
    }
}
