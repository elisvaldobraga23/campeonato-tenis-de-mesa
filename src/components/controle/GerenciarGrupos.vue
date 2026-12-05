<template>
    <section v-if="grupos.length" class="card">
        <h2>Grupos cadastrados</h2>

        <div
            v-for="grupo in grupos"
            :key="grupo.id"
            class="grupo"
        >
            <!-- Cabeçalho clicável para abrir/fechar -->
            <h3 class="titulo-toggle" @click="toggleGrupo(grupo.id)">
                <span class="chevron" :class="{ aberto: estaAberto(grupo.id) }">▶</span>
                <span class="crescer">{{ grupo.name }}</span>
            </h3>

            <!-- Conteúdo do grupo (fecha e abre) -->
            <div v-show="estaAberto(grupo.id)" class="conteudo-grupo">
                
                <!-- Modo de Edição -->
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

                <!-- Modo de Visualização -->
                <template v-else>
                    <div class="linha">
                        <div class="crescer">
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
            </div>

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

// ─────────────── Colapso dos Grupos ───────────────
// Começa tudo fechado. Guardamos apenas os IDs que foram ABERTOS.
const gruposAbertos = ref({})

function toggleGrupo(id) {
    gruposAbertos.value[id] = !gruposAbertos.value[id]
}

function estaAberto(id) {
    return !!gruposAbertos.value[id]
}

// Função para formatar o nome (Title Case)
function formatarNome(texto) {
    return texto
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .map(palavra => palavra.charAt(0).toUpperCase() + palavra.slice(1))
        .join(' ')
}

function editarGrupo(grupo) {
    editando.value = grupo.id
    nomeEditado.value = grupo.name
    atletasEditados.value = grupo.players.join('\n')
    
    // Abre o grupo automaticamente se o usuário clicar em editar
    gruposAbertos.value[grupo.id] = true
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
                .map(nome => formatarNome(nome))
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
    border-bottom: 1px solid var(--bd);
}
.grupo:last-child {
    border-bottom: 0;
}

/* ───────── Título Clicável ───────── */
.titulo-toggle {
    display: flex;
    align-items: center;
    gap: 10px;
    cursor: pointer;
    user-select: none;
    padding: 16px 0;
    margin: 0;
    font-size: 1.1rem;
    transition: color .15s ease;
}

.titulo-toggle:hover {
    color: var(--pr);
}

.chevron {
    display: inline-block;
    font-size: .75rem;
    transition: transform .2s ease;
    color: var(--mu);
}

.chevron.aberto {
    transform: rotate(90deg);
}

.crescer {
    flex: 1;
}

/* ───────── Conteúdo do Grupo ───────── */
.conteudo-grupo {
    padding-bottom: 16px;
    animation: fadeIn 0.2s ease-in-out;
}

@keyframes fadeIn {
    from { opacity: 0; transform: translateY(-4px); }
    to { opacity: 1; transform: translateY(0); }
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