
import {
    doc,
    onSnapshot,
    setDoc
} from 'firebase/firestore'

import { db } from './firebase'

const referenciaCampeonato = () => {
    if (!db) {
        throw new Error(
            'Firebase não configurado. Confira o arquivo .env.'
        )
    }

    return doc(db, 'torneio', 'estado')
}

// Observar alterações em tempo real
export function observarCampeonato(callback, erro) {
    return onSnapshot(
        referenciaCampeonato(),
        (snapshot) => {
            if (snapshot.exists()) {
                callback(snapshot.data())
            } else {
                callback(null)
            }
        },
        erro
    )
}

// Salvar campeonato
export function salvarCampeonato(dados) {
    return setDoc(
        referenciaCampeonato(),
        dados
    )
}
