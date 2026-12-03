
<template>
    <section class="card">
        <h2>{{ titulo }}</h2>

        <div v-if="!jogos.length" class="vazio">
            Nenhum jogo nesta fase.
        </div>

        <div
            v-for="jogo in jogos"
            :key="jogo.id"
            class="resultado-jogo"
        >
            <!-- Jogo com BYE -->
            <template v-if="jogo.bye">
                <ListaJogos
                    :jogo="jogo"
                    :jogos="props.todosJogos"
                />

                <button
                    class="perigo"
                    @click="$emit('excluir', jogo.id)"
                >
                    Excluir
                </button>
            </template>

            <!-- Aguardando adversários -->
            <template
                v-else-if="!(jogo._a || jogo.a) || !(jogo._b || jogo.b)"
            >
                <ListaJogos
                    :jogo="jogo"
                    :jogos="props.todosJogos"
                />

                <p class="muted">
                    Aguardando os adversários serem definidos.
                </p>

                <button
                    class="perigo"
                    @click="$emit('excluir', jogo.id)"
                >
                    Excluir jogo
                </button>
            </template>

            <!-- Resultado já registrado -->
            <template
                v-else-if="jogo.sa != null && editando !== jogo.id"
            >
                <ListaJogos
                    :jogo="jogo"
                    :jogos="props.todosJogos"
                />

                <div class="linha">
                    <button @click="editar(jogo)">
                        ✏️ Editar
                    </button>

                    <button
                        class="perigo"
                        @click="$emit('excluir', jogo.id)"
                    >
                        Excluir jogo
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
                    <div></div>

                    <div
                        v-for="numero in maxSets(jogo.stage)"
                        :key="numero"
                        class="cab"
                    >
                        Set {{ numero }}
                    </div>

                    <strong>{{ jogo._a || jogo.a }}</strong>

                    <input
                        v-for="numero in maxSets(jogo.stage)"
                        :key="'a' + numero"
                        v-model="obterResultado(jogo.id).setsA[numero - 1]"
                        @input="atualizarPlacar(jogo.id)"
                        type="number"
                        min="0"
                        max="99"
                        inputmode="numeric"
                    />

                    <strong>{{ jogo._b || jogo.b }}</strong>

                    <input
                        v-for="numero in maxSets(jogo.stage)"
                        :key="'b' + numero"
                        v-model="obterResultado(jogo.id).setsB[numero - 1]"
                        @input="atualizarPlacar(jogo.id)"
                        type="number"
                        min="0"
                        max="99"
                        inputmode="numeric"
                    />
                </div>

                <div class="pontuacao">
                    <span class="muted">Resultado em sets:</span>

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

                <div class="linha">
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
                        @click="$emit('excluir', jogo.id)"
                    >
                        Excluir jogo
                    </button>
                </div>
            </template>

            <hr />
        </div>
    </section>
</template>

<script setup>
import { ref } from 'vue'
import ListaJogos from '../campeonato/ListaJogos.vue'

const props = defineProps({
    titulo: String,

    jogos: {
        type: Array,
        default: () => []
    },

    todosJogos: {
        type: Array,
        default: () => []
    }
})

const emit = defineEmits(['salvar', 'excluir'])

const editando = ref(null)
const resultados = ref({})

// Cria um resultado independente para cada jogo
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

// Define a quantidade máxima de sets
function maxSets(fase) {
    return ['semi', 'final'].includes(fase) ? 5 : 3
}

// Calcula automaticamente o resultado em sets
function atualizarPlacar(id) {
    const resultado = obterResultado(id)

    let vitoriasA = 0
    let vitoriasB = 0

    for (let i = 0; i < resultado.setsA.length; i++) {
        const a = resultado.setsA[i]
        const b = resultado.setsB[i]

        // Ignora sets incompletos ou empatados
        if (a === '' || b === '') continue
        if (Number(a) === Number(b)) continue

        if (Number(a) > Number(b)) {
            vitoriasA++
        } else {
            vitoriasB++
        }
    }

    resultado.placarA = String(vitoriasA)
    resultado.placarB = String(vitoriasB)
}

// Carrega os dados de uma partida para edição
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

// Cancela a edição
function cancelar() {
    if (editando.value) {
        delete resultados.value[editando.value]
    }

    editando.value = null
}

// Valida e salva o resultado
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

    // Limpa somente os dados desta partida
    delete resultados.value[jogo.id]

    if (editando.value === jogo.id) {
        editando.value = null
    }
}
</script>

<style scoped>
.resultado-jogo {
    padding: 12px 0;
    border-bottom: 1px solid var(--bd);
}

.editor-sets {
    display: grid;
    grid-template-columns:
        minmax(90px, 1fr)
        repeat(var(--quantidade-sets), minmax(38px, 52px));
    gap: 6px;
    align-items: center;
    margin: 12px 0;
}

.editor-sets .cab {
    color: var(--mu);
    font-size: .75rem;
    text-align: center;
}

.editor-sets input {
    text-align: center;
    padding: 8px 2px;
}

.pontuacao {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;
}

.pontuacao input {
    max-width: 65px;
    text-align: center;
}

hr {
    border: 0;
    border-top: 1px solid var(--bd);
    margin: 14px 0 0;
}

@media (max-width: 480px) {
    .editor-sets {
        gap: 3px;
        grid-template-columns:
            minmax(75px, 1fr)
            repeat(var(--quantidade-sets), minmax(30px, 1fr));
    }

    .editor-sets input {
        font-size: .82rem;
    }
}
</style>
