<template>
    <div v-if="!podeExibir" class="card vazio">
        Classificação insuficiente para gerar o mata-mata.
    </div>

    <template v-else>
        <!-- Aviso de prévia -->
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
            <h2>{{ FASES[fase] }}</h2>

            <div class="jogos-lista">
                <div
                    v-for="jogo in jogosDaFase(fase)"
                    :key="jogo.id || jogo.numero"
                    class="jogo-card"
                    :class="{ 'jogo-bye': ehBye(jogo) }"
                >
                    <div class="jogo-cabecalho">
                        <span class="jogo-numero">
                            {{ FASES[fase] }} · Jogo {{ jogo.numero }}
                        </span>

                        <span v-if="ehBye(jogo)" class="badge-bye">
                            BYE
                        </span>
                    </div>

                    <!-- Layout de BYE -->
                    <div v-if="ehBye(jogo)" class="jogo-bye-unico">
                        <span class="bye-nome">
                            {{ textoSlot(jogo, 'a').nome }}
                        </span>

                        <span class="bye-selo">
                            Classificado
                        </span>
                    </div>

                    <!-- Layout Normal: Nome | Placar | Nome -->
                    <div v-else class="jogo-confronto">
                        <div 
                            class="atleta-slot esquerda" 
                            :class="{ vencedor: temResultado(jogo) && jogo.sa > jogo.sb }"
                        >
                            <span class="nome-atleta">{{ textoSlot(jogo, 'a').nome }}</span>
                            <span v-if="textoSlot(jogo, 'a').isBye" class="tag-bye">BYE</span>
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
                            :class="{ vencedor: temResultado(jogo) && jogo.sb > jogo.sa }"
                        >
                            <span class="nome-atleta">{{ textoSlot(jogo, 'b').nome }}</span>
                            <span v-if="textoSlot(jogo, 'b').isBye" class="tag-bye">BYE</span>
                        </div>
                    </div>

                    <!-- Sets (Formato 11-2 · 11-2) -->
                    <div v-if="temResultado(jogo) && jogo.sets?.length" class="jogo-resultado">
                        {{ jogo.sets.map(set => `${set[0]}-${set[1]}`).join(' · ') }}
                    </div>

                    <p
                        v-else-if="ehBye(jogo)"
                        class="muted jogo-bye-texto"
                    >
                        Avança automaticamente para a próxima fase.
                    </p>
                </div>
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
    }
})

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
        const games = props.categoria.games.filter(j => j.stage === fase)
        if (games.length) {
            resultado[fase] = games.map((jogo, indice) => ({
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
    return ORDEM_MATA_MATA.filter(f => jogosReais.value[f]?.length)
})

function jogosDaFase(fase) {
    if (preview.value) return preview.value.jogos[fase] || []
    return jogosReais.value[fase] || []
}

function ehBye(jogo) {
    return !!jogo.bye
}

function temResultado(jogo) {
    return jogo.sa != null && jogo.sb != null
}

function textoSlot(jogo, lado) {
    if (temJogosReais.value) {
        const L = lado.toUpperCase()
        const nome = jogo[`_${lado}`] || jogo[lado]
        const veioDeBye = !!jogo[`_bye${L}`]

        if (nome) return { nome, isBye: veioDeBye }

        const origemId = jogo[`src${L}`]
        if (origemId) {
            const partidaOrigem = props.categoria.games.find(p => p.id === origemId)
            if (partidaOrigem) {
                if (partidaOrigem.bye) {
                    return { nome: partidaOrigem._a || partidaOrigem.a || 'A definir', isBye: true }
                }
                const jogosDaFase = props.categoria.games.filter(p => p.stage === partidaOrigem.stage)
                const numeroJogo = jogosDaFase.findIndex(p => p.id === partidaOrigem.id) + 1
                return { nome: `Vencedor Jogo ${numeroJogo}`, isBye: false }
            }
        }
        return { nome: 'Aguardando', isBye: false }
    }

    const slot = jogo[lado]
    if (!slot) {
        return { nome: lado === 'b' && jogo.bye ? 'BYE' : '—', isBye: false }
    }
    if (slot.tipo === 'vencedor') {
        return { nome: slot.descricao, isBye: !!slot.isBye }
    }
    if (slot.tipo === 'bye') {
        if (!slot.nome) return { nome: slot.descricao || 'BYE', isBye: false }
        return { nome: slot.nome, isBye: true }
    }
    if (!slot.grupoFinalizado || !slot.nome) {
        return { nome: slot.descricao, isBye: false }
    }
    return { nome: `${slot.descricao} — ${slot.nome}`, isBye: false }
}
</script>

<style scoped>
.aviso-preview {
    border: 1px solid var(--bd);
    background: var(--card);
}
.aviso-preview p { margin: 0 0 6px; }
.aviso-preview p:last-child { margin-bottom: 0; }
.fase-mata-mata + .fase-mata-mata { margin-top: 16px; }

.jogos-lista {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: 12px;
}

.jogo-card {
    border: 1px solid var(--bd);
    border-radius: 12px;
    padding: 16px 20px;
    background: var(--bg);
}
.jogo-card.jogo-bye { border-color: var(--pr); }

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

/* ───────── Layout de BYE ───────── */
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
.bye-nome { font-weight: 600; font-size: .95rem; color: var(--tx); overflow-wrap: anywhere; }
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

/* ───────── Layout Normal ───────── */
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
.atleta-slot.esquerda { justify-content: flex-start; text-align: left; }
.atleta-slot.direita { justify-content: flex-end; text-align: right; }

/* Destaque para o vencedor */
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
    font-size: 0.85em;
    font-weight: 400;
}
.placar-central .vs {
    color: var(--mu);
    font-size: 0.85em;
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

/* ───────── Sets ───────── */
.jogo-resultado {
    text-align: center;
    margin-top: 12px;
    font-size: 0.8rem;
    color: var(--mu);
    letter-spacing: 0.05em;
}

.jogo-bye-texto {
    margin-top: 12px;
    margin-bottom: 0;
    font-size: .82rem;
    text-align: center;
}

/* ───────── Mobile ───────── */
@media (max-width: 480px) {
    .jogo-card { padding: 12px; }
    .jogo-confronto { gap: 8px; }
    .atleta-slot { font-size: 0.85rem; min-height: auto; }
    .placar-central {
        font-size: 1rem;
        padding: 4px 8px;
        min-width: 60px;
    }
}
</style>