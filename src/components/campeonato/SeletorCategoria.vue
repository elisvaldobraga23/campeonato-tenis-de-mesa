
<template>
    <div class="abas">
        <button
            v-for="categoria in categorias"
            :key="categoria"
            :class="{ ativo: modelValue === categoria }"
            @click="$emit('update:modelValue', categoria)"
        >
            {{ categoria }}
        </button>
    </div>
</template>

<script setup>
defineProps({
    categorias: {
        type: Array,
        required: true
    },

    modelValue: {
        type: String,
        required: true
    }
})

defineEmits(['update:modelValue'])
</script>
