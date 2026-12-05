
<template>
    <section class="gerar-chaveamento">
        <div class="cabecalho-chaveamento">
            <h3>Chaveamento automático</h3>

            <p>
                {{ total }} classificados.
                A chave será organizada na próxima potência de 2.
            </p>
        </div>

        <div v-if="total < 2" class="erro">
            É necessário ter pelo menos 2 classificados.
        </div>

        <div v-else-if="tamanho > 16" class="erro">
            O limite é de 16 classificados.
        </div>

        <template v-else>
            <div v-if="quantidadeByes > 0" class="informacao-bye">
                <h4>Atletas que receberão BYE</h4>

                <p>
                    {{ quantidadeByes }} atleta(s) avançarão
                    automaticamente para a próxima fase.
                </p>

                <ul v-if="atletasComBye.length">
                    <li
                        v-for="(atleta, index) in atletasComBye"
                        :key="atleta.nome"
                    >
                        <span>{{ atleta.rotulo }}</span>
                        <span class="numero-bye">BYE</span>
                    </li>
                </ul>

                <p v-else class="aguardando-bye">
                    O BYE será definido automaticamente pelo ranking geral.
                </p>
            </div>

            <div v-else class="sem-bye">
                Todos os classificados participarão da primeira rodada.
            </div>

            <button
                type="button"
                class="botao-gerar"
                @click="$emit('gerar')"
            >
                Gerar chaveamento
            </button>
        </template>
    </section>
</template>

<script setup>
import { computed } from 'vue'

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

defineEmits(['gerar'])

const total = computed(() => props.classificados.length)

const tamanho = computed(() => {
    let numero = 1

    while (numero < total.value) {
        numero *= 2
    }

    return numero
})

const quantidadeByes = computed(() => {
    return Math.max(0, tamanho.value - total.value)
})

const atletasComBye = computed(() => {
    return props.classificados.filter(atleta =>
        props.byes.includes(atleta.nome)
    )
})
</script>

<style scoped>
.gerar-chaveamento {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.cabecalho-chaveamento h3 {
    margin-bottom: 6px;
}

.cabecalho-chaveamento p,
.informacao-bye p {
    color: var(--mu);
    font-size: 14px;
}

.informacao-bye {
    padding: 16px;
    border: 1px solid var(--bd);
    border-radius: 12px;
    background: var(--card);
}

.informacao-bye h4 {
    margin-bottom: 6px;
}

.informacao-bye ul {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 14px;
    padding: 0;
    list-style: none;
}

.informacao-bye li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
}

.numero-bye {
    padding: 4px 10px;
    border-radius: 6px;
    background: var(--pr);
    color: white;
    font-size: 12px;
    font-weight: 700;
}

.sem-bye,
.erro,
.aguardando-bye {
    font-size: 14px;
    color: var(--mu);
}

.erro {
    color: #F85149;
}

.botao-gerar {
    padding: 12px 18px;
    margin-bottom: 5px;
    border: none;
    border-radius: 8px;
    background: var(--pr);
    color: var(--prt);
    font-weight: 600;
    cursor: pointer;
}
</style>
