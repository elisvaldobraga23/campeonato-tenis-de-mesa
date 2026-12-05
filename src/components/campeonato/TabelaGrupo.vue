<template>
    <section class="card">
        <h2 class="titulo-toggle" @click="aberto = !aberto">
            <span class="chevron" :class="{ aberto }">▶</span>
            
            <span class="crescer">{{ grupo.name }}</span>
        </h2>

        <div v-show="aberto" class="conteudo-tabela">
            <div class="tabela-wrap">
                <table>
                    <thead>
                        <tr>
                            <th class="col-pos">#</th>
                            <th class="col-atleta">Atleta</th>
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
                            <td class="col-pos">{{ indice + 1 }}</td>

                            <td class="col-atleta"><strong>{{ atleta.nome }}</strong></td>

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

            <p class="muted" style="margin-top: 16px; font-size: 0.8rem;">
                Vitória = 2 pts · Derrota = 1 pt
            </p>
        </div>
    </section>
</template>

<script setup>
import { ref } from 'vue'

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

// Começa fechado por padrão
const aberto = ref(false)
</script>

<style scoped>
/* ───────── Título Clicável ───────── */
.titulo-toggle {
    display: flex;
    align-items: center;
    gap: 10px;
    cursor: pointer;
    user-select: none;
    padding: 4px 0;
    margin: 0; /* Removida a margem de baixo para não sobrar espaço quando fechado */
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
    font-size: 1.1rem;
}

/* ───────── Conteúdo interno ───────── */
.conteudo-tabela {
    margin-top: 16px;
    animation: fadeIn 0.2s ease-in-out;
}

@keyframes fadeIn {
    from { opacity: 0; transform: translateY(-4px); }
    to { opacity: 1; transform: translateY(0); }
}

/* ───────── Tabela ───────── */
.tabela-wrap {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
}

table {
    width: 100%;
    border-collapse: collapse;
    font-size: .9rem;
    min-width: 480px;
}

/* Alinhamento Padrão: Centro para números e estatísticas */
th, td {
    padding: 12px 8px;
    text-align: center;
    border-bottom: 1px solid var(--bd);
}

/* Alinhamento Específico */
.col-pos {
    width: 40px;
    text-align: center;
}

.col-atleta {
    text-align: left;
}

th {
    color: var(--mu);
    font-size: .75rem;
    text-transform: uppercase;
    letter-spacing: .04em;
    font-weight: 700;
}

td b {
    color: var(--pr);
}

tr:last-child td {
    border-bottom: 0;
}

/* Destaque para quem está se classificando */
.lider {
    background-color: rgba(37, 99, 235, 0.04);
}

.lider td.col-pos {
    border-left: 3px solid var(--pr);
}

/* Ajustes para telas pequenas */
@media (max-width: 500px) {
    table {
        min-width: 420px;
    }

    th, td {
        padding: 10px 6px;
        font-size: 0.82rem;
    }

    th {
        font-size: 0.7rem;
    }
}
</style>