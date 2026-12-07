<template>
    <div class="jogo">
        <div
            class="atleta"
            :class="{
                vencedor: finalizado && jogo.sa > jogo.sb
            }"
        >
            <span class="nome">
                {{ obterNomeParticipante(jogo, 'A') }}
            </span>

            <span v-if="ehByeDoSlot(jogo, 'A')" class="tag-bye">
                BYE
            </span>
        </div>

        <div class="placar">
            <template v-if="jogo.bye">
                BYE
            </template>
            <template v-else-if="finalizado">
                {{ jogo.sa }} <span class="x">x</span> {{ jogo.sb }}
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
            <span v-if="jogo.bye" class="nome">
                Avança direto
            </span>

            <template v-else>
                <span class="nome">
                    {{ obterNomeParticipante(jogo, 'B') }}
                </span>

                <span v-if="ehByeDoSlot(jogo, 'B')" class="tag-bye">
                    BYE
                </span>
            </template>
        </div>

        <div v-if="jogo.sets?.length" class="sets">
            {{ jogo.sets.map(set => `${set[0]}-${set[1]}`).join(' · ') }}
        </div>
    </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
    jogo: { type: Object, required: true },
    jogos: { type: Array, default: () => [] }
})

const finalizado = computed(() =>
    props.jogo.sa != null && props.jogo.sb != null
)

function obterNomeParticipante(jogo, lado) {
    const L = lado.toLowerCase()
    
    // 1. Se o atleta já está definido diretamente neste jogo
    const nome = jogo[`_${L}`] || jogo[L]
    if (nome) {
        const classificacao = jogo[`seed${lado}`]
        return classificacao ? `${classificacao} — ${nome}` : nome
    }

    // 2. Se depende de uma partida anterior
    const origemId = jogo[`src${lado}`]
    if (!origemId) return 'A definir'

    const partidaOrigem = props.jogos.find(p => p.id === origemId)
    if (!partidaOrigem) return 'A definir'

    // 3. Se a partida de origem era um BYE, o atleta já está classificado
    if (partidaOrigem.bye) {
        return partidaOrigem._a || partidaOrigem.a || 'A definir'
    }

    // 4. Se a partida de origem já terminou, mostra o vencedor dela
    if (partidaOrigem.sa != null && partidaOrigem.sb != null) {
        return partidaOrigem.sa > partidaOrigem.sb 
            ? (partidaOrigem._a || partidaOrigem.a) 
            : (partidaOrigem._b || partidaOrigem.b)
    }

    // 5. Se a partida de origem AINDA NÃO terminou, mostra "Vencedor Jogo X"
    // Descobrimos o número do jogo (1, 2, etc.) pela posição dele na lista da fase.
    const jogosDaFase = props.jogos.filter(p => p.stage === partidaOrigem.stage)
    const numeroJogo = jogosDaFase.findIndex(p => p.id === partidaOrigem.id) + 1

    return `Vencedor Jogo ${numeroJogo}`
}

function ehByeDoSlot(jogo, lado) {
    const L = lado.toUpperCase()
    return !!jogo[`_bye${L}`]
}
</script>

<style scoped>
.jogo {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 12px;
    padding: 14px;
    border-bottom: 1px solid var(--bd, #e5e7eb);
}
.jogo:last-child { border-bottom: 0; }

.atleta {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    font-size: .95rem;
    overflow-wrap: anywhere;
}
.atleta.direita { justify-content: flex-end; text-align: right; }
.atleta .nome { overflow-wrap: anywhere; }
.atleta.vencedor { font-weight: 700; color: var(--pr); }

.placar {
    min-width: 70px;
    text-align: center;
    font-weight: 700;
    font-size: 1.1rem;
    color: var(--tx, #1a1d23);
    background: var(--bg);
    padding: 6px 10px;
    border-radius: 8px;
    border: 1px solid var(--bd);
}
.placar .x { color: var(--mu); font-size: 0.9em; font-weight: 400; margin: 0 4px; }

.sets {
    grid-column: 1 / -1;
    font-size: .78rem;
    color: var(--mu, #667085);
    text-align: center;
    margin-top: 4px;
}

.tag-bye {
    display: inline-block;
    padding: 1px 6px;
    border-radius: 4px;
    background: var(--pr, #2563eb);
    color: var(--prt, #fff);
    font-size: .68rem;
    font-weight: 700;
    line-height: 1.2;
    white-space: nowrap;
}

/* ───────── Mobile ───────── */
@media (max-width: 520px) {
    .jogo {
        gap: 6px;
        padding: 10px 8px;
    }
    .atleta { font-size: 0.82rem; }
    .placar {
        min-width: 50px;
        font-size: 0.95rem;
        padding: 4px 6px;
    }
    .sets { font-size: 0.72rem; margin-top: 2px; }
}
</style>
