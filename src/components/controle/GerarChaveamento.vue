
<template>
    <section class="card">
        <h2>Chaveamento automático</h2>

        <p class="muted">
            {{ classificados.length }} classificados.
            A chave será organizada na próxima potência de 2.
        </p>

        <template v-if="classificados.length < 2">
            <p class="muted">
                É necessário ter pelo menos 2 classificados.
            </p>
        </template>

        <template v-else-if="tamanho > 16">
            <p class="erro">
                O chaveamento aceita até 16 classificados.
            </p>
        </template>

        <template v-else>
            <p v-if="quantidadeByes > 0" class="muted">
                Selecione {{ quantidadeByes }} atleta(s) que
                receberão BYE (chapéu) e avançarão diretamente.
            </p>

            <label
                v-for="atleta in classificados"
                :key="atleta.nome"
                class="check-bye"
            >
                <input
                    type="checkbox"
                    :value="atleta.nome"
                    v-model="selecionados"
                    :disabled="
                        !selecionados.includes(atleta.nome) &&
                        selecionados.length >= quantidadeByes
                    "
                />

                {{ atleta.rotulo }}
            </label>

            <p v-if="quantidadeByes === 0" class="muted">
                Não é necessário BYE para esta quantidade de atletas.
            </p>

            <div class="linha">
                <button
                    class="primario"
                    @click="$emit('gerar', selecionados)"
                >
                    Gerar chaveamento
                </button>

                <button
                    class="perigo"
                    @click="$emit('limpar')"
                >
                    Limpar mata-mata
                </button>
            </div>
        </template>
    </section>
</template>

<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
    classificados: {
        type: Array,
        default: () => []
    },

    byes: {
        type: Array,
        default: () => []
    }
})

defineEmits(['gerar', 'limpar'])

const selecionados = ref([...props.byes])

const total = computed(() => props.classificados.length)

const tamanho = computed(() => {
    let numero = 1

    while (numero < total.value) {
        numero *= 2
    }

    return numero
})

const quantidadeByes = computed(() =>
    Math.max(0, tamanho.value - total.value)
)

watch(
    () => props.byes,
    novosByes => {
        selecionados.value = [...novosByes]
    }
)
</script>

<style scoped>
.check-bye {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 9px 0;
}

.check-bye input {
    width: auto;
}

.linha {
    margin-top: 14px;
}

.erro {
    color: var(--danger);
}
</style>
