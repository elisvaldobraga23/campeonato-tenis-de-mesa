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

                    <!-- Layout de BYE: linha única, sem "vs" e sem slot vazio -->
                    <div v-if="ehBye(jogo)" class="jogo-bye-unico">
                        <span class="bye-nome">
                            {{ textoSlot(jogo, 'a').nome }}
                        </span>

                        <span class="bye-selo">
                            Classificado
                        </span>
                    </div>

                    <!-- Layout normal: confronto A vs B -->
                    <div v-else class="jogo-confronto">
                        <div class="atleta-slot">
                            <span>{{ textoSlot(jogo, 'a').nome }}</span>

                            <span
                                v-if="textoSlot(jogo, 'a').isBye"
                                class="tag-bye"
                            >
                                BYE
                            </span>
                        </div>

                        <span class="separador">×</span>

                        <div class="atleta-slot">
                            <span>{{ textoSlot(jogo, 'b').nome }}</span>

                            <span
                                v-if="textoSlot(jogo, 'b').isBye"
                                class="tag-bye"
                            >
                                BYE
                            </span>
                        </div>
                    </div>

                    <div
                        v-if="temResultado(jogo)"
                        class="jogo-resultado"
                    >
                        <strong>{{ jogo.sa }} × {{ jogo.sb }}</strong>

                        <span
                            v-for="(set, i) in jogo.sets || []"
                            :key="i"
                            class="set-chip"
                        >
                            {{ set[0] }}-{{ set[1] }}
                        </span>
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

// Jogos reais do mata-mata já existem?
const temJogosReais = computed(() =>
    props.categoria.games.some(jogo => jogo.stage !== 'grupo')
)

// Estrutura prevista (apenas quando não há jogos gerados)
const preview = computed(() => {
    if (temJogosReais.value) return null

    try {
        return preverChaveamento(props.categoria)
    } catch {
        return null
    }
})

// Jogos reais agrupados por fase, com numeração
const jogosReais = computed(() => {
    if (!temJogosReais.value) return {}

    const resultado = {}

    ORDEM_MATA_MATA.forEach(fase => {
        const games = props.categoria.games.filter(
            jogo => jogo.stage === fase
        )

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

    return ORDEM_MATA_MATA.filter(
        fase => jogosReais.value[fase]?.length
    )
})

// ---------------------------------------------------------------------------
// Helpers de exibição
// ---------------------------------------------------------------------------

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

// Retorna { nome, isBye } para exibição com tag
function textoSlot(jogo, lado) {
    // Modo real (mata-mata já gerado)
    if (temJogosReais.value) {
        const nome = jogo[`_${lado}`] || jogo[lado]
        const veioDeBye = !!jogo[`_bye${lado.toUpperCase()}`]

        if (!nome) return { nome: 'Aguardando', isBye: false }

        return { nome, isBye: veioDeBye }
    }

    // Modo preview
    const slot = jogo[lado]

    if (!slot) {
        return {
            nome: lado === 'b' && jogo.bye ? 'BYE' : '—',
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
        // Se o grupo não terminou, `nome` é null e mostramos a
        // descrição posicional (ex.: "1º Grupo A") em vez do nome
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

    // posicao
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

.jogo-card {
    border: 1px solid var(--bd);
    border-radius: 12px;
    padding: 12px 14px;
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
    margin-bottom: 10px;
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

.bye-nome {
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

/* ───────── Layout normal ───────── */
.jogo-confronto {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 8px;
}

.atleta-slot {
    padding: 8px 10px;
    border-radius: 8px;
    background: var(--card);
    font-size: .9rem;
    overflow-wrap: anywhere;
    min-height: 38px;
    display: flex;
    align-items: center;
    gap: 6px;
}

.atleta-slot:last-child {
    justify-content: flex-end;
    text-align: right;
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

.separador {
    font-weight: 700;
    color: var(--mu);
}

.jogo-resultado {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: 10px;
}

.set-chip {
    padding: 2px 6px;
    border-radius: 4px;
    background: var(--card);
    font-size: .72rem;
    color: var(--mu);
}

.jogo-bye-texto {
    margin-top: 10px;
    margin-bottom: 0;
    font-size: .82rem;
}

@media (max-width: 480px) {
    .jogo-confronto {
        grid-template-columns: 1fr;
        gap: 4px;
    }

    .atleta-slot:last-child {
        justify-content: flex-start;
        text-align: left;
    }

    .separador {
        display: none;
    }
}
</style>