
<template>
    <section class="card">
        <h2>{{ titulo }}</h2>

        <div v-if="!jogos.length" class="vazio">
            Nenhum jogo cadastrado nesta fase.
        </div>

        <ListaJogos
            v-for="jogo in jogos"
            :key="jogo.id"
            :jogo="jogo"
            :jogos="todosJogos"
        />
    </section>
</template>

<script setup>
import ListaJogos from './ListaJogos.vue'

defineProps({
    titulo: {
        type: String,
        required: true
    },

    jogos: {
        type: Array,
        default: () => []
    },

    todosJogos: {
        type: Array,
        default: () => []
    }
})
</script>
