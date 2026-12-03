
<template>
    <div class="jogo">
        <div
            class="atleta"
            :class="{
                vencedor: finalizado && jogo.sa > jogo.sb
            }"
        >
            {{ obterNomeParticipante(jogo, 'A') }}

            <span v-if="jogo.bA" class="muted">
                (bye)
            </span>
        </div>

        <div class="placar">
            <template v-if="jogo.bye">
                BYE
            </template>

            <template v-else-if="finalizado">
                {{ jogo.sa }} x {{ jogo.sb }}
            </template>

            <template v-else>
                vs
            </template>
        </div>

        <div
            class="atleta direita"
            :class="{
                vencedor: finalizado && jogo.sb > jogo.sa
            }"
        >
            {{ jogo.bye ? 'Avança direto' : obterNomeParticipante(jogo, 'B') }}

            <span v-if="jogo.bB" class="muted">
                (bye)
            </span>
        </div>

        <div v-if="jogo.sets?.length" class="sets">
            {{ jogo.sets.map(set => `${set[0]}-${set[1]}`).join(' · ') }}
        </div>

    </div>
</template>


<script setup>
import { computed } from 'vue'

const props = defineProps({
    jogo: {
        type: Object,
        required: true
    },
    jogos: {
        type: Array,
        default: () => []
    }
})

const finalizado = computed(() =>
    props.jogo.sa != null &&
    props.jogo.sb != null
)

const fases = {
    grupo: 'Fase de grupos',
    oitavas: 'Oitavas de final',
    quartas: 'Quartas de final',
    semi: 'Semifinais',
    final: 'Final'
}

// Identificar o nome de um participante
function obterNomeParticipante(jogo, lado) {
    const propriedade = lado.toLowerCase()

    // Jogador já definido
    if (jogo[`_${propriedade}`] || jogo[propriedade]) {
        return jogo[`_${propriedade}`] || jogo[propriedade]
    }

    // Procurar a partida de origem
    const origem = jogo[`src${lado}`]

    if (!origem) return 'A definir'

    const partidaOrigem = props.jogos.find(
        partida => partida.id === origem
    )

    if (!partidaOrigem) return 'A definir'

    // Mostrar quem venceu a partida anterior
    return `Vencedor de ${obterNomeParticipante(partidaOrigem, 'A')} × ${obterNomeParticipante(partidaOrigem, 'B')}`
}

// Localizar a próxima partida
const proximoJogo = computed(() =>
    props.jogos.find(jogo =>
        jogo.srcA === props.jogo.id ||
        jogo.srcB === props.jogo.id
    )
)

// Descobrir o possível adversário na próxima fase
const proximoConfronto = computed(() => {
    const proximo = proximoJogo.value

    if (!proximo) return null

    const meuLado = proximo.srcA === props.jogo.id ? 'A' : 'B'
    const outroLado = meuLado === 'A' ? 'B' : 'A'

    return obterNomeParticipante(proximo, outroLado)
})

const nomeFase = computed(() =>
    fases[proximoJogo.value?.stage] || 'Próxima fase'
)
</script>


<style scoped>
.proximo-confronto {
    display: flex;
    flex-direction: column;
    gap: 4px;
    width: 100%;
    margin-top: 12px;
    padding: 10px 12px;
    border-radius: 8px;
    background: var(--bg, #f6f7f9);
}

.proximo-titulo {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    color: var(--mu, #667085);
}

.proximo-adversario {
    font-size: 13px;
    font-weight: 600;
    color: var(--tx, #1a1d23);
}
</style>
