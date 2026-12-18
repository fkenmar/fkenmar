import {storage} from './handler.mjs'
// Public verification key only. The private key is scoped to Vercel production.
const verificationKey='MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEnaN4zGG8bh8T5Vx5b4fs3rmlzPUzBBsJQw4P4j3aY69A8U+3ZPH8oJl+/8JdgyvpY/I+ds25ky9v+5QWLWIgQQ=='
Deno.serve(storage(verificationKey,(name:string)=>Deno.env.get(name)))
