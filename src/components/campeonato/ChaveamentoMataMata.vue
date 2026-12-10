<template>
    <div v-if="!podeExibir" class="card vazio">
        Classificação insuficiente para gerar o mata-mata.
    </div>

    <template v-else>
        <div v-if="!temJogosReais" class="card aviso-preview">
            <p>
                🏆 <strong>Chaveamento projetado do mata-mata</strong>
            </p>

            <p class="muted">
                Os confrontos serão definidos conforme a classificação final dos grupos.

                <template v-if="preview.quantidadeByes > 0">
                    Os {{ preview.quantidadeByes }} atleta(s) de melhor
                    ranking geral receberão BYE e avançarão diretamente.
                </template>
            </p>
        </div>

        <section
            v-for="fase in fasesParaExibir"
            :key="fase"
            class="card fase-mata-mata"
        >
            <h2 class="titulo-toggle" @click="$emit('alternar-fase', fase)">
                <span class="chevron" :class="{ aberto: faseAberta(fase) }">▶</span>
                <span class="crescer">{{ tituloFase(fase) }}</span>
                <span class="contador">{{ jogosDaFase(fase).length }} jogos</span>
            </h2>

            <div v-show="faseAberta(fase)" class="jogos-lista">
                <template
                    v-for="(jogo, index) in jogosOrdenadosDaFase(fase)"
                    :key="jogo.id || jogo.chaveVisual || `${fase}-${index}`"
                >
                    <h3
                        v-if="
                            ehFasePreliminar(fase) &&
                            quantidadePartidas(fase) > 0 &&
                            index === 0
                        "
                        class="subtitulo-separacao"
                    >
                        Partidas preliminares
                    </h3>

                    <h3
                        v-if="
                            ehFasePreliminar(fase) &&
                            ehBye(jogo) &&
                            index === quantidadePartidas(fase)
                        "
                        class="subtitulo-separacao"
                    >
                        Atletas com BYE
                    </h3>

                    <div
                        class="jogo-card"
                        :class="{ 'jogo-bye': ehBye(jogo) }"
                    >
                        <div class="jogo-cabecalho">
                            <span class="jogo-numero">
                                <template v-if="ehBye(jogo)">
                                    Classificado por BYE
                                </template>
                                <template v-else>
                                    {{ tituloFase(fase) }} · Jogo {{ jogo.numero }}
                                </template>
                            </span>

                            <span v-if="ehBye(jogo)" class="badge-bye">
                                BYE
                            </span>
                        </div>

                        <div v-if="ehBye(jogo)" class="jogo-bye-unico">
                            <span class="bye-nome">
                                <small v-if="textoSlot(jogo, 'a').seed" class="rotulo-seed">{{ textoSlot(jogo, 'a').seed }}</small>
                                {{ textoSlot(jogo, 'a').nome }}
                            </span>

                            <span class="bye-selo">
                                Classificado
                            </span>
                        </div>

                        <div v-else class="jogo-confronto">
                            <div
                                class="atleta-slot esquerda"
                                :class="{
                                    vencedor:
                                        temResultado(jogo) &&
                                        jogo.sa > jogo.sb
                                }"
                            >
                                <span class="nome-atleta">
                                    <small v-if="textoSlot(jogo, 'a').seed" class="rotulo-seed">{{ textoSlot(jogo, 'a').seed }}</small>
                                    {{ textoSlot(jogo, 'a').nome }}
                                </span>

                                <span
                                    v-if="textoSlot(jogo, 'a').isBye"
                                    class="tag-bye"
                                >
                                    BYE
                                </span>
                            </div>

                            <div class="placar-central">
                                <template v-if="temResultado(jogo)">
                                    <span>{{ jogo.sa }}</span>
                                    <span class="x">x</span>
                                    <span>{{ jogo.sb }}</span>
                                </template>

                                <template v-else>
                                    <span class="vs">vs</span>
                                </template>
                            </div>

                            <div
                                class="atleta-slot direita"
                                :class="{
                                    vencedor:
                                        temResultado(jogo) &&
                                        jogo.sb > jogo.sa
                                }"
                            >
                                <span class="nome-atleta">
                                    <small v-if="textoSlot(jogo, 'b').seed" class="rotulo-seed">{{ textoSlot(jogo, 'b').seed }}</small>
                                    {{ textoSlot(jogo, 'b').nome }}
                                </span>

                                <span
                                    v-if="textoSlot(jogo, 'b').isBye"
                                    class="tag-bye"
                                >
                                    BYE
                                </span>
                            </div>
                        </div>

                        <div
                            v-if="temResultado(jogo) && jogo.sets?.length"
                            class="jogo-resultado"
                        >
                            {{ jogo.sets.map(set => `${set[0]}-${set[1]}`).join(' · ') }}
                        </div>

                        <p
                            v-else-if="ehBye(jogo)"
                            class="muted jogo-bye-texto"
                        >
                            Avança automaticamente para a próxima fase.
                        </p>
                    </div>
                </template>
            </div>
        </section>
    </template>
</template>

<script setup>
import { computed } from 'vue'
import {
    FASES,
    ORDEM_MATA_MATA,
    useCampeonato
} from '../../composables/useCampeonato'

const props = defineProps({
    categoria: {
        type: Object,
        required: true
    },
    fasesFechadas: {
        type: Object,
        default: () => ({})
    }
})

defineEmits(['alternar-fase'])

const { preverChaveamento } = useCampeonato()

const temJogosReais = computed(() =>
    props.categoria.games.some(jogo => jogo.stage !== 'grupo')
)

const preview = computed(() => {
    if (temJogosReais.value) return null

    try {
        return preverChaveamento(props.categoria)
    } catch {
        return null
    }
})

const jogosReais = computed(() => {
    if (!temJogosReais.value) return {}

    const resultado = {}

    ORDEM_MATA_MATA.forEach(fase => {
        const jogos = props.categoria.games.filter(
            jogo => jogo.stage === fase
        )

        if (jogos.length) {
            resultado[fase] = jogos.map((jogo, indice) => ({
                ...jogo,
                numero: indice + 1
            }))
        }
    })

    return resultado
})

const podeExibir = computed(() =>
    !!preview.value || Object.keys(jogosReais.value).length > 0
)

const fasesParaExibir = computed(() => {
    if (preview.value) return preview.value.fases

    return ORDEM_MATA_MATA.filter(
        fase => jogosReais.value[fase]?.length
    )
})

function faseAberta(fase) {
    return !props.fasesFechadas[fase]
}

function jogosDaFase(fase) {
    if (preview.value) {
        return preview.value.jogos[fase] || []
    }

    return jogosReais.value[fase] || []
}

function ehBye(jogo) {
    return !!jogo.bye
}

function ehFasePreliminar(fase) {
    const primeiraFase = fasesParaExibir.value[0]

    return (
        fase === primeiraFase &&
        jogosDaFase(fase).some(jogo => ehBye(jogo))
    )
}

function tituloFase(fase) {
    return ehFasePreliminar(fase)
        ? 'Rodada preliminar'
        : FASES[fase]
}

function quantidadePartidas(fase) {
    return jogosDaFase(fase).filter(jogo => !ehBye(jogo)).length
}

function jogosOrdenadosDaFase(fase) {
    const jogos = jogosDaFase(fase)

    if (!ehFasePreliminar(fase)) return jogos

    const partidas = jogos.filter(jogo => !ehBye(jogo))
    const byes = jogos.filter(jogo => ehBye(jogo))

    return [
        ...partidas.map((jogo, indice) => ({
            ...jogo,
            numero: indice + 1,
            chaveVisual: `${fase}-partida-${indice + 1}`
        })),
        ...byes.map((jogo, indice) => ({
            ...jogo,
            numero: indice + 1,
            chaveVisual: `${fase}-bye-${indice + 1}`
        }))
    ]
}

function temResultado(jogo) {
    return jogo.sa != null && jogo.sb != null
}

function textoSlot(jogo, lado) {
    if (temJogosReais.value) {
        const L = lado.toUpperCase()
        const nome = jogo[`_${lado}`] || jogo[lado]
        const veioDeBye = !!jogo[`_bye${L}`]

        if (nome) return { nome, isBye: veioDeBye, seed: jogo[`seed${L}`] || null }

        const origemId = jogo[`src${L}`]

        if (origemId) {
            const partidaOrigem = props.categoria.games.find(
                partida => partida.id === origemId
            )

            if (partidaOrigem) {
                if (partidaOrigem.bye) {
                    return {
                        nome: partidaOrigem._a || partidaOrigem.a || 'A definir',
                        isBye: true
                    }
                }

                const jogosDaFase = props.categoria.games.filter(
                    partida => partida.stage === partidaOrigem.stage
                )

                const numeroJogo =
                    jogosDaFase.findIndex(
                        partida => partida.id === partidaOrigem.id
                    ) + 1

                return {
                    nome: `Vencedor Jogo ${numeroJogo}`,
                    isBye: false
                }
            }
        }

        return { nome: 'Aguardando', isBye: false }
    }

    const slot = jogo[lado]

    if (!slot) {
        return {
            nome: lado === 'b' && jogo.bye ? 'BYE' : '—',
            isBye: false
        }
    }

    if (slot.aguardandoSorteio) {
        return {
            nome: `${slot.descricao} — Aguardando sorteio`,
            isBye: false
        }
    }

    if (slot.tipo === 'vencedor') {
        return {
            nome: slot.descricao,
            isBye: !!slot.isBye
        }
    }

    if (slot.tipo === 'bye') {
        if (!slot.nome) {
            return {
                nome: slot.descricao || 'BYE',
                isBye: false
            }
        }

        return {
            nome: slot.nome,
            isBye: true
        }
    }

    if (!slot.grupoFinalizado || !slot.nome) {
        return {
            nome: slot.descricao,
            isBye: false
        }
    }

    return {
        nome: `${slot.descricao} — ${slot.nome}`,
        isBye: false
    }
}
</script>

<style scoped>
.titulo-toggle {
    display: flex;
    align-items: center;
    gap: 12px;
    cursor: pointer;
    user-select: none;
    padding: 16px 0;
    margin: 0;
    transition: color .15s ease;
}

.titulo-toggle:hover {
    color: var(--pr);
}

.chevron {
    display: inline-block;
    flex: 0 0 auto;
    font-size: .75rem;
    color: var(--mu);
    transition: transform .2s ease;
}

.chevron.aberto {
    transform: rotate(90deg);
}

.titulo-toggle .crescer {
    flex: 1;
    font-size: 1.05rem;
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

.aviso-preview {
    border: 1px solid var(--bd);
    background: var(--card);
}

.aviso-preview p {
    margin: 0 0 6px;
}

.aviso-preview p:last-child {
    margin-bottom: 0;
}

.fase-mata-mata + .fase-mata-mata {
    margin-top: 16px;
}

.jogos-lista {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: 12px;
}

.subtitulo-separacao {
    margin: 12px 0 0;
    font-size: .95rem;
}

.jogo-card {
    border: 1px solid var(--bd);
    border-radius: 12px;
    padding: 16px 20px;
    background: var(--bg);
}

.jogo-card.jogo-bye {
    border-color: var(--pr);
}

.jogo-cabecalho {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 12px;
}

.jogo-numero {
    font-size: .78rem;
    color: var(--mu);
    text-transform: uppercase;
    letter-spacing: .04em;
}

.badge-bye {
    padding: 2px 8px;
    border-radius: 6px;
    background: var(--pr);
    color: var(--prt, #fff);
    font-size: .7rem;
    font-weight: 700;
}

.jogo-bye-unico {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 16px;
    border-radius: 8px;
    border: 1px dashed var(--pr);
    background: rgba(37, 99, 235, 0.05);
}

.bye-nome {
    display: flex;
    flex-direction: column;
    font-weight: 600;
    font-size: .95rem;
    color: var(--tx);
    overflow-wrap: anywhere;
}

.bye-selo {
    padding: 4px 12px;
    border-radius: 6px;
    background: var(--pr);
    color: var(--prt, #fff);
    font-size: .75rem;
    font-weight: 700;
    letter-spacing: .04em;
    white-space: nowrap;
}

.jogo-confronto {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 16px;
}

.atleta-slot {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 1rem;
    overflow-wrap: anywhere;
    min-height: 38px;
    transition: color 0.2s;
}

.rotulo-seed {
    display: block;
    color: var(--mu);
    font-size: .72rem;
    font-weight: 600;
    line-height: 1.2;
    white-space: nowrap;
}

.nome-atleta {
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.atleta-slot.esquerda {
    justify-content: flex-start;
    text-align: left;
}

.atleta-slot.direita {
    justify-content: flex-end;
    text-align: right;
}

.atleta-slot.vencedor .nome-atleta {
    color: var(--pr);
    font-weight: 700;
}

.placar-central {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 8px 14px;
    background: var(--card);
    border: 1px solid var(--bd);
    border-radius: 8px;
    font-size: 1.2rem;
    font-weight: 700;
    color: var(--tx);
    min-width: 80px;
}

.placar-central .x {
    color: var(--mu);
    font-size: .85em;
    font-weight: 400;
}

.placar-central .vs {
    color: var(--mu);
    font-size: .85em;
    font-weight: 400;
}

.tag-bye {
    padding: 1px 6px;
    border-radius: 4px;
    background: var(--pr);
    color: var(--prt, #fff);
    font-size: .68rem;
    font-weight: 700;
    white-space: nowrap;
}

.jogo-resultado {
    text-align: center;
    margin-top: 12px;
    font-size: .8rem;
    color: var(--mu);
    letter-spacing: .05em;
}

.jogo-bye-texto {
    margin-top: 12px;
    margin-bottom: 0;
    font-size: .82rem;
    text-align: center;
}

@media (max-width: 480px) {
    .jogo-card {
        padding: 12px;
    }

    .jogo-confronto {
        gap: 8px;
    }

    .atleta-slot {
        font-size: .85rem;
        min-height: auto;
    }

    .placar-central {
        font-size: 1rem;
        padding: 4px 8px;
        min-width: 60px;
    }
}
</style>
