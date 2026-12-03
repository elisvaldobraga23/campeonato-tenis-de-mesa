
<template>
    <section class="card">
        <h2>Criar grupo</h2>

        <div class="campo">
            <label>Nome do grupo</label>

            <input
                v-model.trim="nome"
                placeholder="Ex.: Grupo A"
            />
        </div>

        <div class="campo">
            <label>Atletas (um por linha)</label>

            <textarea
                v-model="atletas"
                placeholder="Nome do atleta 1&#10;Nome do atleta 2"
            ></textarea>
        </div>

        <p class="muted">
            Os jogos de todos contra todos serão criados automaticamente.
        </p>

        <p v-if="erro" class="erro">
            {{ erro }}
        </p>

        <button class="primario" @click="criarGrupo">
            Criar grupo
        </button>
    </section>
</template>

<script setup>
import { ref } from 'vue'

const emit = defineEmits(['criar'])

const nome = ref('')
const atletas = ref('')
const erro = ref('')

function criarGrupo() {
    const lista = [
        ...new Set(
            atletas.value
                .split('\n')
                .map(atleta => atleta.trim())
                .filter(Boolean)
        )
    ]

    if (!nome.value || lista.length < 2) {
        erro.value = 'Informe o nome do grupo e pelo menos 2 atletas.'
        return
    }

    emit('criar', {
        nome: nome.value,
        atletas: lista
    })

    nome.value = ''
    atletas.value = ''
    erro.value = ''
}
</script>

<style scoped>
.campo {
    margin-bottom: 12px;
}

.erro {
    color: var(--danger);
    font-size: .85rem;
}
</style>
