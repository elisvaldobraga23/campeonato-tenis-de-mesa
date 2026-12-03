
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
                rotulo: `${atleta.nome} (${posicao + 1}º ${grupo.name})`
            }))
    })
}

// Resolver atletas vindos de jogos anteriores
function resolverJogos(categoria) {
    const mapa = Object.fromEntries(
        categoria.games.map(jogo => [jogo.id, jogo])
    )

    categoria.games.forEach(jogo => {
        delete jogo._a
        delete jogo._b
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
            const origem = jogo[`src${lado.toUpperCase()}`]

            jogo[`_${lado}`] =
                jogo[lado] ||
                (
                    origem && mapa[origem]
                        ? (resolver(mapa[origem]), vencedor(mapa[origem]))
                        : null
                )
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


// Gerar chaveamento
function gerarChaveamento(categoria, byes = []) {
    const classificados = obterClassificados(categoria)

    const total = classificados.length

    // Encontrar a próxima potência de 2
    let tamanho = 1

    while (tamanho < total) {
        tamanho *= 2
    }

    if (total < 2 || tamanho > 16) {
        throw new Error(
            'O chaveamento aceita de 2 até 16 classificados.'
        )
    }

    // Validar quantidade de BYEs
    const quantidadeByes = tamanho - total

    if (byes.length !== quantidadeByes) {
        throw new Error(
            `Selecione exatamente ${quantidadeByes} atleta(s) com BYE.`
        )
    }

    // Impedir atletas repetidos na seleção de BYE
    if (new Set(byes).size !== byes.length) {
        throw new Error('Não selecione o mesmo atleta mais de uma vez.')
    }

    // Validar atletas selecionados
    if (!byes.every(nome =>
        classificados.some(atleta => atleta.nome === nome)
    )) {
        throw new Error(
            'Existe um atleta inválido na seleção de BYE.'
        )
    }

    // Organizar os classificados por grupo e posição
    const sequencia = []
    const quantidadeGrupos = categoria.groups.length

    const pegar = (grupo, posicao) =>
        classificados.find(atleta =>
            atleta.gi === grupo &&
            atleta.pos === posicao
        )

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

    // Separar os atletas que não receberam BYE
    const nomes = sequencia
        .filter(Boolean)
        .filter(atleta => !byes.includes(atleta.nome))
        .map(atleta => atleta.nome)

    if (nomes.length !== total - quantidadeByes) {
        throw new Error(
            'Não foi possível organizar todos os classificados.'
        )
    }

    // Remover somente o mata-mata anterior
    categoria.games = categoria.games.filter(
        jogo => jogo.stage === 'grupo'
    )

    categoria.byes = [...byes]

    // Organizar as posições dos BYEs na chave
    const metade = tamanho / 2
    const bits = Math.log2(metade)

    function inverterBits(numero) {
        let resultado = 0

        for (let i = 0; i < bits; i++) {
            resultado =
                (resultado << 1) |
                ((numero >> i) & 1)
        }

        return resultado
    }

    const posicoesBye = Array
        .from(
            { length: metade },
            (_, i) => inverterBits(i)
        )
        .slice(0, quantidadeByes)

    let indiceNome = 0
    let indiceBye = 0

    let atual = []

    // PRIMEIRA RODADA: criar todas as partidas
    for (let i = 0; i < metade; i++) {
        let jogo

        // Partida com BYE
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
        }

        // Partida normal
        else {
            jogo = {
                id: gerarId(),
                stage: identificarFase(tamanho),
                a: nomes[indiceNome],
                b: nomes[indiceNome + 1],
                sa: null,
                sb: null,
                sets: []
            }

            indiceNome += 2
        }

        categoria.games.push(jogo)

        atual.push({ jogo })
    }

    // PRÓXIMAS RODADAS: criar todos os confrontos futuros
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

            // Cada lado recebe o vencedor de uma partida anterior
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
        gruposFinalizados
    }
}
