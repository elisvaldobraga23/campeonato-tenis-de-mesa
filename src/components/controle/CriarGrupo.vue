<template>
    <section class="card">
        <h2>Criar {{ proximoNome }}</h2>

        <div class="campo">
            <label>Atletas do {{ proximoNome }} (um por linha)</label>

            <textarea
                v-model="atletas"
                :placeholder="`Nome do atleta 1&#10;Nome do atleta 2`"
            ></textarea>
        </div>

        <p class="muted">
            Os jogos de todos contra todos serão criados automaticamente.
        </p>

        <p v-if="erro" class="erro">
            {{ erro }}
        </p>

        <button class="primario" @click="criarGrupo">
            Criar {{ proximoNome }}
        </button>
    </section>
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
    gruposExistentes: {
        type: Array,
        default: () => []
    }
})

const emit = defineEmits(['criar'])

const atletas = ref('')
const erro = ref('')

// Calcula o nome do próximo grupo baseado nos que já existem
const proximoNome = computed(() => {
    const grupos = props.gruposExistentes || []

    // Pega todas as letras já usadas em grupos chamados "Grupo X"
    const letrasUsadas = grupos
        .map(g => g.name.toUpperCase())
        .filter(n => n.startsWith('GRUPO '))
        .map(n => n.replace('GRUPO ', '').trim())
        .filter(l => l.length === 1 && /[A-Z]/.test(l))

    // Procura de A a Z qual é a primeira que não está em uso
    for (let i = 0; i < 26; i++) {
        const letra = String.fromCharCode(65 + i) // A, B, C...
        
        if (!letrasUsadas.includes(letra)) {
            return `Grupo ${letra}`
        }
    }

    // Se passar de Z, começa a numerar: Grupo 1, Grupo 2...
    return `Grupo ${grupos.length + 1}`
})

function formatarNome(texto) {
    return texto
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .map(palavra => palavra.charAt(0).toUpperCase() + palavra.slice(1))
        .join(' ')
}

function criarGrupo() {
    const lista = [
        ...new Set(
            atletas.value
                .split('\n')
                .map(atleta => formatarNome(atleta))
                .filter(Boolean)
        )
    ]

    if (lista.length < 2) {
        erro.value = 'Informe pelo menos 2 atletas para criar o grupo.'
        return
    }

    emit('criar', {
        nome: proximoNome.value, // Usa o nome calculado automaticamente
        atletas: lista
    })

    // Limpa o campo de atletas para o próximo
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