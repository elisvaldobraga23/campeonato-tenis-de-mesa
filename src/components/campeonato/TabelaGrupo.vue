
<template>
    <section class="card">
        <h2>{{ grupo.name }}</h2>

        <div class="tabela-wrap">
            <table>
                <thead>
                    <tr>
                        <th>#</th>
                        <th>Atleta</th>
                        <th>Pts</th>
                        <th>J</th>
                        <th>V</th>
                        <th>D</th>
                        <th>Sets</th>
                        <th>Saldo</th>
                    </tr>
                </thead>

                <tbody>
                    <tr
                        v-for="(atleta, indice) in linhas"
                        :key="atleta.nome"
                        :class="{ lider: indice < 2 }"
                    >
                        <td>{{ indice + 1 }}</td>

                        <td>{{ atleta.nome }}</td>

                        <td><b>{{ atleta.pontos }}</b></td>

                        <td>{{ atleta.jogos }}</td>

                        <td>{{ atleta.vitorias }}</td>

                        <td>{{ atleta.derrotas }}</td>

                        <td>
                            {{ atleta.setsPro }}-{{ atleta.setsContra }}
                        </td>

                        <td>
                            {{ atleta.saldo > 0 ? '+' : '' }}
                            {{ atleta.saldo }}
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <p class="muted">
            Vitória = 2 pts · Derrota = 1 pt
        </p>
    </section>
</template>

<script setup>
defineProps({
    grupo: {
        type: Object,
        required: true
    },

    linhas: {
        type: Array,
        required: true
    }
})
</script>
