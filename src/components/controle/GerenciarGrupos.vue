
<template>
    <section v-if="grupos.length" class="card">
        <h2>Grupos cadastrados</h2>

        <div
            v-for="grupo in grupos"
            :key="grupo.id"
            class="grupo"
        >
            <template v-if="editando === grupo.id">
                <div class="campo">
                    <label>Nome do grupo</label>

                    <input v-model.trim="nomeEditado" />
                </div>

                <div class="campo">
                    <label>Atletas (um por linha)</label>

                    <textarea v-model="atletasEditados"></textarea>
                </div>

                <p class="muted">
                    Os resultados existentes serão mantidos quando
                    você corrigir os nomes na mesma posição.
                </p>

                <div class="linha">
                    <button
                        class="primario"
                        @click="salvarEdicao(grupo)"
                    >
                        Salvar
                    </button>

                    <button @click="cancelarEdicao">
                        Cancelar
                    </button>
                </div>
            </template>

            <template v-else>
                <div class="linha">
                    <div class="crescer">
                        <strong>{{ grupo.name }}</strong>

                        <p class="muted">
                            {{ grupo.players.join(', ') }}
                        </p>
                    </div>

                    <button @click="editarGrupo(grupo)">
                        Editar
                    </button>

                    <button
                        class="perigo"
                        @click="$emit('excluir', grupo.id)"
                    >
                        Excluir
                    </button>
                </div>
            </template>

            <hr />
        </div>
    </section>
</template>

<script setup>
import { ref } from 'vue'

const emit = defineEmits(['editar', 'excluir'])

defineProps({
    grupos: {
        type: Array,
        default: () => []
    }
})

const editando = ref(null)

const nomeEditado = ref('')
const atletasEditados = ref('')

function editarGrupo(grupo) {
    editando.value = grupo.id

    nomeEditado.value = grupo.name

    atletasEditados.value = grupo.players.join('\n')
}

function cancelarEdicao() {
    editando.value = null
    nomeEditado.value = ''
    atletasEditados.value = ''
}

function salvarEdicao(grupo) {
    const atletas = [
        ...new Set(
            atletasEditados.value
                .split('\n')
                .map(nome => nome.trim())
                .filter(Boolean)
        )
    ]

    if (!nomeEditado.value || atletas.length < 2) {
        alert('Informe o nome do grupo e pelo menos 2 atletas.')
        return
    }

    emit('editar', {
        id: grupo.id,
        nome: nomeEditado.value,
        atletas
    })

    cancelarEdicao()
}
</script>

<style scoped>
.grupo {
    padding: 12px 0;
    border-bottom: 1px solid var(--bd);
}

.grupo:last-child {
    border-bottom: 0;
}

.campo {
    margin-bottom: 12px;
}

.grupo p {
    margin: 5px 0;
}

hr {
    display: none;
}
</style>
