<template>
    <section class="card" :class="{ 'card-colapsavel': colapsavel }">
        <!-- Cabeçalho: título ou botão de toggle -->
        <h2
            v-if="colapsavel"
            class="titulo-toggle"
            @click="aberto = !aberto"
        >
            <span class="chevron" :class="{ aberto }">▶</span>
            <span class="titulo-texto">{{ titulo }}</span>
            <span class="contador">
                {{ jogos.length }} jogo{{ jogos.length === 1 ? '' : 's' }}
            </span>
        </h2>

        <h2 v-else>{{ titulo }}</h2>

        <div v-show="!colapsavel || aberto">
            <div v-if="!jogos.length" class="vazio">
                Nenhum jogo nesta fase.
            </div>

            <div
                v-for="(jogo, index) in jogos"
                :key="jogo.id"
                class="resultado-jogo"
            >
                <p class="jogo-numero-fase">
                    {{ titulo }} · Jogo {{ index + 1 }}
                </p>

                <!-- Jogo com BYE -->
                <template v-if="jogo.bye">
                    <ListaJogos
                        :jogo="jogo"
                        :jogos="props.todosJogos"
                    />

                    <div class="linha botoes-acao">
                        <button
                            class="perigo"
                            @click="limparResultado(jogo.id)"
                        >
                            Excluir
                        </button>
                    </div>
                </template>

                <!-- Aguardando adversários -->
                <template
                    v-else-if="!(jogo._a || jogo.a) || !(jogo._b || jogo.b)"
                >
                    <ListaJogos
                        :jogo="jogo"
                        :jogos="props.todosJogos"
                    />

                    <p class="muted" style="margin-top: 8px;">
                        Aguardando os adversários serem definidos.
                    </p>

                    <div class="linha botoes-acao">
                        <button
                            class="perigo"
                            @click="limparResultado(jogo.id)"
                        >
                            Limpar Resultado
                        </button>
                    </div>
                </template>

                <!-- Resultado já registrado -->
                <template
                    v-else-if="jogo.sa != null && editando !== jogo.id"
                >
                    <ListaJogos
                        :jogo="jogo"
                        :jogos="props.todosJogos"
                    />

                    <div class="linha botoes-acao">
                        <button @click="editar(jogo)">
                            ✏️ Editar
                        </button>

                        <button
                            class="perigo"
                            @click="limparResultado(jogo.id)"
                        >
                            Limpar Resultado
                        </button>
                    </div>
                </template>

                <!-- Formulário de resultado -->
                <template v-else>
                    <div
                        class="editor-sets"
                        :style="{
                            '--quantidade-sets': maxSets(jogo.stage)
                        }"
                    >
                        <!-- Cabeçalho (Set 1, Set 2...) -->
                        <div class="linha-cabecalho">
                            <div class="col-atleta"></div>
                            <div
                                v-for="numero in maxSets(jogo.stage)"
                                :key="numero"
                                class="cab"
                            >
                                Set {{ numero }}
                            </div>
                        </div>

                        <!-- Atleta A -->
                        <div class="linha-atleta">
                            <div class="atleta-nome">
                                <strong>
                                    {{ jogo._a || jogo.a }}
                                    <span v-if="jogo._byeA" class="tag-bye">BYE</span>
                                </strong>
                            </div>
                            <div class="sets-inputs">
                                <div v-for="numero in maxSets(jogo.stage)" :key="'a' + numero" class="input-wrapper">
                                    <input
                                        v-model="obterResultado(jogo.id).setsA[numero - 1]"
                                        @input="atualizarPlacar(jogo.id)"
                                        type="number"
                                        min="0"
                                        max="99"
                                        inputmode="numeric"
                                    />
                                </div>
                            </div>
                        </div>

                        <!-- Atleta B -->
                        <div class="linha-atleta">
                            <div class="atleta-nome">
                                <strong>
                                    {{ jogo._b || jogo.b }}
                                    <span v-if="jogo._byeB" class="tag-bye">BYE</span>
                                </strong>
                            </div>
                            <div class="sets-inputs">
                                <div v-for="numero in maxSets(jogo.stage)" :key="'b' + numero" class="input-wrapper">
                                    <input
                                        v-model="obterResultado(jogo.id).setsB[numero - 1]"
                                        @input="atualizarPlacar(jogo.id)"
                                        type="number"
                                        min="0"
                                        max="99"
                                        inputmode="numeric"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="pontuacao">
                        <span class="muted">Resultado final (sets):</span>

                        <div class="inputs-placar">
                            <input
                                v-model="obterResultado(jogo.id).placarA"
                                type="number"
                                min="0"
                                max="9"
                            />
                            <b>x</b>
                            <input
                                v-model="obterResultado(jogo.id).placarB"
                                type="number"
                                min="0"
                                max="9"
                            />
                        </div>
                    </div>

                    <div class="linha botoes-acao">
                        <button
                            class="primario"
                            @click="salvarResultado(jogo)"
                        >
                            Salvar resultado
                        </button>

                        <button
                            v-if="editando === jogo.id"
                            @click="cancelar"
                        >
                            Cancelar
                        </button>

                        <button
                            class="perigo"
                            @click="$emit('limpar', jogo.id)"
                        >
                            Limpar Resultado
                        </button>
                    </div>
                </template>

                <hr />
            </div>
        </div>
    </section>
</template>

<script setup>
import { ref } from 'vue'
import ListaJogos from '../campeonato/ListaJogos.vue'

const props = defineProps({
    titulo: String,
    jogos: { type: Array, default: () => [] },
    todosJogos: { type: Array, default: () => [] },
    colapsavel: { type: Boolean, default: false },
    abertoInicial: { type: Boolean, default: true }
})

const emit = defineEmits(['salvar', 'limpar'])

const editando = ref(null)
const resultados = ref({})
const aberto = ref(props.abertoInicial)

function obterResultado(id) {
    if (!resultados.value[id]) {
        resultados.value[id] = {
            setsA: ['', '', '', '', ''],
            setsB: ['', '', '', '', ''],
            placarA: '',
            placarB: ''
        }
    }
    return resultados.value[id]
}

function limparResultado(id) {
    delete resultados.value[id]
    if (editando.value === id) editando.value = null
    emit('limpar', id)
}

function maxSets(fase) {
    return ['semi', 'final'].includes(fase) ? 5 : 3
}

function atualizarPlacar(id) {
    const resultado = obterResultado(id)
    let vitoriasA = 0
    let vitoriasB = 0

    for (let i = 0; i < resultado.setsA.length; i++) {
        const a = resultado.setsA[i]
        const b = resultado.setsB[i]

        if (a === '' || b === '') continue
        if (Number(a) === Number(b)) continue

        if (Number(a) > Number(b)) vitoriasA++
        else vitoriasB++
    }

    resultado.placarA = String(vitoriasA)
    resultado.placarB = String(vitoriasB)
}

function editar(jogo) {
    editando.value = jogo.id
    const resultado = obterResultado(jogo.id)

    resultado.setsA = ['', '', '', '', '']
    resultado.setsB = ['', '', '', '', '']

    ;(jogo.sets || []).forEach((set, indice) => {
        resultado.setsA[indice] = String(set[0])
        resultado.setsB[indice] = String(set[1])
    })

    resultado.placarA = String(jogo.sa)
    resultado.placarB = String(jogo.sb)
}

function cancelar() {
    if (editando.value) delete resultados.value[editando.value]
    editando.value = null
}

function salvarResultado(jogo) {
    const resultado = obterResultado(jogo.id)
    const sets = []

    for (let i = 0; i < maxSets(jogo.stage); i++) {
        const a = resultado.setsA[i]
        const b = resultado.setsB[i]

        if (a === '' && b === '') continue

        if (a === '' || b === '') {
            alert(`Preencha os pontos do set ${i + 1}.`)
            return
        }

        if (Number(a) === Number(b)) {
            alert(`Não pode existir empate no set ${i + 1}.`)
            return
        }

        sets.push([Number(a), Number(b)])
    }

    if (resultado.placarA === '' || resultado.placarB === '') {
        alert('Informe o resultado em sets.')
        return
    }

    if (Number(resultado.placarA) === Number(resultado.placarB)) {
        alert('O resultado não pode ser empate.')
        return
    }

    if (
        Number(resultado.placarA) < 0 ||
        Number(resultado.placarB) < 0 ||
        Number(resultado.placarA) > maxSets(jogo.stage) ||
        Number(resultado.placarB) > maxSets(jogo.stage)
    ) {
        alert('Resultado em sets inválido.')
        return
    }

    emit('salvar', {
        id: jogo.id,
        sets,
        sa: Number(resultado.placarA),
        sb: Number(resultado.placarB)
    })

    delete resultados.value[jogo.id]
    if (editando.value === jogo.id) editando.value = null
}
</script>

<style scoped>
/* ───────── Título clicável ───────── */
.titulo-toggle {
    display: flex;
    align-items: center;
    gap: 10px;
    cursor: pointer;
    user-select: none;
    padding: 4px 0;
    transition: color .15s ease;
}
.titulo-toggle:hover { color: var(--pr); }
.chevron {
    display: inline-block;
    font-size: .75rem;
    transition: transform .2s ease;
    color: var(--mu);
}
.chevron.aberto { transform: rotate(90deg); }
.titulo-texto { flex: 1; }
.contador {
    font-size: .78rem;
    font-weight: 500;
    color: var(--mu);
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--bg);
    border: 1px solid var(--bd);
}

/* ───────── Jogos ───────── */
.jogo-numero-fase {
    margin: 0 0 10px;
    font-size: .78rem;
    color: var(--mu);
    text-transform: uppercase;
    letter-spacing: .04em;
}
.resultado-jogo {
    padding: 16px 0;
    border-bottom: 1px solid var(--bd);
}
.resultado-jogo:last-child { border-bottom: 0; }
.tag-bye {
    display: inline-block;
    margin-left: 6px;
    padding: 1px 6px;
    border-radius: 4px;
    background: var(--pr);
    color: var(--prt, #fff);
    font-size: .68rem;
    font-weight: 700;
    vertical-align: middle;
}

/* ───────── Editor de sets ───────── */
.editor-sets {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 16px 0;
    padding: 12px;
    border-radius: 10px;
    background: var(--bg);
    border: 1px solid var(--bd);
}
.linha-cabecalho, .linha-atleta {
    display: grid;
    grid-template-columns: minmax(90px, 1fr) repeat(var(--quantidade-sets), minmax(38px, 52px));
    gap: 8px;
    align-items: center;
}
.cab { color: var(--mu); font-size: .75rem; text-align: center; }
.atleta-nome { display: flex; align-items: center; }
.sets-inputs { display: contents; }
.input-wrapper { display: flex; align-items: center; justify-content: center; }

.editor-sets input {
    width: 100%;
    text-align: center;
    padding: 10px 2px;
    border-radius: 8px;
    border: 1px solid var(--bd);
    background: var(--card);
    color: var(--tx);
    font-size: 1rem;
}

/* ───────── Pontuação ───────── */
.pontuacao {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 16px;
    padding: 10px 14px;
    background: var(--bg);
    border-radius: 10px;
    border: 1px solid var(--bd);
}
.inputs-placar { display: flex; align-items: center; gap: 8px; }
.pontuacao input {
    width: 55px;
    text-align: center;
    padding: 8px;
    border-radius: 8px;
    border: 1px solid var(--bd);
    background: var(--card);
    color: var(--tx);
    font-size: 1.1rem;
    font-weight: 700;
}

/* ───────── Botões ───────── */
.linha.botoes-acao {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 12px;
}
.linha.botoes-acao button {
    flex: 1 1 auto;
    padding: 12px 16px;
    border-radius: 8px;
    border: 1px solid var(--bd);
    background: var(--card);
    color: var(--tx);
    cursor: pointer;
    font-weight: 600;
    font-size: .92rem;
}
.linha.botoes-acao button.primario {
    background: var(--pr);
    color: var(--prt, #fff);
    border: none;
}
.linha.botoes-acao button.perigo {
    background: transparent;
    color: var(--danger, #F85149);
    border-color: var(--danger, #F85149);
}
hr { border: 0; border-top: 1px solid var(--bd); margin: 16px 0 0; }

/* ───────── Mobile ───────── */
@media (max-width: 520px) {
    /* Mantém o grid lado a lado, apenas reduz os espaçamentos e tamanhos */
    .linha-cabecalho, .linha-atleta {
        grid-template-columns: minmax(65px, 1fr) repeat(var(--quantidade-sets), minmax(34px, 1fr));
        gap: 4px;
    }

    .atleta-nome {
        font-size: 1rem;
        overflow-wrap: anywhere;
    }

    .cab {
        font-size: 0.7rem;
    }

    .editor-sets {
        padding: 10px 8px;
    }

    .editor-sets input {
        padding: 8px 0;
        font-size: 0.95rem;
    }

    .pontuacao {
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
    }

    .inputs-placar {
        width: 100%;
        justify-content: center;
    }

    .linha.botoes-acao {
        flex-direction: column;
    }

    .linha.botoes-acao button {
        width: 100%;
    }
}
</style>
